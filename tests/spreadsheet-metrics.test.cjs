const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const read = file=>fs.readFileSync(path.join(__dirname,"..",file),"utf8");
const context = vm.createContext({localStorage:{getItem:()=>null,setItem(){}},document:{getElementById:()=>({})},Intl,setTimeout,clearTimeout});
vm.runInContext([read("scout90-state.js"),read("scout90-metrics.js"),
  'let columnMode = "all"; const athlete = row=>row.player?.profile ?? {}; const seasonAge = ()=>null; let activeProfiles = 1; const profileColumns = [];'].join("\n"),context);
const run = source=>vm.runInContext(source,context);
const value = (row,key)=>{ context.sample = row; return run('raw(sample,"' + key + '")'); };
const near = (actual,expected)=>assert(Math.abs(actual-expected) < 1e-9,actual + " ≠ " + expected);
const striker = {minutesPlayed:1800,totalShots:40,shotsOnTarget:20,expectedGoals:8,goals:10,penaltyGoals:2,assists:4,keyPasses:16,
  bigChancesCreated:5,yellowCards:3,redCards:1,fouls:20,inaccuratePasses:50,totalPasses:400,accuratePasses:350,errorLeadToGoal:1,
  interceptions:6,outfielderBlocks:2,clearances:4,aerialDuelsWon:30,aerialDuelsWonPercentage:60};

test("spreadsheet indexes follow its formulas",()=>{
  near(value(striker,"ivo"),(100+120+6+24+16+40)/20*Math.sqrt(2));
  near(value(striker,"aerialIndex"),.6*Math.sqrt(1.5));
  assert.equal(value(striker,"creation"),21);
  assert.equal(value(striker,"goalAttempts"),61);
  near(value(striker,"minutesPerDanger"),1800/41);
  assert.equal(value(striker,"keyPerAssist"),4);
  assert.equal(value(striker,"foulsPerCard"),5);
  assert.equal(value(striker,"defensiveErrors"),3+3.75+2+20+50);
  assert.equal(value(striker,"wastedPossession"),70);
  assert.equal(value(striker,"ballsCut"),12);
});
test("missing inputs stay missing and no shots means zero volume, not a gap",()=>{
  assert.equal(value({...striker,bigChancesCreated:null},"ivo"),null);
  assert.equal(value({...striker,expectedGoals:null},"ivo"),null);
  assert.equal(value({...striker,totalShots:0,shotsOnTarget:0,expectedGoals:null,goals:0,penaltyGoals:0,bigChancesCreated:0},"ivo"),0);
  assert.equal(value({...striker,yellowCards:0,redCards:0},"foulsPerCard"),null);
  assert.equal(value({...striker,aerialDuelsWon:3},"aerialIndex"),null);
});
test("xA reads the collected field or the original MLS table",()=>{
  assert.equal(value({...striker,expectedAssists:3.5},"xa"),3.5);
  assert.equal(value({...striker,sourceStats:{xgoals:{xassists:2}}},"xa"),2);
  assert.equal(value(striker,"xa"),null);
  assert.equal(value({...striker,expectedAssists:3.5},"xgXa"),11.5);
});
test("own blocked shots are not a defensive metric",()=>{
  for (const key of ["centerback","fullback","holding"]) {
    assert(run('profiles.' + key + '.cols.includes("outfielderBlocks")'));
    assert(!run('profiles.' + key + '.cols.includes("blocks")'));
  }
  assert(run('profiles.forward.cols.includes("blocks")'));
});
test("every performance metric belongs to a ranking tab and the essentials are inside Todas",()=>{
  const outside = run(`Object.keys(fields).filter(key=>!financeColumns.includes(key) &&
    !["min","age","nationality","birthDate","preferredFoot","heightCm"].includes(key) &&
    !rankingProfileKeys.some(id=>profiles[id].cols.includes(key))).join()`);
  assert.equal(outside,"");
  assert.equal(run('rankingProfileKeys.filter(id=>profiles[id].core.some(key=>!profiles[id].cols.includes(key))).join()'),"");
  assert(run('rankingProfileKeys.every(id=>profiles[id].cols.every(key=>Object.hasOwn(fields,key)))'));
});
test("columns without any value in the open base leave the table, not the full list",()=>{
  context.rowsSample = [{...striker,player:{id:1},team:{id:2}}];
  run('base = {results:rowsSample}; profile = "holding"; custom.clear()');
  assert(!run('activeColumns().includes("tacklePct")'));
  assert(run('activeColumns(false,true).includes("tacklePct")'));
  assert(run('emptyProfileColumns().includes("tacklePct")'));
  assert(run('activeColumns().includes("defensiveErrors")'));
});
test("the new collection fills tackles, recoveries, distance and goals prevented",()=>{
  const row = {...striker,tackles:27,tacklesWon:17,ballRecovery:108,possessionLost:200,shotsFromInsideTheBox:30,shotsFromOutsideTheBox:10,
    goalsFromOutsideTheBox:1,expectedAssists:4,penaltiesTaken:2,goalsPrevented:-2.18};
  near(value(row,"tacklePct"),1700/27);
  assert.equal(value(row,"recoveries"),108);
  assert.equal(value(row,"possessionBalance"),-92);
  assert.equal(value(row,"outBoxGoalPct"),10);
  assert.equal(value(row,"goalsPrevented"),-2.18);
  assert.equal(value(striker,"goalsPrevented"),null);
  near(value(row,"gpi"),(8/6.42)*.6*(.7+.6)+.5*.1);
  assert.equal(value({...striker,tackles:27},"tacklePct"),null);
});
test("collected attempts replace the estimate, which stays as fallback",()=>{
  assert.equal(value({...striker,aerialLost:20},"airAttempts"),50);
  assert.equal(value({...striker,accurateCrosses:0,accurateCrossesPercentage:0,totalCross:4},"crossesAttempted"),4);
  assert.equal(value({...striker,accurateCrosses:0,accurateCrossesPercentage:0},"crossesAttempted"),null);
  assert.equal(value({...striker,successfulDribbles:5,successfulDribblesPercentage:50},"dribblesAttempted"),10);
});
