const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
const similarity=read("scout90-similarity.js");
const context=vm.createContext({localStorage:{getItem:()=>null},document:{getElementById:()=>({addEventListener(){}})}});
for (const name of ["scout90-state.js","scout90-metrics.js","scout90-similar-radar.js"]) vm.runInContext(read(name),context);
vm.runInContext(similarity.slice(similarity.indexOf("function searchBound"),similarity.indexOf("function similarityRanking")),context);
vm.runInContext(read("scout90-visual-report.js"),context);
vm.runInContext(read("scout90-triage-report.js"),context);
const api=vm.runInContext("({triageLicensed,triageReportModel,triageReportBuild,triageAge,triagePositionGroup,triageCriterion,triageSourceLine,triageRank})",context);
const entry={competition:"Brasileirão Série B",season:"2026",country:"br",source:{author:"BrazilianFootball/Data",license:"CC BY 4.0",retrieved:"2026-12-20"}};
const make=(id,name,position,minutes,extra={})=>({row:{player:{id,name},team:{id:1,name:"Clube "+id},minutesPlayed:minutes,
  goals:Math.round(id/2),penaltyGoals:0,assists:id%4,keyPasses:id,tackles:20-id,interceptions:5,totalShots:id*3,shotsOnTarget:id,
  aerialDuelsWon:id*4,aerialDuelsWonPercentage:40+id,rating:7.1,matchesStarted:10,...extra},
  entry,bio:{position,positionsDetailed:position==="F"?["ST"]:["CB"],birthDate:"1998-07-10"}});
const population=[...Array.from({length:12},(_,i)=>make(i+1,"Atacante "+(i+1),"F",1000+i*100)),
  ...Array.from({length:8},(_,i)=>make(100+i,"Zagueiro "+i,"D",1500,{goals:9}))];
const model=extra=>api.triageReportModel({records:[population[11],population[3]],population,priority:["nonPen","aerial"],
  columns:["goals","nonPen","assists","key","shots","aerial","aerialPct","tackles","rating","salary"],
  question:"Centroavante de área, até 28 anos",origin:"Avançados · Por 90",scope:"Série B · 2026",
  funnel:{total:20,reference:12,passed:4,missing:3,outside:0},sources:[api.triageSourceLine(entry)],...extra});

