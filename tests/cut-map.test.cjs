const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname,"..","scout90-cut-map.js"),"utf8");
const context = vm.createContext({document:{addEventListener(){}}});
vm.runInContext(source,context);
const run = code=>JSON.parse(JSON.stringify(vm.runInContext(code,context)));

test("map uses the ranking to highlight passes and never plots missing data as zero",()=>{
  const model = run(`
    (() => {
      const passing = {aerialPct:35.04,minutesPerContribution:250};
      const outsideByThirdCriterion = {aerialPct:52,minutesPerContribution:240};
      const missing = {aerialPct:null,minutesPerContribution:240};
      const limits = {"aerialPct-min":"35","aerialPct-min-op":"strict","minutesPerContribution-max":"300","minutesPerContribution-max-op":"strict"};
      return cutMapModel([passing,outsideByThirdCriterion,missing],[passing],"aerialPct","minutesPerContribution",
        (row,key)=>row[key],(key,bound)=>limits[key+"-"+bound] ?? "");
    })()
  `);
  assert.equal(model.points.length,2);
  assert.equal(model.missing,1);
  assert.deepEqual(model.points.map(point=>point.pass),[true,false]);
  assert.deepEqual(model.xBounds,{min:{value:35,strict:true}});
  assert.deepEqual(model.yBounds,{max:{value:300,strict:true}});
});
test("domain includes thresholds outside available points and handles identical values",()=>{
  const [low,high] = run('cutMapDomain([42,42],{min:{value:35}})');
  assert(low < 35);
  assert(high > 42);
  const [zero,positive] = run('cutMapDomain([0,0],{})');
  assert.equal(zero,0);
  assert(positive > zero);
});