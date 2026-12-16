const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const path = require("node:path");
const {readFileSync} = require("node:fs");
const source = readFileSync(path.join(__dirname,"..","scout90-cut-funnel.js"),"utf8");
const load = globals=>vm.runInNewContext(source + "\n({cutFunnelModel,renderCutFunnel})",globals);
const plain = value=>JSON.parse(JSON.stringify(value));

test("counts losses once and distinguishes missing data from failed thresholds",()=>{
  const {cutFunnelModel}=load();
  const rows=[{p:1,c:2,age:23,xg:.55},{p:1,c:3,age:23,xg:.17},
    {p:2,c:3,age:29,xg:null},{p:3,c:2,age:21,xg:null}];
  const steps=[
    {label:"Idade",evaluate:row=>row.age < 25 ? "pass" : "fail"},
    {label:"xG",evaluate:row=>row.xg == null ? "missing" : row.xg >= .5 ? "pass" : "fail"}
  ];
  assert.deepEqual(plain(cutFunnelModel(rows,steps)),{total:4,kept:1,transitions:[
    {label:"Idade",entering:4,kept:3,fail:1,missing:0},
    {label:"xG",entering:3,kept:1,fail:1,missing:1}
  ]});
  assert.equal(rows.length,4);
});
test("handles no incoming records and no active criteria",()=>{
  const {cutFunnelModel}=load();
  const steps=[{label:"Teste",evaluate:()=>assert.fail("no rows to evaluate")}];
  assert.deepEqual(plain(cutFunnelModel([],steps)),{total:0,kept:0,transitions:[
    {label:"Teste",entering:0,kept:0,fail:0,missing:0}
  ]});
  assert.deepEqual(plain(cutFunnelModel([{id:1}],[])),{total:1,kept:1,transitions:[]});
});
test("chart uses common scale and escapes dynamic filter labels",()=>{
  const panel={open:true};
  const target={};
  const {renderCutFunnel}=load({
    $:id=>id.endsWith("-panel") ? panel : target,
    h:value=>value.replaceAll("<","&lt;"),
    number:{format:String}
  });
  renderCutFunnel([{label:"<25 anos",evaluate:row=>row.value}],[
    {value:"pass"},{value:"missing"},{value:"fail"},{value:"pass"}
  ]);
  assert.match(target.innerHTML,/2 de 4/);
  assert.match(target.innerHTML,/&lt;25 anos/);
  assert.match(target.innerHTML,/1 fora do critério · 1 sem dado/);
  assert.equal((target.innerHTML.match(/width:25\.0000%/g)||[]).length,2);
  panel.open=false;
  renderCutFunnel([{evaluate:()=>assert.fail("no rendering while collapsed")}],[{}]);
});
