const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs"),path=require("node:path");
const read=name=>fs.readFileSync(path.resolve(__dirname,"..",name),"utf8");
const {coverageRows,rankingPositionKnown,coverageFilterLoss,coverageText,cutFunnelModel}=vm.runInNewContext(
 read("scout90-cut-funnel.js")+read("scout90-coverage.js")+"\n({coverageRows,rankingPositionKnown,coverageFilterLoss,coverageText,cutFunnelModel})",
 {athlete:r=>r.bio??{},scout:r=>r.manual??{},number:new Intl.NumberFormat("pt-BR")});
test("reported zero counts but missing, NaN and blank strings don't",()=>{
 const data=[0,1,null,undefined,"","  ",NaN,"BR"];
 const [model]=coverageRows(data,[{label:"campo",read:x=>x}]);
 assert.equal(model.total,8); assert.equal(model.present,3); assert.equal(model.missing,5);
});
test("coverage and ranking recognize the same profile and genuine goalkeeper inference",()=>{
 assert(!rankingPositionKnown({}));
 assert(rankingPositionKnown({manual:{position:"Avançado"}}));
 assert(rankingPositionKnown({bio:{position:"D"}}));
 assert(rankingPositionKnown({bio:{positionsDetailed:["CB"]}}));
 assert(rankingPositionKnown({saves:1}));
 assert(!rankingPositionKnown({saves:0}));
});
test("warning identifies the position stage if it eliminates all available records",()=>{
 const cohort=[{minutes:500},{minutes:900},{minutes:1000}];
 const model=cutFunnelModel(cohort,[{label:"Minutos",evaluate:r=>r.minutes>=900?"pass":"fail"},
  {label:"Posição ou função: Avançado",evaluate:()=>"missing"}]);
 assert.equal(model.kept,0);assert.equal(coverageFilterLoss(model)[0].label,"Posição ou função: Avançado");
 assert.match(coverageText(model),/2 de 2.*Avançado.*zerou/);
});
test("threshold failures alone are not presented as unavailable data",()=>{
 const model=cutFunnelModel([{}],[{label:"Métrica",evaluate:()=>"fail"}]);
 assert.equal(coverageText(model),"");
});
