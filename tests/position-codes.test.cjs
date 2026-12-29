"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const context=vm.createContext({localStorage:{getItem:()=>null},document:{getElementById:()=>null}});
for (const name of ["scout90-state.js","scout90-metrics.js"]) vm.runInContext(fs.readFileSync(path.resolve(__dirname,"..",name),"utf8"),context);
vm.runInContext("let bio={};function athlete(){return bio;}",context);
const position=vm.runInContext("((group,...roles)=>{bio={position:group,positionsDetailed:roles};return positions.find(item=>positionMatches({player:{id:1}},item))??null;})",context);
test("full back and winger codes from every source reach the triage positions",()=>{
  for (const code of ["DL","DR","FB","WB"]) assert.equal(position("D",code),"Lateral",code);
  for (const code of ["LW","RW","W","ML","MR","LM","RM"]) assert.equal(position("M",code),"Ponta",code);
  assert.equal(position("D","CB","FB"),"Zagueiro");
  assert.equal(position("M","MC","ML"),"Box-to-Box");
  assert.equal(position("F","ST"),"Avançado");
  assert.equal(position("M"),null);
});
