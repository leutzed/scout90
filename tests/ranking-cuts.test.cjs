const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const path = require("node:path");
const {readFileSync} = require("node:fs");
const read = file=>readFileSync(path.join(__dirname,"..",file),"utf8");
const ui = read("scout90-ui.js").split("const rankingFilters")[1].split("function filtered")[0];

function fixture() {
  const inputs = Object.fromEntries(["search","team","position","minutes","budget","foot"].map(id=>[id,{value:""}]));
  const context = vm.createContext({$:id=>inputs[id],
    crypto:{randomUUID:()=>"abc"},
    financeColumns:[],metricLabel:key=>key, fields:{min:[null,"fixed"],aerialPct:[null,"percent"],minutesPerContribution:[null,"decimal"],shotsPerGoal:[null,"decimal"]},
    normalized:value=>value.toLowerCase(),measurement:(row,key)=>row[key] ?? null,number:{format:String},
    financial:()=>({}),renderControls:()=>{},setView:()=>{}
  });
  vm.runInContext(`const personalInputs=["foot"], rankingProfileKeys=["overview","forward"];
    let activeBaseId="serie-b-2026", base={competition:"Série B",season:"2026",results:[]};
    let profile="forward",rankingProfile=profile,unit="rate",order={key:"shotsPerGoal",asc:true},pickAnchor=null;
    const hiddenPlayers=new Set(), pickedPlayers=new Set(["17/101","42/115"]), custom=new Map([["forward",["aerialPct","minutesPerContribution","shotsPerGoal"]]]);
    const rows=new Map([["17/101",{player:{id:17}}],["17/115",{player:{id:17}}],["42/115",{player:{id:42}}]]);
    const rankingFilters`+ui+"\n"+read("scout90-cuts.js").split('$("show-ranking-cuts").addEventListener')[0],context);
  const run = source=>vm.runInContext(source,context);
  const snapshot = source=>JSON.parse(JSON.stringify(run(source)));
  run(`$("position").value="Avançado"; $("minutes").value="500"; $("team").value="115"; $("foot").value="right";
    showRankingFilters=true;
    rankingFilters.set(rankingFilterId("aerialPct","min"),"35");
    rankingFilters.set(rankingFilterId("aerialPct","min-op"),"strict");
    for (const [key,threshold] of [["minutesPerContribution","300"],["shotsPerGoal","9"]]) {
      rankingFilters.set(rankingFilterId(key,"max"),threshold);
      rankingFilters.set(rankingFilterId(key,"max-op"),"strict");
    }
    const cut = JSON.parse(JSON.stringify(captureRankingCut("Camisas 9 – Série B")));`);
  return {run,snapshot};
}

test("a reopened cut restores filters, columns and the exact player/club records",()=>{
  const {run,snapshot}=fixture();
  run('restoreCutWorkspace({},false); pickedPlayers.add("17/115"); restoreCutWorkspace(cut,true)');
  assert.deepEqual(snapshot('({profile,unit,order,club:$("team").value,role:$("position").value,foot:$("foot").value,minutes:$("minutes").value,columns:custom.get(profile),marks:[...pickedPlayers],showRankingFilters,baseId:cut.baseId})'),{
    profile:"forward",unit:"rate",order:{key:"shotsPerGoal",asc:true},club:"115",role:"Avançado",foot:"right",minutes:"500",
    columns:["aerialPct","minutesPerContribution","shotsPerGoal"],marks:["17/101","42/115"],showRankingFilters:true,baseId:"serie-b-2026"
  });
});
test("rerunning preserves saved marks and applies the strict three-metric scouting brief",()=>{
  const {run,snapshot}=fixture();
  assert.deepEqual(snapshot('restoreCutWorkspace(cut,false); [[...pickedPlayers],cut.marked]'),[[],["17/101","42/115"]]);
  const passes = values=>run(`rankingColumnPredicates(custom.get(profile)).every(fn=>fn(${JSON.stringify(values)}))`);
  const eligible={aerialPct:35.04,minutesPerContribution:299,shotsPerGoal:8.9};
  assert(passes(eligible));
  assert(!passes({...eligible,aerialPct:35}));
  assert(!passes({...eligible,minutesPerContribution:300}));
  assert(!passes({...eligible,shotsPerGoal:9}));
  assert(!passes({...eligible,aerialPct:null}));
});
test("a missing or hidden record is skipped without substituting another spell",()=>{
  const {snapshot}=fixture();
  const [warning,marked,saved]=snapshot('rows.delete("42/115"); hiddenPlayers.add(17); [restoreCutWorkspace(cut,true),[...pickedPlayers],cut.marked]');
  assert.equal(warning[0],"2 registro(s) marcado(s) estão ocultos ou já não estão na base");
  assert.deepEqual(marked,[]);
  assert.deepEqual(saved,["17/101","42/115"]);
});
