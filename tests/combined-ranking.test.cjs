"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const vm = require("node:vm");
const {gunzipSync} = require("node:zlib");
const {createHash} = require("node:crypto");
const read = name=>readFileSync(join(__dirname,"..",name),"utf8");
const catalog = JSON.parse(read("campeonatos.json"));
const code = read("scout90-library.js").split("const rankingRows =")[1].split("async function selectCombined")[0];
const keys = read("scout90-metrics.js").split("const playerClubKey =")[1].split("const scout =")[0];
function fixture(packed,downloadPublished) {
  return vm.runInNewContext("const rankingRows ="+code+"\nconst playerClubKey ="+keys+"\n({editionRows,playerKey})",
    {readGlobalBundle:async()=>packed,downloadPublished,datasetKey:()=>""});
}
test("ranking global preserva todos os campos, ausências, nulos e ordem de cada edição", {skip:!catalog.rankingBundle},async()=>{
  const sha = catalog.rankingBundle;
  const data = gunzipSync(readFileSync(join(__dirname,"../snapshots",sha+".gz")));
  assert.equal(createHash("sha256").update(data).digest("hex"),sha);
  const {editionRows,playerKey} = fixture(JSON.parse(data));
  const unique = new Set();
  for (const entry of catalog.competitions) {
    const source = JSON.parse(read(entry.path)).results;
    const rows = await editionRows({...entry,id:entry.path,rankingBundle:sha});
    assert.equal(rows.length,source.length);
    for (const [index,row] of rows.entries()) {
      const {_edition,...original} = row;
      assert.equal(_edition.id,entry.path);
      assert.deepEqual(original,source[index]);
      assert(!unique.has(playerKey(row)));
      unique.add(playerKey(row));
    }
  }
});
test("mesmo jogador e clube em duas ligas mantêm chaves distintas, com cache e prioridade local",async()=>{
  let downloads=0;
  const row={player:{id:7},team:{id:8},goals:null};
  const {editionRows,playerKey} = fixture(null,async()=>{downloads++;return {results:[row]};});
  const entry={id:"remota",rankingBundle:"abc"};
  const [remote]=await editionRows(entry);
  const [local]=await editionRows({id:"local",results:[{...row,goals:0}]});
  assert.equal((await editionRows(entry))[0],remote);
  assert.equal(downloads,1);
  assert.notEqual(playerKey(local),playerKey(remote));
  assert.equal(playerKey(row),"7/8");
  assert.equal(remote.goals,null);
  assert.equal(local.goals,0);
});
