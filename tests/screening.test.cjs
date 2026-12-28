const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const read = file=>fs.readFileSync(new URL("../"+file,require("node:url").pathToFileURL(__filename)),"utf8");
const pure = read("scout90-screening.js").split("// ---- Interface ----")[0];
const context = vm.createContext({});
vm.runInContext(pure + ";this.api={screeningRank,screeningRun,screeningResolveCriteria,screeningColumns,screeningThresholdText,screeningPresets};",context);
const api = context.api;
const plain = value=>JSON.parse(JSON.stringify(value));

// 20 atacantes com 1.000 min: gols de 0 a 19, duelos aéreos ao contrário, idade de 20 a 39.
const players = Array.from({length:20},(_,i)=>({id:i,minutesPlayed:1000,goals:i,aerial:19-i,age:20+i,group:"F"}));
const options = extra=>({valueOf:(row,key)=>row[key],ageOf:row=>row.age,inGroup:row=>row.group === "F",directionOf:()=>1,...extra});

test("rank uses the mid-point for ties and works for values outside the group",()=>{
  assert.equal(api.screeningRank([1,2,3,4,5],5),100);
  assert.equal(api.screeningRank([1,2,3,4,5],1),0);
  assert.equal(api.screeningRank([1,2,3,4,5],3),50);
  assert.equal(api.screeningRank([1,2,2,3],2),50);
  assert.equal(api.screeningRank([1,2,3],9),100);
  assert.equal(api.screeningRank([1],1),null);
  assert.equal(api.screeningRank([1,2,3],null),null);
});

test("criteria filter by percentile inside the group, in order, and feed the funnel",()=>{
  const result = api.screeningRun(players,options({criteria:[{key:"goals",min:70}]}));
  assert.equal(result.pool,20);
  assert.deepEqual(plain(result.passed.map(row=>row.id)),[19,18,17,16,15,14]);
  assert.deepEqual(plain(result.steps.map(step=>step.count)),[20,6]);
  assert.equal(result.missing,0);
});

test("minutes and age come before the criteria and missing age counts as missing data",()=>{
  const rows = players.map(row=>row.id === 19 ? {...row,age:null} : row.id === 18 ? {...row,minutesPlayed:600} : row);
  const result = api.screeningRun(rows,options({criteria:[{key:"goals",min:70}],minutes:900,maxAge:38}));
  assert.deepEqual(plain(result.steps.map(step=>step.kind)),["pool","minutes","age","criterion"]);
  assert.deepEqual(plain(result.steps.map(step=>step.count)),[20,19,18,4]);
  assert.equal(result.missing,1);
  assert.ok(!result.passed.some(row=>row.id === 19 || row.id === 18));
});

test("players with less than 450 minutes stay out of the percentile group",()=>{
  const rows = [...players,{id:99,minutesPlayed:200,goals:500,aerial:0,age:25,group:"F"}];
  const result = api.screeningRun(rows,options({criteria:[{key:"goals",min:90}]}));
  assert.equal(result.pool,20);
  assert.ok(!result.passed.some(row=>row.id === 99));
});

test("lower-is-better metrics invert the percentile",()=>{
  const result = api.screeningRun(players,options({criteria:[{key:"goals",min:90}],directionOf:()=>-1}));
  assert.deepEqual(plain(result.passed.map(row=>row.id).sort((a,b)=>a-b)),[0,1]);
});

test("missing values never count as a pass or a fail",()=>{
  const rows = players.map(row=>row.id >= 15 ? {...row,goals:null} : row);
  const result = api.screeningRun(rows,options({criteria:[{key:"goals",min:70}]}));
  assert.equal(result.missing,5);
  assert.ok(result.passed.every(row=>row.goals !== null));
});

test("near misses fail one criterion by up to 10 points",()=>{
  const result = api.screeningRun(players,options({criteria:[{key:"goals",min:70},{key:"aerial",min:20}]}));
  assert.deepEqual(plain(result.passed.map(row=>row.id).sort((a,b)=>a-b)),[14,15]);
  const near = result.near.map(item=>[item.row.id,item.key,item.gap]);
  assert.deepEqual(plain(near.slice(0,2)),[[16,"aerial",4],[13,"goals",2]].sort((a,b)=>a[2]-b[2]));
  assert.ok(result.near.every(item=>item.gap <= 10));
});

test("a criterion without data falls back to a close metric or is left out",()=>{
  const has = key=>["goals","aerial"].includes(key);
  const resolved = api.screeningResolveCriteria([{key:"nonPen",min:70},{key:"aerial",min:50},{key:"tackles",min:60}],has);
  assert.deepEqual(plain(resolved.map(item=>[item.key,item.status,item.original ?? null])),
    [["goals","fallback","nonPen"],["aerial","ok",null],["tackles","missing",null]]);
});

test("table columns start with the criteria and drop appearances",()=>{
  assert.deepEqual(plain(api.screeningColumns(["aerial"],["appearances","nonPen","aerial","shots"])),["aerial","nonPen","shots"]);
  assert.equal(api.screeningThresholdText(70),"top 30%");
  assert.equal(api.screeningThresholdText(40),"acima do P40");
});

test("ready-made profiles use known positions and percentiles",()=>{
  const positions = ["Goleiro","Zagueiro","Lateral","Volante","Box-to-Box","Armador","Ponta","Avançado"];
  for (const preset of Object.values(api.screeningPresets)) {
    assert.ok(positions.includes(preset.position));
    assert.ok(preset.criteria.length >= 1);
    assert.ok(preset.criteria.every(item=>item.min >= 0 && item.min <= 99));
  }
});
