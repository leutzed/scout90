const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const read = file=>fs.readFileSync(new URL("../"+file,require("node:url").pathToFileURL(__filename)),"utf8");
const ui = read("scout90-ui.js").split("const rankingFilters")[1].split("function filtered")[0];
const metrics = read("scout90-metrics.js").split("const lowerIsBetter")[1];
const similar = read("scout90-similarity.js").split("function similaritySearchTokens")[1].split("function renderSimilarityChoices")[0];
const context = vm.createContext({measurement:(row,key)=>row[key] ?? null,
  financeColumns:[],metricLabel:key=>key, fields:{goals:[null,"rate"],pct:[null,"percent"],fee:[null,"valuation"],date:[null,"date"],foot:[null,"text"]},
  normalized:value=>String(value).normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase(),
  similarityLabel:record=>record.label
});
vm.runInContext('let unit="rate";const rankingFilters'+ui+'\nconst lowerIsBetter'+metrics+'\nfunction similaritySearchTokens'+similar,context);
const run = source=>vm.runInContext(source,context);
test("numeric bounds are inclusive and missing values are excluded, not zero",()=>{
  assert(run('rankingFilters.set(rankingFilterId("pct","min"),"0"); rankingFilters.set(rankingFilterId("pct","max"),"35"); rankingColumnPredicates(["pct"])[0]({pct:35})'));
  assert(!run('rankingColumnPredicates(["pct"])[0]({pct:null})'));
  assert(!run('rankingColumnPredicates(["pct"])[0]({pct:35.01})'));
  assert(run('rankingColumnPredicates(["pct"])[0]({pct:0})'));
});
test("bounds follow the visible columns and each numeric unit",()=>{
  assert(run('rankingFilters.clear(); rankingFilters.set(rankingFilterId("goals","min"),"2"); rankingColumnPredicates(["pct"]).length === 0'));
  assert(run('unit = "count"; rankingColumnPredicates(["goals"]).length === 0'));
  assert(run('unit = "rate"; rankingColumnPredicates(["goals"]).length === 1'));
});
test("date comparisons and market-value bounds are type-aware",()=>{
  assert(run('rankingFilters.clear(); rankingFilters.set(rankingFilterId("date","min"),"2027-01-01"); rankingColumnPredicates(["date"])[0]({date:"2027-01-01"})'));
  assert(run('rankingFilters.set(rankingFilterId("fee","max"),"50"); rankingColumnPredicates(["fee"])[0]({fee:{currency:"BRL",value:45}})'));
  assert(!run('rankingColumnPredicates(["fee"])[0]({fee:{currency:"EUR",value:45}})'));
});
test("heat colors invert direction without changing raw percentiles",()=>{
  assert.equal(run('scoutingHeatHue("shotsPerGoal",0)'),132);
  assert.equal(run('scoutingHeatHue("goals",0)'),5);
  assert.equal(run('scoutingHeatHue("minutesPerConceded",1)'),132);
  assert.equal(run('metricDirection("heightCm")'),0);
  assert.equal(run('metricDirection("saves")'),0);
});
test("Wallace reference search handles team, season, accents, and player ID",()=>{
  assert(run('similarityMatches({label:"Wallace · Grêmio · Brasileirão Série A · 2026",row:{player:{id:1843731}}},similaritySearchTokens("Wallace Gremio 2026 1843731"))'));
  assert(!run('similarityMatches({label:"Wallace · CRB · Brasileirão Série B · 2026",row:{player:{id:1843731}}},similaritySearchTokens("Wallace Gremio"))'));
});
