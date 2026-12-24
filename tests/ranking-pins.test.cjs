const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const code = fs.readFileSync(new URL("../scout90-pins.js",require("node:url").pathToFileURL(__filename)),"utf8").split("const rankingPinResize")[0];
const env = vm.createContext({readLocal:(_key,fallback)=>fallback});
vm.runInContext(code,env);
const run = code=>vm.runInContext(code,env);
test("pinned columns come first without restoring hidden columns",()=>{
  assert.equal(run('JSON.stringify(orderRankingPins(["min","goals","aerialPct"],["aerialPct","assists","goals"]))'),'["aerialPct","goals","min"]');
});
test("freeze offsets retain room for horizontal scrolling",()=>{
  assert.equal(run('JSON.stringify(rankingPinOffsets([90,100,105],180,460))'),'[180,270]');
  assert.equal(run('JSON.stringify(rankingPinOffsets([110],178,340))'),'[]');
});
test("reference uses the exact club and base and stays separate from filter results",()=>{
  assert.equal(run(`
    const wallace = {player:{id:1843731},team:{id:1},minutesPlayed:1170};
    const crb = {player:{id:1843731},team:{id:2},minutesPlayed:373};
    const pin = {key:"1843731/1",baseId:"a",row:wallace};
    const a = rankingReferenceRecord(pin,"a",new Map([[pin.key,wallace]]),[]);
    const b = rankingReferenceRecord(pin,"b",new Map([["1843731/2",crb]]),[crb]);
    const c = rankingReferenceRecord(pin,"a",new Map([[pin.key,wallace]]),[wallace]);
    JSON.stringify([a.current,a.index,b.row.minutesPlayed,b.current,b.index,c.index])`),'[true,-1,1170,false,-1,0]');
});
