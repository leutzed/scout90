const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname,"..","scout90-history-chart.js"),"utf8");

function createHarness() {
  const esc = value=>String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const gremio = {key:"g",entry:{competition:"Série A",season:"2026"},row:{team:{name:"Grêmio"},minutesPlayed:1170}};
  const crb = {key:"c",entry:{competition:"Série B",season:"2026"},row:{team:{name:"CRB"},minutesPlayed:373}};
  const context = vm.createContext({gremio,crb,
    fields:{min:[null,"count"],aerialPct:[null,"percent"],clearances:[null,"rate"]},
    measurement:(row,key)=>key === "min" ? row.minutesPlayed : row[key] ?? null,
    h:esc,globalEntryLabel:entry=>entry.competition + " · " + entry.season,
    metricLabel:key=>key,formatted:(value,key)=>String(value) + (key === "aerialPct" ? "%" : "")
  });
  vm.runInContext(source,context);
  return code=>vm.runInContext(code,context);
}
test("a detailed centerback role compares defensive metrics and raw minutes",()=>{
  const run = createHarness();
  assert.equal(run('historyMetricKeys({group:"D",roles:["DC"],manual:""}).join()'),"min,clearances,intercept,aerialPct");
  assert.equal(run('historyMetricKeys({group:"D",roles:["DR"],manual:""}).join()'),"min,tackles,cross,passPct");
});
test("separate Wallace spells remain separate and flag the shorter sample",()=>{
  const run = createHarness();
  const output = run('historyMetricMarkup(historyValues([{record:gremio,row:gremio.row},{record:crb,row:crb.row}],["min"]),"min","g")');
  assert.match(output,/Grêmio.*Série A · 2026.*Recorte atual.*1170/);
  assert.match(output,/CRB.*Série B · 2026.*Amostra curta.*373/);
});
test("reported zero, no data and load failure stay distinct",()=>{
  const run = createHarness();
  assert.match(run('historyMetricMarkup(historyValues([{record:gremio,row:{...gremio.row,aerialPct:0}},{record:crb,row:crb.row}],["aerialPct"]),"aerialPct","g")'),/>0%<.*>Sem dado</);
  assert.match(run('historyMetricMarkup(historyValues([{record:gremio,row:null}],["aerialPct"]),"aerialPct","g")'),/Base indisponível/);
  assert.match(run('historyMetricMarkup(historyValues([{record:gremio,row:null}],["min"]),"min","g")'),/>1170</);
});
