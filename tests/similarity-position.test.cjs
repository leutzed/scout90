"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=name=>fs.readFileSync(path.resolve(__dirname,"..",name),"utf8");
const context=vm.createContext({localStorage:{getItem:()=>null},document:{getElementById:()=>null}});
for (const name of ["scout90-state.js","scout90-metrics.js","scout90-similar-radar.js","scout90-post-card.js"]) vm.runInContext(read(name),context);
const source=read("scout90-similarity.js");
vm.runInContext("const storedProfiles=new Map();const athlete=()=>({});"+source.slice(source.indexOf("const similarityProfiles"),source.indexOf("function similarityLabel(")),context);
const api=vm.runInContext("({similarityRoles,similarityProfiles,similarityPlace,similarityPositionFit,similarityDefaultTarget,similaritySuggestedLens,similarityPool,similarityExcludedText,similarityReasons,similarityCustomMetrics,similarityMetricGroups,similarityRanking,fields,info})",context);
const plain=value=>JSON.parse(JSON.stringify(value));
const record=(id,position,detailed,minutes=1000,extra={})=>({row:{player:{id},minutesPlayed:minutes,...extra},bio:{position,positionsDetailed:detailed}});

test("detailed roles keep the main one first and define the target and the suggested profile",()=>{
  const place=api.similarityPlace(record(1,"M",["AM","LW","RW"]));
  assert.deepEqual(plain(place),{group:"M",roles:["Armador","Ponta"]});
  assert.equal(api.similarityDefaultTarget(place),"Armador");
  assert.equal(api.similaritySuggestedLens(place),"creation");
  const broad=api.similarityPlace(record(2,"D"));
  assert.equal(api.similarityDefaultTarget(broad),"group:D");
  assert.equal(api.similaritySuggestedLens(broad),"recovery");
  assert.equal(api.similarityDefaultTarget(api.similarityPlace(record(3))),"");
  assert.deepEqual(plain(api.similarityPlace(record(4,"G"))),{group:"G",roles:["Goleiro"]});
  for (const {lens} of Object.values(api.similarityRoles)) assert.ok(Object.hasOwn(api.similarityProfiles,lens));
});
test("a position marked by the user replaces the source position",()=>{
  api.info.scouts[9]={position:"Volante"};
  assert.deepEqual(plain(api.similarityPlace(record(9,"D",["DC"]))),{group:"M",roles:["Volante"]});
  delete api.info.scouts[9];
});
test("position fit separates exact, broad, other and unknown",()=>{
  const fit=(target,...args)=>api.similarityPositionFit(target,api.similarityPlace(record(1,...args)));
  assert.equal(fit("Ponta","M",["ML"]),"match");
  assert.equal(fit("Ponta","F",["ST","LW"]),"match");
  assert.equal(fit("Ponta","F"),"broad");
  assert.equal(fit("Armador","F"),"other");
  assert.equal(fit("Armador","M",["DM"]),"other");
  assert.equal(fit("Armador"),"unknown");
  assert.equal(fit("group:M","M",["DM"]),"match");
  assert.equal(fit(""),"match");
});
test("every excluded record is counted once with its reason",()=>{
  const reference=record(1,"M",["AM"]);
  const records=[reference,record(2,"M",["AM"]),record(3,"M"),record(4,"M",["DM"]),record(5),record(6,"M",["AM"],10),record(7,"G"),record(8,"M",["AM"])];
  const options={reference,keeper:false,target:"Armador",broad:true,minimum:900,inMarket:item=>item.row.player.id!==8};
  const {pool,out}=api.similarityPool(records,options);
  assert.deepEqual(plain(pool.map(item=>[item.record.row.player.id,item.broad])),[[2,false],[3,true]]);
  assert.deepEqual(plain(out),{minutes:1,market:1,unknown:1,other:2,broad:0});
  assert.equal(pool.length+Object.values(out).reduce((a,b)=>a+b),records.length-1);
  assert.equal(api.similarityPool(records,{...options,broad:false}).out.broad,1);
  assert.match(api.similarityExcludedText({...out,short:3},900),/1 com menos de 900 min, 1 fora do mercado escolhido, 2 de outra posição, 1 sem posição na base, 3 sem métricas/);
  assert.equal(api.similarityExcludedText({minutes:0},900),"");
});
test("reasons name the closest metrics and the largest gap, and ignore missing values",()=>{
  const item=(key,reference,candidate)=>({key,reference,candidate});
  const reasons=plain(api.similarityReasons([item("intercept",.01,.13),item("tackles",.3,.31),item("key",.99,.95),item("xg",.5,null)]));
  assert.deepEqual(reasons.near,["Desarmes","Passes-chave"]);
  assert.equal(reasons.far,"Interceptações, acima (P13 contra P1)");
  assert.equal(api.similarityReasons([item("tackles",.3,.31)]).far,"");
});
test("custom metrics accept only comparable ones, without repeats, up to the limit",()=>{
  assert.deepEqual(plain(api.similarityCustomMetrics(["tackles","tackles","salary","appearances","saves","xa"],false)),["tackles","xa"]);
  assert.deepEqual(plain(api.similarityCustomMetrics(["saves"],true)),["saves"]);
  const all=api.similarityMetricGroups(true).flatMap(([,keys])=>keys);
  assert.ok(all.every(key=>api.fields[key][1]!=="count"));
  assert.equal(api.similarityCustomMetrics(all,true).length,12);
  // Todo perfil pronto serve de ponto de partida para a escolha livre.
  for (const [lens,{metrics}] of Object.entries(api.similarityProfiles)) assert.deepEqual(plain(api.similarityCustomMetrics(metrics,lens==="goalkeeper")),plain(metrics));
});
test("ranking reports how many candidates lack enough metrics",()=>{
  const row=(id,values)=>({player:{id,name:"J"+id},minutesPlayed:90,...values});
  const full=n=>({tackles:n,interceptions:n,clearances:n});
  const {results,short}=api.similarityRanking(row(1,full(2)),[row(2,full(2)),row(3,full(5)),row(4,{tackles:1})],["tackles","intercept","clearances"]);
  assert.equal(short,1);
  assert.deepEqual(plain(results.map(item=>item.row.player.id)),[2,3]);
});
