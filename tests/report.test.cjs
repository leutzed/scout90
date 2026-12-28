const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"..");
const context=vm.createContext({localStorage:{getItem:()=>null},countryName:code=>code});
for(const name of ["scout90-state.js","scout90-metrics.js","scout90-visual-report.js","scout90-triage-report.js","scout90-report.js"]) {
  let code=fs.readFileSync(path.join(root,name),"utf8");
  if(name==="scout90-visual-report.js")code=code.slice(code.indexOf("function visualReportVideoFocus"),code.indexOf("\n}\n",code.indexOf("function visualReportVideoFocus"))+3);
  vm.runInContext(code,context,{filename:name});
}
const build=vm.runInContext("scoutReport.build",context);
const cbf={license:"CC BY 4.0",attribution:"Súmulas da CBF",retrieved:"2026-12-01"};
const serieB={id:"b",competition:"Série B",season:"2026",source:cbf};
const forward={position:"F",positionsDetailed:["ST"],preferredFoot:"left",heightCm:186,birthDate:"1997-06-19"};
const make=(name,extra={},entry=serieB,bio={position:"D",positionsDetailed:["CB"],preferredFoot:"left"})=>({
  row:{player:{name},team:{name:"Clube"},minutesPlayed:1500,goals:4,assists:6,
    aerialDuelsWon:18,aerialDuelsWonPercentage:60,...extra},entry,bio});
// Onze atacantes com 0 a 10 gols em 900 minutos: percentil conhecido.
const strikers=Array.from({length:11},(_,i)=>make("Atacante "+i,{minutesPlayed:900,goals:i,penaltyGoals:0,possessionLost:10*i},serieB,forward));
const rowOf=(html,label)=>html.slice(html.indexOf('class="annex"')).match(new RegExp('<th scope="row">'+label.replace(/[()/%]/g,"\\$&")+'(?:<small>[^<]*</small>)?</th>(.*?)</tr>'))?.[1];
const headers=html=>[...html.slice(html.indexOf('class="annex"')).matchAll(/<th scope="row">([^<]*)/g)].map(m=>m[1]);

test("shows the raw value next to the percentile inside the position",()=>{
  const defenders=Array.from({length:20},(_,i)=>make("Zagueiro "+i,{minutesPlayed:900,goals:50}));
  const html=build([strikers[8]],{population:[...strikers,...defenders],columns:["goals"]});
  assert.equal(rowOf(html,"Gols/90"),'<td>0,80 <b class="p">P80</b></td>');
  assert.match(html,/Gols\/90<\/th><td class="num">0,80<\/td>.*?<b>P80<\/b>/);
  assert.match(html,/Percentil entre avançados · Série B 2026 · 11 jogadores com 450 min ou mais/);
});

test("inverts the percentile when lower is better",()=>{
  const html=build([strikers[1]],{population:strikers,columns:["possessionLost"]});
  assert.equal(rowOf(html,"Perdas de posse/90"),'<td>1,00 <b class="p">P90</b></td>');
  assert.match(html,/menor é melhor/);
});

test("very low volume is flagged instead of reported as no alert",()=>{
  const group=strikers.map((item,i)=>({...item,row:{...item.row,aerialDuelsWon:i,aerialDuelsWonPercentage:null}}));
  const html=build([group[0]],{population:group});
  assert.match(html,/Alerta:<\/b>[^<]*pouco volume em Duelos aéreos ganhos\/90 \(P0\)/);
  assert.doesNotMatch(html,/nenhum de amostra/);
});

test("other editions and short samples stay out of the reference group",()=>{
  const other=Array.from({length:9},(_,i)=>make("Outra "+i,{goals:90},{...serieB,id:"c",competition:"Série C"},forward));
  const short=Array.from({length:9},(_,i)=>make("Curto "+i,{minutesPlayed:449,goals:90},serieB,forward));
  assert.match(rowOf(build([strikers[8]],{population:[...strikers,...other,...short],columns:["goals"]}),"Gols/90"),/P80/);
});

test("without position data it compares with outfield players and says so",()=>{
  const blank=strikers.map(item=>({...item,bio:{}}));
  const html=build([blank[8]],{population:[...blank,{...make("Goleiro",{goals:0}),bio:{position:"G"}}],columns:["goals"]});
  assert.match(html,/Percentil entre jogadores de linha · Série B 2026 · 11 jogadores/);
  assert.match(html,/Quando a base não informa posição/);
});

test("no reference group means no percentile, and the raw value stays",()=>{
  const html=build([strikers[8]],{columns:["goals"]});
  assert.equal(rowOf(html,"Gols/90"),"<td>0,80</td>");
  assert.match(html,/Sem grupo de referência suficiente/);
  assert.doesNotMatch(html,/<b>P\d/);
});

