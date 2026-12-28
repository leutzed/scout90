"use strict";
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const {gzipSync,gunzipSync} = require("node:zlib");
const {createHash,randomUUID} = require("node:crypto");
const assert = require("node:assert/strict");
const {openStore,hash} = require("./sqlite-store.cjs");
const {buildSearchIndex,searchIndexPath} = require("../scout90-search-data.js");
const root = path.resolve(__dirname,"..");
const database = path.resolve(process.env.SCOUT90_DB || path.join(os.homedir(),"Scout90-local","scout90.sqlite"));
const profiles = "jogadores/perfis.json";
const catalog = "campeonatos.json";
const read = file=>JSON.parse(fs.readFileSync(file,"utf8").replace(/^\uFEFF/,""));
const load = file=>read(path.join(root,file));
const sha = bytes=>createHash("sha256").update(bytes).digest("hex");
const valid = file=>/^(brasileirao-serie-a-2026\.json|dados\/[a-z0-9-]+\/consolidado\.json)$/.test(file);
function write(file,bytes) {
  const dest = path.join(root,file);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  const temp = dest+"."+randomUUID()+".tmp";
  fs.writeFileSync(temp,bytes,{flag:"wx"});
  fs.renameSync(temp,dest);
}
function validate(doc,entry) {
  assert(valid(entry.path) && doc.competition===entry.competition && doc.season===entry.season,"Edição incompatível");
  assert.equal(entry.search,searchIndexPath(entry.path));
  for (const r of doc.results) {
    assert(r.minutesPlayed===null || (Number.isSafeInteger(r.minutesPlayed) && r.minutesPlayed>=0),"Minutos inválidos");
    for (const [name,value] of Object.entries(r)) {
      if (value!=null && /Percentage$/.test(name)) assert(Number.isFinite(value) && value>=0 && value<=100,name);
    }
  }
}
function seed(store,cutoff,source) {
  const manifest = load(catalog);
  assert.equal(manifest.version,1);
  let changed = 0;
  for (const e of manifest.competitions) {
    assert(valid(e.path));
    const doc = load(e.path);
    validate(doc,e);
    changed += store.importOne(doc,e,{cutoff,source,mode:"full"}).changed;
    assert.deepEqual(store.get(e.path),doc);
  }
  const data = load(profiles);
  store.importProfiles(data,{cutoff,source,mode:"full"});
  assert.deepEqual(store.getProfiles(),data);
  console.log({changed,profiles:data.length});
}
function build(store,verify,allowLegacy=false) {
  const manifest = load(catalog);
  const entries = new Map(manifest.competitions.map(e=>[e.path,e]));
  const indexes = {}, pending = [], ids = new Set();
  const ranking = {};
  let rows = 0;
  store.db.exec("BEGIN");
  try {
    const latest = store.db.prepare("SELECT hash FROM revision WHERE path=? ORDER BY cutoff DESC LIMIT 1");
    const list = store.db.prepare("SELECT path,catalog_entry FROM edition ORDER BY path").all();
    assert(list.length>0,"Banco vazio");
    const known = new Set(list.map(item=>item.path));
    for (const key of entries.keys()) assert(known.has(key),"Importe antes a base "+key);
    for (const item of list) {
      const e = JSON.parse(item.catalog_entry);
      assert.equal(e.path,item.path);
      const doc = store.get(item.path);
      assert.equal(hash(doc),latest.get(item.path).hash,"Revisão incompatível em "+item.path);
      validate(doc,e);
      const idx = buildSearchIndex(doc);
      // Store field names once per row shape. Missing fields stay distinct from null.
      const shapes = [], shapeIds = new Map();
      const lines = doc.results.map(row=>{
        const keys = Object.keys(row), shape = JSON.stringify(keys);
        if (!shapeIds.has(shape)) shapeIds.set(shape,shapes.push(keys)-1);
        return [shapeIds.get(shape),...Object.values(row)];
      });
      ranking[item.path] = {shapes,lines};
      indexes[item.path] = idx;
      rows += doc.results.length;
      for (const r of doc.results) ids.add(r.player.id);
      entries.set(item.path,e);
      compare(e.path,doc);
      compare(e.search,idx);
    }
    const data = store.getProfiles();
    assert.equal(hash(data),latest.get(profiles).hash,"Revisão de perfis incompatível");
    compare(profiles,data);
    assert.equal(store.db.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
    assert.equal(store.db.prepare("PRAGMA foreign_key_check").all().length,0);
    store.db.exec("COMMIT");
  } catch (error) {store.db.exec("ROLLBACK");throw error;}
  function compare(file,data) {
    if (fs.existsSync(path.join(root,file))) {
      const existing = load(file);
      if (require("node:util").isDeepStrictEqual(existing,data)) return;
      if (valid(file) || file===profiles) {
        const known = store.db.prepare("SELECT 1 FROM revision WHERE path=? AND hash=?").get(file,hash(existing));
        assert(known,"Arquivo externo modificado. Incorpore a revisão antes de exportar: "+file);
      }
    }
    assert(!verify,"Divergência em "+file);
    pending.push([file,JSON.stringify(data)+"\n"]);
  }
  const bytes = JSON.stringify(indexes)+"\n";
  const bundle = sha(bytes);
  const file = "snapshots/"+bundle+".json";
  const raw = Buffer.from(JSON.stringify(ranking));
  const rankingBundle = sha(raw);
  const archive = "snapshots/"+rankingBundle+".gz";
  const next = {...manifest,competitions:[...entries.values()],bundle,rankingBundle};
  if (verify && allowLegacy && !manifest.bundle) {
    console.log("Publicação direta com índices individuais verificados.");
    return;
  }
  if (fs.existsSync(path.join(root,file))) assert.equal(sha(fs.readFileSync(path.join(root,file))),bundle);
  else {
    assert(!verify,"Snapshot ausente");
    write(file,bytes);
  }
  if (fs.existsSync(path.join(root,archive))) {
    assert.equal(sha(gunzipSync(fs.readFileSync(path.join(root,archive)))),rankingBundle);
  } else {
    assert(!verify,"Snapshot do ranking ausente");
    write(archive,gzipSync(raw));
  }
  if (verify) assert.deepEqual(manifest,next);
  else {
    for (const [name,data] of pending) write(name,data);
    write(catalog,JSON.stringify(next,null,2)+"\n");
  }
  console.log({editions:entries.size,players:ids.size,rows,bundle,bytes:Buffer.byteLength(bytes),updated:pending.length});
}
function main([cmd,...args]) {
  const check = cmd==="check";
  if (!check) {
    assert(!database.toLowerCase().startsWith(root.toLowerCase()+path.sep),"Mantenha o banco fora do site");
    if (cmd!=="seed") assert(fs.existsSync(database),"Execute seed primeiro");
    fs.mkdirSync(path.dirname(database),{recursive:true});
  }
  const store = openStore(check?":memory:":database);
  try {
    if (check) {
      store.transaction(()=>seed(store,"1970-01-01T00:00:00Z","verificação em memória"));
      build(store,true,true);
    } else if (cmd==="seed") {
      assert(args[0] && args[1],"Informe corte ISO e fonte");
      store.transaction(()=>seed(store,args[0],args[1]));
    } else if (cmd==="import") {
      const [file,cutoff,source,mode="incremental"] = args;
      assert(source && ["incremental","full"].includes(mode),"Informe arquivo, corte ISO, fonte e modo");
      const doc = read(file);
      if (Array.isArray(doc)) return console.log(store.importProfiles(doc,{cutoff,source,mode}));
      let entry = store.db.prepare("SELECT catalog_entry FROM edition").all().map(r=>JSON.parse(r.catalog_entry))
        .find(e=>e.competition===doc.competition && e.season===doc.season);
      if (!entry) {
        const file = "dados/"+sha(JSON.stringify([doc.competition,doc.season])).slice(0,24)+"/consolidado.json";
        // Edição nova: leva status e fonte do consolidado para o catálogo. Sem a fonte, o relatório
        // de triagem trataria a edição como sem licença e a deixaria fora do material aos clubes.
        entry = {competition:doc.competition,season:doc.season,path:file,search:searchIndexPath(file),...(doc.country?{country:doc.country}:{}),
          ...(doc.status?{status:doc.status}:{}),...(doc.source&&typeof doc.source==="object"?{source:doc.source}:{})};
      }
      validate(doc,entry);
      console.log(store.importOne(doc,entry,{cutoff,source,mode}));
    } else if (cmd==="build") {
      assert(args.includes("--authorized"),"Confirme a autorização para exportar os dados com --authorized");
      build(store,false);
    } else if (cmd==="verify") build(store,true);
    else if (cmd==="backup") {
      const target = database+"."+Date.now()+".backup";
      store.db.prepare("VACUUM INTO ?").run(target);
      console.log(target);
    } else throw Error("Comando esperado: seed, import, build, verify, check ou backup");
  } finally {store.close();}
}
main(process.argv.slice(2));
