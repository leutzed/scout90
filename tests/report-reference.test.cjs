const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=f=>fs.readFileSync(path.resolve(__dirname,"..",f),"utf8");
const ctx=vm.createContext({athlete:()=>({}),localStorage:{getItem:()=>null},document:{getElementById:()=>({addEventListener(){}})}});
for(const f of ["scout90-state.js","scout90-metrics.js","scout90-report.js","scout90-visual-report.js","scout90-triage-report.js"])
  vm.runInContext(read(f),ctx);
vm.runInContext(read("scout90-pins.js").split("const rankingPinResize")[0],ctx);
const api=vm.runInContext("({reportRecordsWithRankingReference,playerKey,scoutReport,visualReportBuild,visualReportPlayer})",ctx);
const wallace={player:{id:1843731,name:"Wallace"},team:{id:1,name:"Grêmio"},minutesPlayed:1170,clearances:82};
const other={...wallace,team:{id:2,name:"CRB"},minutesPlayed:373,clearances:22};
const a={id:"a",competition:"Brasileirão Série A",season:"2026"};
const b={id:"b",competition:"Brasileirão Série B",season:"2026"};
const pin={key:api.playerKey(wallace),baseId:a.id,competition:a.competition,season:a.season,row:wallace,athlete:{heightCm:188}};
const indexed=row=>new Map([[api.playerKey(row),row]]);
test("complete report includes the exact fixed spell alongside a record from another base",()=>{
  const records=api.reportRecordsWithRankingReference([other],b,pin,indexed(other));
  assert.equal(records.length,2);
  assert.equal(records[0].row,wallace);
  assert.equal(records[0].entry.competition,a.competition);
  assert.equal(records[0].usesSnapshot,true);
  const html=api.scoutReport.build(records,{columns:["min","clearances","heightCm","salary"]});
  assert.match(html,/Referência fixada/);
  assert.match(html,/Grêmio · Brasileirão Série A · 2026/);
  assert.match(html,/CRB · Brasileirão Série B · 2026/);
  assert.match(html,/1\.170/);
  assert.match(html,/6,31/);
  assert.match(html,/188 cm/);
  assert.doesNotMatch(html,/Salário mensal/);
});
test("same spell is not duplicated and an opted-out reference is not added",()=>{
  const updated={...wallace,minutesPlayed:1260};
  const same=api.reportRecordsWithRankingReference([updated],a,pin,indexed(updated));
  assert.equal(same.length,1);
  assert.equal(same[0].row,updated);
  assert.equal(same[0].pinned,true);
  assert.equal(api.reportRecordsWithRankingReference([other],b,null,indexed(other)).length,1);
});
test("visual report leaves room for six candidates plus one identified reference",()=>{
  const reference={...api.visualReportPlayer(wallace,a,"Referência fixada · recorte salvo"),pinned:true};
  const candidates=Array.from({length:6},(_,i)=>api.visualReportPlayer({...other,player:{name:"Candidato "+i}},b));
  const html=api.visualReportBuild({players:[reference,...candidates],keys:["clearances"],axes:[],filters:[],mode:"rate"});
  assert.match(html,/Referência fixada/);
  assert.match(html,/Candidato 5/);
  assert.match(html,/6,31/);
  assert.match(html,/sem ajuste de nível/);
});