test("profile facts lead the card and positions get their own sections",()=>{
  const wing={position:"M",positionsDetailed:["LW","ML"],preferredFoot:"right"};
  const html=build([make("Ponta Um",{},serieB,wing),strikers[8]],{population:strikers});
  assert.match(html,/29 anos · 186 cm · pé esquerdo · Avançado \(ST\)/);
  assert.match(html,/<h3>Pontas<\/h3>[\s\S]*Ponta Um[\s\S]*<h3>Avançados<\/h3>[\s\S]*Atacante 8/);
  assert.match(html,/mais de uma posição/);
  const cards=html.split('class="annex"')[0];
  assert.ok(!cards.slice(cards.indexOf("<h3>Avançados")).includes("Acerto em cruzamentos"));
  for(const table of cards.match(/<table class="key">.*?<\/table>/g))assert.ok(table.match(/scope="row"/g).length<=10);
});

test("empty rows leave the table and are listed, real zero stays",()=>{
  const html=build([make("Parcial",{goals:0,aerialDuelsWon:3,aerialDuelsWonPercentage:60})],{columns:["goals","tacklePct","aerialPct"]});
  assert.deepEqual(headers(html),["Gols/90","Vitória em duelos aéreos (%)"]);
  assert.match(rowOf(html,"Gols/90"),/0,00/);
  assert.match(html,/—<small>3\/5 · total estimado · amostra baixa/);
  assert.match(html,/Sem dado para estes jogadores: Acerto em desarmes \(%\)/);
  assert.match(html,/Não significa zero/);
});

test("source and licence go in the footer; unlicensed editions are marked internal",()=>{
  const club=build([make("Um")]);
  assert.match(club,/Série B 2026: Súmulas da CBF · CC BY 4\.0 · corte: 01\/12\/2026/);
  assert.doesNotMatch(club,/USO INTERNO|Não envie a clubes/);
  const internal=build([make("Um",{},{competition:"Série A",season:"2026"})]);
  assert.match(internal,/USO INTERNO · NÃO ENVIAR/);
  assert.match(internal,/Série A 2026: sem fonte licenciada declarada/);
});

test("proprietary rating, finance and internal view labels never appear",()=>{
  const html=build([make("Um",{rating:7.4})],{columns:["min","rating","salary","profileMarketValue","goals"],viewLabel:"Visão geral"});
  assert.doesNotMatch(html,/Nota média|7,40|Salário mensal|Valor de mercado|Visão geral|Maiores valores/);
  assert.match(html,/Colunas financeiras ficam fora/);
});

test("escapes imported text and flags mixed competitions and failed records",()=>{
  const html=build([make("<script>alert(1)</script>"),make("Outra liga",{},{competition:"Série C",season:"2026"})],
    {requested:3,criteria:["<img src=x>"]});
  assert.match(html,/&lt;script&gt;/);
  assert.match(html,/&lt;img src=x&gt;/);
  assert.doesNotMatch(html,/<script|<img|href=/);
  assert.match(html,/mistura ligas ou temporadas/);
  assert.match(html,/1 registro\(s\) selecionado\(s\) não carregaram/);
});

test("wide selections get split tables",()=>{
  const html=build(Array.from({length:5},(_,i)=>make("Jogador "+i,{team:{name:"Clube "+i}})));
  assert.equal(html.match(/<table class="full">/g).length,2);
  assert.match(html,/Clube 4 · Série B · 2026/);
  assert.throws(()=>build([]),/Selecione pelo menos um jogador/);
});

test("Totais, Por 90 and Só % follow the table that generated the report",()=>{
  const players=[make("Seleção",{minutesPlayed:900,totalShots:0})];
  const columns=["goals","xg","assists"];
  const totals=build(players,{columns,mode:"count",withTotals:true});
  const rates=build(players,{columns,mode:"rate",withTotals:true});
  assert.deepEqual(headers(totals),["Gols","xG","Assistências"]);
  assert.equal(rowOf(totals,"Gols"),"<td>4</td>");
  assert.equal(rowOf(rates,"Gols/90"),"<td>0,40<small>4 total</small></td>");
  assert.match(rowOf(totals,"xG"),/Sem finalizações/);
  assert.match(totals,/favorecem quem jogou mais/);
  assert.deepEqual(headers(build(players,{columns:["aerialPct"],mode:"percent"})),["Vitória em duelos aéreos (%)"]);
});

test("every table metric belongs to a named group",()=>{
  const keys=vm.runInContext("[...new Set(Object.values(profiles).flatMap(p=>p.cols))].filter(k=>!financeColumns.includes(k) && k!=='rating')",context);
  const row=Object.fromEntries(vm.runInContext("Object.values(fields).map(f=>f[2]).filter(Boolean)",context).map(k=>[k,5]));
  assert.doesNotMatch(build([make("Um",row)],{columns:[...keys]}),/>Outras</);
});

test("tested against the original published Brasileirão dataset",()=>{
  const base=JSON.parse(fs.readFileSync(path.join(root,"brasileirao-serie-a-2026.json"),"utf8"));
  const entry={competition:base.competition,season:base.season};
  const population=base.results.map(row=>({row,entry,bio:row.player.profile ?? {}}));
  const records=population.filter(x=>x.row.minutesPlayed >= 900 && x.row.aerialDuelsWonPercentage > 30).slice(0,3);
  const html=build(records,{population});
  assert.equal(records.length,3);
  for(const {row} of records)assert(html.includes(row.player.name));
  assert.match(html,/<b class="p">P\d+<\/b>/);
});
