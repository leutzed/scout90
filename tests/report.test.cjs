const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"..");
const context=vm.createContext({localStorage:{getItem:()=>null}});
for(const name of ["scout90-state.js","scout90-metrics.js","scout90-report.js"])
  vm.runInContext(fs.readFileSync(path.join(root,name),"utf8"),context,{filename:name});
const build=vm.runInContext("scoutReport.build",context);
const make=(name,extra={},entry={competition:"Série B",season:"2026"})=>({
  row:{player:{name},team:{name:"Clube"},minutesPlayed:1500,goals:4,assists:6,
    aerialDuelsWon:18,aerialDuelsWonPercentage:60,...extra},
  entry,bio:{position:"D",positionsDetailed:["CB"],preferredFoot:"left"}
});

test("exports selected players, percent and its estimated count, with no factor of 90",()=>{
  const html=build([make("Primeiro"),make("Segundo",{aerialDuelsWon:20,aerialDuelsWonPercentage:50})]);
  assert.match(html,/Primeiro/);
  assert.match(html,/Segundo/);
  assert.match(html,/60,00%<small>18\/30 · total estimado/);
  assert.match(html,/50,00%<small>20\/40 · total estimado/);
  assert.match(html,/Maiores valores nesta seleção/);
  assert.match(html,/Imprimir \/ salvar em PDF/);
  assert.doesNotMatch(html,/src=|href=/);
});

test("preserves real zero and suppresses unsupported or small aerial samples",()=>{
  const html=build([make("Dados parciais",{goals:0,aerialDuelsWon:3,aerialDuelsWonPercentage:60})]);
  assert.match(html,/Gols\/90<\/th><td>0,/);
  assert.match(html,/—<small>3\/5 · total estimado · amostra baixa/);
  assert.match(html,/Acerto em desarmes \(%\)<\/th><td>—/);
  assert.match(html,/Não significa zero/);
});

test("escapes imported text and flags mixed competitions and failed records",()=>{
  const html=build([make("<script>alert(1)</script>"),make("Outra liga",{},{
    competition:"Série C",season:"2026"
  })],{requested:3});
  assert.match(html,/&lt;script&gt;/);
  assert.doesNotMatch(html,/<script>|Maiores valores nesta seleção/);
  assert.match(html,/mistura ligas ou temporadas/);
  assert.match(html,/1 registro\(s\) selecionado\(s\) não carregaram/);
});

test("repeated records keep period and club, and wide selections get split tables",()=>{
  const html=build(Array.from({length:5},(_,i)=>make("Jogador "+i,{team:{name:"Clube "+i}})));
  assert.equal(html.match(/<table>/g).length,2);
  assert.match(html,/Jogador 4/);
  assert.match(html,/Clube 4 · Série B · 2026/);
  assert.throws(()=>build([]),/Selecione pelo menos um jogador/);
});

test("tested against the original published Brasileirão dataset",()=>{
  const base=JSON.parse(fs.readFileSync(path.join(root,"brasileirao-serie-a-2026.json"),"utf8"));
  const records=base.results.filter(x=>x.minutesPlayed >= 900 && x.aerialDuelsWonPercentage > 30).slice(0,3)
    .map(row=>({row,entry:base,bio:{position:row.player.profile?.position}}));
  const html=build(records);
  assert.equal(records.length,3);
  for(const {row} of records)assert(html.includes(row.player.name));
  assert.match(html,/Brasileirão Série A · 2026/);
  assert.match(html,/Vitória em duelos aéreos \(%\)/);
});

const reportHeaders = html => [...html.matchAll(/<th scope="row">([^<]*)<\/th>/g)].map(match=>match[1]);

test("Só % exports the same custom columns in order, even when one column has no data",()=>{
  const html=build([make("Seleção")],{columns:["min","aerialPct","tacklePct","passPct"],mode:"percent",viewLabel:"Zagueiros"});
  assert.deepEqual(reportHeaders(html),["Minutos","Vitória em duelos aéreos (%)","Acerto em desarmes (%)","Acerto no passe (%)"]);
  assert.match(html,/Visualização · Zagueiros · Só %/);
  assert.match(html,/60,00%<small>18\/30 · total estimado/);
  assert.match(html,/Acerto em desarmes \(%\)<\/th><td>—/);
  assert.doesNotMatch(html,/Gols\/90|Gols: /);
});

test("Totais and Por 90 reuse table values and keep private financial columns out",()=>{
  const players=[make("Seleção",{minutesPlayed:900,totalShots:0})];
  const columns=["goals","salary","xg","profileMarketValue","assists"];
  const totals=build(players,{columns,mode:"count",withTotals:true});
  const rates=build(players,{columns,mode:"rate",withTotals:true});
  assert.deepEqual(reportHeaders(totals),["Gols","xG","Assistências"]);
  assert.deepEqual(reportHeaders(rates),["Gols/90","xG/90","Assistências/90"]);
  assert.match(totals,/Gols<\/th><td>4<\/td>/);
  assert.match(rates,/Gols\/90<\/th><td>0,40<small>4 total/);
  assert.match(totals,/xG<\/th><td>Sem finalizações/);
  assert.match(totals,/Colunas financeiras ficam fora/);
  assert.doesNotMatch(totals,/Salário mensal|Valor estimado/);
});