test("two A4 pages with question, criteria, funnel, shortlist, bars, timeline and video checklist",()=>{
  const html=api.triageReportBuild(model());
  assert.match(html,/@page\{size:A4 portrait/);
  assert.match(html,/\.page\+\.page\{break-before:page\}/);
  assert.equal((html.match(/<main class="page">/g)||[]).length,2);
  assert.match(html,/Centroavante de área, até 28 anos/);
  assert.match(html,/Passaram nos critérios/);
  assert.match(html,/3 registros ficaram fora por falta de dado/);
  assert.match(html,/Forte:/);
  assert.match(html,/Alerta:/);
  assert.match(html,/Minutos por temporada/);
  assert.match(html,/O que validar em vídeo/);
  assert.match(html,/movimentos sem bola/);
  assert.match(html,/Sem ajuste de nível entre ligas/);
  assert.match(html,/Brasileirão Série B 2026: BrazilianFootball\/Data · CC BY 4.0 · corte: 20\/12\/2026/);
  assert.doesNotMatch(html,/src=|href=/);
});

test("percentiles compare only the same position and never show rating or finance",()=>{
  const m=model();
  assert.match(m.cohortLabel,/^atacantes com pelo menos 450 min/);
  const goals=m.players[0].metrics.find(x=>x.key==="goals");
  assert(goals.pct>=80); // os zagueiros com 9 gols ficariam acima se entrassem no grupo
  const html=api.triageReportBuild(m);
  assert.doesNotMatch(html,/Nota média|Salário mensal|Salário anualizado/);
  assert(m.keys.length<=10);
  assert(!m.keys.some(k=>k.key==="rating"||k.key==="salary"||k.key==="min"));
  const tackles=m.players[0].metrics.find(x=>x.key==="tackles");
  assert(Number.isFinite(tackles.pct));
});

test("age uses the season reference date and a missing history is stated, not invented",()=>{
  assert.equal(api.triageAge("1998-07-10","2026"),28);
  assert.equal(api.triageAge("1998-07-10","2025/26"),27);
  assert.equal(api.triageAge(null,"2026"),null);
  const m=model();
  assert.equal(m.players[0].age,28);
  assert.match(m.players[0].historyNote,/Só esta temporada aparece/);
});

test("short samples and missing values are alerts, not zeros; text is escaped",()=>{
  const thin=make(50,"<b>Novo</b>","F",300,{keyPasses:null});
  const m=api.triageReportModel({records:[thin],population:[...population,thin],columns:["goals","key"],question:"<script>x</script>"});
  assert.match(m.players[0].reading.alert,/amostra curta \(300 min\)/);
  assert.match(m.players[0].reading.alert,/1 métrica sem dado/);
  const html=api.triageReportBuild(m);
  assert.match(html,/&lt;script&gt;/);
  assert.match(html,/&lt;b&gt;Novo/);
  assert.doesNotMatch(html,/<script>/);
  assert.throws(()=>api.triageReportBuild({...m,players:[]}),/1 a 6/);
});

test("absolute criteria are translated into the share of the reference group",()=>{
  const rows=population.slice(0,12).map(r=>r.row);
  const step={key:"goals",label:"Gols ≥ 5",evaluate:row=>row.goals>=5?"pass":"fail"};
  const c=api.triageCriterion(step,rows);
  assert.match(c.detail,/% do grupo de referência atende/);
  assert.equal(api.triageCriterion({label:"Minutos ≥ 900",evaluate:()=>"pass"},rows).detail,undefined);
});

test("declared sources carry license and cut date",()=>{
  const s=api.triageSourceLine({competition:"Brasileirão Série A",season:"2025",source:{attribution:"BrazilianFootball/Data",license:"CC BY 4.0",retrieved:"2026-12-20"}});
  assert.equal(s.text,"BrazilianFootball/Data · CC BY 4.0");
  assert.equal(s.cut,"2026-12-20");
});

test("only editions with a declared license reach the report",()=>{
  const unlicensed={competition:"Brasileirão Série B",season:"2026",country:"br"};
  const outsider={...make(70,"Sem licença","F",2000),entry:unlicensed};
  assert.equal(api.triageLicensed(entry),true);
  assert.equal(api.triageLicensed(unlicensed),false);
  assert.equal(api.triageLicensed({source:{name:"Sem licença"}}),false);
  const m=api.triageReportModel({records:[population[11],outsider],population:[...population,outsider],columns:["goals"]});
  assert.equal(m.players.length,1);
  assert.match(m.notes.join(" "),/1 registro ficou fora por vir de base sem fonte licenciada/);
  assert.equal(m.sources.length,1);
  assert.throws(()=>api.triageReportModel({records:[outsider],population:[outsider],columns:["goals"]}),/fonte licenciada/);
  const nc=api.triageSourceLine({competition:"Bundesliga",season:"2024/25",source:{author:"11footy",license:"CC BY-NC 4.0"}});
  assert.match(nc.text,/uso não comercial/);
});

test("without position data the cohort is every player and the label says so",()=>{
  const cbf={competition:"Brasileirão Série B",season:"2025",country:"br",source:{author:"BrazilianFootball/Data",license:"CC BY 4.0"}};
  const rows=Array.from({length:10},(_,i)=>({row:{player:{id:3e15+i,name:"J"+i},team:{id:1,name:"C"},minutesPlayed:1000+i*100,goals:i,matchesStarted:10},entry:cbf,bio:{}}));
  const m=api.triageReportModel({records:[rows[9]],population:rows,columns:["goals","appearances"]});
  assert.match(m.cohortLabel,/^todos os jogadores com pelo menos 450 min.*a base não informa posição/);
  assert.equal(m.players[0].metrics.find(x=>x.key==="goals").pct,100);
  assert.equal(m.players[0].age,null);
});

test("the internal preview accepts unlicensed editions but is marked to stay away from clubs",()=>{
  const internalEntry={competition:"Brasileirão Série B",season:"2026",country:"br"};
  const unlicensed=population.map(item=>({...item,entry:internalEntry,key:"k"+item.row.player.id}));
  const records=[unlicensed[11],unlicensed[3]];
  assert.throws(()=>api.triageReportModel({records,population:unlicensed}),/fonte licenciada/);
  const m=api.triageReportModel({records,population:unlicensed,internal:true,priority:["nonPen"],columns:["goals","nonPen"]});
  assert.equal(m.internal,true);
  assert.equal(m.players[0].key,"k12");
  assert.match(m.sources[0].text,/uso interno/);
  const html=api.triageReportBuild(m);
  assert.match(html,/PRÉVIA INTERNA · NÃO ENVIAR/);
  assert.match(html,/Não envie a clubes/);
  const club=api.triageReportBuild(model());
  assert.doesNotMatch(club,/PRÉVIA INTERNA/);
});

test("CBF sheets: keepers-only bases compare outfield players, alerts read penalties and bench, goals to rewatch",()=>{
  const cbf={competition:"Brasileirão Série B",season:"2026",country:"br",source:{author:"BrazilianFootball/Data",license:"CC BY 4.0"}};
  const row=(id,name,extra={})=>({row:{player:{id:3e15+id,name},team:{id:9,name:"Clube "+id},minutesPlayed:1500+id*20,
    appearances:30,matchesStarted:28,goals:id%9,penaltyGoals:0,...extra},entry:cbf,bio:{}});
  const pop=[...Array.from({length:14},(_,i)=>row(i+1,"Jogador "+(i+1))),
    ...Array.from({length:3},(_,i)=>({...row(50+i,"Goleiro "+i,{goals:0}),bio:{position:"G"}}))];
  const star=row(30,"MIKAEL (CBF 599514)",{goals:18,penaltyGoals:4,appearances:36,matchesStarted:28,goalEvents:[
    {date:"2026-05-17",opponent:"Sport Recife",minute:"39'",decisive:true},
    {date:"2026-03-21",opponent:"Vila Nova FC",minute:"19'",decisive:true},
    {date:"2026-06-01",opponent:"Avaí",minute:"90+2'",decisive:true,penalty:true},
    {date:"2026-08-02",opponent:"Goiás",minute:"70'",decisive:false}]});
  const m=api.triageReportModel({records:[star],population:[...pop,star],priority:["nonPen"],columns:["nonPen","goals","starts"],
    minutes:1500,question:"Atacante que faz gol sem depender de pênalti."});
  assert.match(m.cohortLabel,/^jogadores de linha com pelo menos 1\.500 min/);
  assert.match(m.cohortLabel,/só identifica goleiros/);
  assert.equal(m.positional,false);
  const p=m.players[0];
  assert.equal(p.name,"Mikael");
  assert.match(p.reading.alert,/4 dos 18 gols de pênalti/);
  assert.match(p.reading.alert,/8 jogos saindo do banco/);
  assert.match(p.reading.strength,/3 gols deram vantagem ou empate/);
  assert.equal(p.goalLine,"Gols para rever: x Vila Nova FC (21/03, 19'), x Sport Recife (17/05, 39'), x Goiás (02/08, 70').");
  const html=api.triageReportBuild(m);
  assert.match(html,/Daniel Leutze · leutzed\.github\.io\/scout90/);
  assert.match(html,/Percentis no grupo de referência/);
  assert.doesNotMatch(html,/Percentis por posição/);
  assert.match(html,/Foco geral:/);
  assert.match(html,/idade não consta na fonte/);
  assert.doesNotMatch(html,/Avaí/); // pênalti não entra entre os gols para rever
});

test("video checklist states the general focus once and keeps per-player lines specific",()=>{
  const html=api.triageReportBuild(model());
  assert.equal((html.match(/movimentos sem bola/g)||[]).length,1);
});
