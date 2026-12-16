const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
const similarity=read("scout90-similarity.js");
const context=vm.createContext({localStorage:{getItem:()=>null},document:{getElementById:()=>({addEventListener(){}})}});
for (const name of ["scout90-state.js","scout90-metrics.js","scout90-similar-radar.js"])
  vm.runInContext(read(name),context);
vm.runInContext(similarity.slice(similarity.indexOf("function searchBound"),similarity.indexOf("function similarityRanking")),context);
vm.runInContext(read("scout90-visual-report.js"),context);
const api=vm.runInContext("({visualReportBuild,visualReportRankingAxes,visualReportKeys,visualReportPlayer})",context);
const player=(name,tackles,minutes=900)=>({player:{name},team:{name:"Clube"},minutesPlayed:minutes,tackles,goals:2,assists:2,totalShots:8});
const model=(n=2)=>{
  const players=Array.from({length:n},(_,i)=>api.visualReportPlayer(player("Jogador "+(i+1),i),
    {competition:"Série B",season:"2026"},"Atende ao recorte atual"));
  return {players,axes:["tackles","goals","assists"].map(key=>({key,label:key,percentiles:players.map((x,i)=>i/5)})),
    keys:["tackles","goals","shotsPerGoal"],mode:"rate",origin:"Jogadores",viewLabel:"Avançados",scope:"Série B",
    filters:["Minutos ≥ 900","Finalizações por gol < 9"],radarScope:"P0–P100",videoFocus:"Conferir jogo de costas."};
};
test("portable report includes thresholds, exact values, one A4 print layout and the selected marks",()=>{
 const html=api.visualReportBuild(model(6));
 assert.match(html,/@page\{size:A4 portrait/);
 assert.match(html,/Finalizações por gol &lt; 9/);
 assert.match(html,/<td>4,00<\/td>/);
 assert.match(html,/Jogador 6/);
 assert.match(html,/Imprimir \/ salvar como PDF/);
 assert.equal((html.match(/<svg/g)||[]).length,6);
 assert.doesNotMatch(html,/src=|href=/);
});
test("two-player preview keeps missing values open instead of inventing zero",()=>{
 const m=model();
 m.axes[0].percentiles[1]=null;
 m.players[1].name="<script>bad</script>";
 const html=api.visualReportBuild(m,{preview:true});
 assert.equal((html.match(/<svg/g)||[]).length,1);
 assert.equal((html.match(/class="area"/g)||[]).length,1);
 assert.match(html,/class="gap"/);
 assert.match(html,/percentil indisponível/);
 assert.match(html,/&lt;script&gt;/);
 assert.doesNotMatch(html,/<script>|window\.print/);
});
test("nonmembers have no misleading rank and financial fields never become report metrics",()=>{
 const cohort=[player("A",0),player("B",2),player("C",4)];
 const outsiders=player("D",6);
 const axes=api.visualReportRankingAxes([cohort[0],cohort[2],outsiders],cohort,["tackles"],"rate");
 assert.equal(JSON.stringify(axes[0].percentiles),"[0,1,null]");
 assert.equal(JSON.stringify(api.visualReportKeys(["salary","value","tackles"],["goals","contract"])),'["tackles","goals"]');
 assert.throws(()=>api.visualReportBuild(model(7)),/1 a 6/);
});
