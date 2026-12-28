"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const root = path.resolve(__dirname,"..");
const read = name=>fs.readFileSync(path.join(root,name),"utf8");
const context = vm.createContext({localStorage:{getItem:()=>null},document:{getElementById:()=>null}});
for (const name of ["scout90-state.js","scout90-metrics.js"]) vm.runInContext(read(name),context);
// Dependências da página do jogador, reduzidas ao que a ficha consulta.
vm.runInContext(`
  let testBio = {}, testEntry = {};
  function athlete() { return testBio; }
  function triageEntryFor() { return testEntry; }
  function triageLicensed(entry) { return Boolean(entry?.source?.license); }
  function triageName(name) { return name; }
  function sourceInfo(entry) { return {name:entry.source.name,license:entry.source.license,nonCommercial:/NC/.test(entry.source.license)}; }
  function rankingPositionOf(row) { return row.testPosition ?? null; }
  function seasonAge() { return 27; }
  function detailCohort() { return {rows:Array(66),label:"zagueiros"}; }
  function playerAvailability() { return 82; }
  function routeSlug(text) { return text.toLowerCase().replaceAll(" ","-"); }
`,context);
vm.runInContext(read("scout90-post-card.js"),context);
const api = vm.runInContext("({postCardModel,postCardWrap,postCardFileName,setTest:(bio,entry)=>{testBio=bio;testEntry=entry;}})",context);
const plain = value=>JSON.parse(JSON.stringify(value));
const row = {player:{id:1,name:"Lucas Teste"},team:{name:"Clube"},minutesPlayed:2819,appearances:33,goals:0,assists:1,cleanSheet:14,saves:90,rating:7.01};
const metric = (pct,direction = 1)=>({key:"tackles",label:"Desarmes/90",value:pct === null ? null : 1.5,
  pct:direction ? pct : null,position:pct,direction});

test("post card keeps zero, drops missing metrics and shows volume metrics without a good or bad tone",()=>{
  api.setTest({},{competition:"Série B",season:"2026"});
  const model = plain(api.postCardModel(row,[metric(0),metric(null),metric(90,0),metric(80)]));
  assert.deepEqual(model.bars[0],{label:"Desarmes/90",value:"1,50",pct:0,width:0,tone:"weak"});
  assert.deepEqual(model.bars.map(item=>[item.pct,item.tone]),[[0,"weak"],[90,"mid"],[80,"good"]]);
  assert.deepEqual(model.stats.map(item=>item.value),["2.819","33","0","1","82%"]);
  assert.equal(api.postCardFileName(model,"vertical"),"scout90-lucas-teste-vertical.png");
});

test("goalkeepers show clean sheets and saves instead of goals",()=>{
  const labels = plain(api.postCardModel({...row,testPosition:"Goleiro"},[])).stats.map(item=>item.label);
  assert.deepEqual(labels,["Minutos","Jogos","Sem sofrer gol","Defesas","Disponibilidade"]);
});

test("private and market data, ratings and uncredited photos stay out of the card",()=>{
  api.setTest({heightCm:187,preferredFoot:"right",marketValue:{value:1300000,currency:"EUR"},contractUntil:"2028-12-31",
    photoUrl:"https://img.sofascore.com/api/v1/player/1/image"},{competition:"Série B",season:"2026"});
  const model = plain(api.postCardModel(row,[metric(80)]));
  assert.equal(model.photo,null);
  assert.equal(model.licensed,false);
  assert.equal(model.source,"");
  assert.doesNotMatch(JSON.stringify(model),/1300000|2028|7[.,]01|sofascore/);
  assert.deepEqual(model.facts,["27 anos","1,87 m","Destro"]);
});

test("licensed editions carry the source, and credited photos keep author and license",()=>{
  const credit = {url:"https://upload.wikimedia.org/a.jpg",author:"Autora",license:"CC BY 4.0"};
  api.setTest({photoUrl:credit.url,photoCredit:credit},{competition:"Bundesliga",season:"2023/24",source:{name:"11footy",license:"CC BY-NC 4.0"}});
  const model = plain(api.postCardModel({...row,minutesPlayed:500},[metric(50)]));
  assert.equal(model.source,"Dados: 11footy · CC BY-NC 4.0");
  assert.equal(model.nonCommercial,true);
  assert.deepEqual(model.photo,credit);
  assert.match(model.note,/Amostra curta/);
});

test("editions without metrics show seasons, and licensed cards leave internal editions out",()=>{
  api.setTest({},{competition:"Série B",season:"2025",source:{name:"CBF",license:"CC BY 4.0"}});
  const history = [{season:"2026",competition:"Série B",minutes:900,licensed:false},{season:"2025",competition:"Série B",club:"Clube",minutes:2000,licensed:true,current:true},
    {season:"2024",competition:"Série B",club:"Outro",minutes:1000,licensed:true}];
  const model = plain(api.postCardModel(row,[],history));
  assert.equal(model.title,"Minutos por temporada");
  assert.deepEqual(model.bars.map(item=>[item.label,item.value,item.width]),[["2025 · Série B · Clube","2.000 min",100],["2024 · Série B · Outro","1.000 min",50]]);
  assert.doesNotMatch(model.note,/Percentil/);
});

test("long text wraps within the line limit and is cut with an ellipsis",()=>{
  const ctx = {measureText:text=>({width:text.length * 10})};
  assert.deepEqual(plain(api.postCardWrap(ctx,"um dois tres",70,2)),["um dois","tres"]);
  const lines = plain(api.postCardWrap(ctx,"um dois tres quatro cinco",70,2));
  assert.equal(lines.length,2);
  assert.ok(lines[1].endsWith("…") && lines[1].length <= 7);
});
