const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const read = file=>fs.readFileSync(new URL("../"+file,require("node:url").pathToFileURL(__filename)),"utf8");
const pure = read("scout90-triage.js").split("// ---- Interface ----")[0];
const context = vm.createContext({URLSearchParams});
vm.runInContext(pure,context);
const run = source=>vm.runInContext(source,context);

test("player links keep the league and the club",()=>{
  const hash = run('buildRoute({player:925124,params:{liga:"brasileirao-serie-b-2026",clube:1999}})');
  assert.equal(hash,"#/jogador/925124?liga=brasileirao-serie-b-2026&clube=1999");
  const route = run('parseRoute('+JSON.stringify(hash)+')');
  assert.equal(route.view,"player");
  assert.equal(route.player,925124);
  assert.equal(route.params.liga,"brasileirao-serie-b-2026");
  assert.equal(route.params.clube,"1999");
});

test("view links drop empty parameters and unknown paths are ignored",()=>{
  assert.equal(run('buildRoute({view:"ranking",params:{liga:"mls-2026",perfil:"",min:null}})'),"#/jogadores?liga=mls-2026");
  assert.equal(run('buildRoute({view:"sources"})'),"#/fontes");
  assert.equal(run('parseRoute("#/fontes").view'),"sources");
  assert.equal(run('parseRoute("#/triagem?perfil=centroavante-area").view'),"screening");
  assert.equal(run('parseRoute("#/relatorio").view'),"report");
  assert.equal(run('buildRoute({view:"qualquer"})'),"#/triagem");
  assert.equal(run('parseRoute("#/qualquer-coisa")'),null);
  assert.equal(run('parseRoute("#/jogador/abc")'),null);
  assert.equal(run('parseRoute("")'),null);
});

test("slugs ignore accents and punctuation",()=>{
  assert.equal(run('routeSlug("Brasileirão Série B 2026")'),"brasileirao-serie-b-2026");
  assert.equal(run('routeSlug("MLS (cobertura parcial) 2025/26")'),"mls-cobertura-parcial-2025-26");
});

test("percentiles use the mid-rank and need the value in the cohort",()=>{
  assert.equal(run('cohortPercentile([1,2,3,4,5],5)'),100);
  assert.equal(run('cohortPercentile([1,2,3,4,5],1)'),0);
  assert.equal(run('cohortPercentile([1,2,3,4,5],3)'),50);
  assert.equal(run('cohortPercentile([1,2,2,3],2)'),50);
  assert.equal(run('cohortPercentile([1,2,3],9)'),null);
  assert.equal(run('cohortPercentile([3],3)'),null);
  assert.equal(run('cohortPercentile([1,2,3],null)'),null);
});

test("heat colors compare each player with the same position when the group is large enough",()=>{
  const ranges = run(`(()=>{
    const rows = [];
    for (let i=0;i<20;i++) rows.push({group:"Zagueiro",goals:i/100});
    for (let i=0;i<20;i++) rows.push({group:"Avançado",goals:i/10});
    for (let i=0;i<3;i++) rows.push({group:"Goleiro",goals:0});
    rows.push({group:null,goals:5});
    const r = groupedHeatRanges(rows,["goals"],(row,key)=>row[key],row=>row.group,12);
    return {all:r.all.get("goals"),cb:r.byGroup.get("Zagueiro")?.get("goals"),fw:r.byGroup.get("Avançado")?.get("goals"),gk:r.byGroup.has("Goleiro")};
  })()`);
  assert(ranges.cb.high < 0.2,"zagueiros use their own scale");
  assert(ranges.fw.high > 1,"avançados use their own scale");
  assert(ranges.all.high > ranges.cb.high);
  assert.equal(ranges.gk,false,"small or constant groups fall back to the general scale");
});

test("heat ranges skip constant or empty metrics",()=>{
  assert.equal(run('heatRange([2,2,2])'),null);
  assert.equal(run('heatRange([null,1])'),null);
  assert.deepEqual({...run('heatRange([0,1,2,3])')},{low:0,high:3});
});
