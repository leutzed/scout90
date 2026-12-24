"use strict";

const visualReportColors=["#066a59","#185fa0","#a23f0c","#763bbb","#a32759","#674f10","#365925"];
const visualReportMax=6;
const visualReportFits=players=>players.length>0 && players.length<=visualReportMax + Number(players.filter(p=>p.pinned).length===1);
const visualNumericTypes=new Set(["count","rate","percent","decimal"]);

function visualReportCrop(value,limit=115) {
  const text=String(value??"").replace(/\s+/g," ").trim();
  return text.length<=limit ? text : text.slice(0,limit-1)+"…";
}

function visualReportKeys(priority,fallback) {
  return [...new Set([...priority,...fallback])].filter(key=>key!=="min" && Object.hasOwn(fields,key) &&
    visualNumericTypes.has(fields[key][1]) && !financeColumns.includes(key));
}

function visualReportRankingAxes(players,cohort,keys,mode) {
  const members=new Set(cohort);
  return keys.flatMap(key=>{
    const values=cohort.map(row=>measurement(row,key,mode)).filter(Number.isFinite).sort((a,b)=>a-b);
    if (values.length<3 || values[0]===values.at(-1)) return [];
    const percentiles=players.map(row=>{
      const value=measurement(row,key,mode);
      return members.has(row) && Number.isFinite(value) ? percentile(values,value) : null;
    });
    if (!percentiles.some(Number.isFinite)) return [];
    return [{key,label:metricLabel(key,mode),percentiles}];
  }).slice(0,6);
}

function visualReportVideoFocus(role) {
  const lines={
    goalkeeper:"Conferir posicionamento, tomada de decisão nas saídas e jogo com os pés sob pressão.",
    centerback:"Conferir defesa da área e da profundidade, duelo aéreo sob pressão e saída de bola.",
    recovery:"Conferir defesa da área e da profundidade, duelo aéreo sob pressão e saída de bola.",
    aerial:"Conferir tempo de salto, qualidade da oposição e destino da bola após o duelo.",
    fullback:"Conferir defesa no mano a mano, retorno e qualidade do último passe.",
    wings:"Conferir desequilíbrio no mano a mano, último passe e recomposição.",
    holding:"Conferir coberturas, recepção sob pressão e passe que quebra a primeira linha.",
    boxToBox:"Conferir chegada à área, recomposição e escolhas nas transições.",
    playmaker:"Conferir recepção entre linhas, passe sob pressão e criação contra bloco baixo.",
    creation:"Conferir recepção entre linhas, passe sob pressão e criação contra bloco baixo.",
    forward:"Conferir movimentos sem bola, proteção de costas e qualidade das finalizações.",
    finishing:"Conferir movimentos sem bola, proteção de costas e qualidade das finalizações."
  };
  return Object.hasOwn(lines,role) ? lines[role] :
    "Conferir função real, decisões sob pressão e repetição do comportamento em partidas diferentes.";
}

function visualReportChart(axes,players) {
  if (axes.length<3) return '<p class="empty-chart">Menos de três métricas com percentis comparáveis. Confira os valores na tabela.</p>';
  const n=axes.length;
  const grid=[.25,.5,.75,1].map(scale=>'<polygon class="grid" points="' +
    axes.map((_,i)=>similarityRadarPoint(i,n,scale).join(",")).join(" ")+'"/>').join("");
  const guides=axes.map((_,i)=>{
    const [x,y]=similarityRadarPoint(i,n,1);
    const [lx,ly]=similarityRadarPoint(i,n,1,146);
    return '<line class="grid" x1="240" y1="177" x2="'+x+'" y2="'+y+'"/><text x="'+lx+'" y="'+ly+
      '" text-anchor="middle" dominant-baseline="middle">'+(i+1)+'</text>';
  }).join("");
  const chart=(ids)=>'<svg viewBox="75 13 330 328" role="img" aria-label="Radar P0 a P100 para '+
    h(ids.map(i=>visualReportCrop(players[i].name,65)).join(" e "))+'">'+grid+guides+ids.map(i=>{
      const {points,polygon,segments}=similarityRadarSeries(axes.map(axis=>axis.percentiles[i]));
      const color=visualReportColors[i];
      return '<g stroke="'+color+'" fill="'+color+'">'+(polygon?'<polygon points="'+polygon+
        '" class="area"/>':segments.map(([a,b])=>'<polyline class="gap" points="'+a.join(",")+" "+b.join(",")+'"/>').join(""))+
        points.map(p=>p?'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4"/>':"").join("")+'</g>';
    }).join("")+'</svg>';
  const legend=axes.map(({label},i)=>'<li><b>'+(i+1)+'</b> '+h(visualReportCrop(label,62))+'</li>').join("");
  const graph=players.length<=2 ? '<div class="visual-overlay">'+chart(players.map((_,i)=>i))+'</div>' :
    '<div class="visual-small">'+players.map((p,i)=>'<figure>'+chart([i])+'<figcaption><b style="color:'+
      visualReportColors[i]+'">'+(i+1)+'</b> '+h(visualReportCrop(p.name,28))+'</figcaption></figure>').join("")+'</div>';
  return '<div class="graphic">'+graph+'<ol class="axes">'+legend+'</ol></div>';
}

function visualReportBuild(model,{preview=false}={}) {
  const {players,axes,keys,mode,origin,viewLabel,scope,filters,radarScope,videoFocus,caveats=[],now=new Date()}=model;
  if (!visualReportFits(players)) throw Error("O resumo visual aceita de 1 a 6 jogadores, além de uma referência fixada.");
  const shown=filters.slice(0,10);
  const control=preview?"":'<button type="button" onclick="window.print()">Imprimir / salvar como PDF</button>';
  const fmt=new Intl.NumberFormat("pt-BR");
  const mixed=new Set(players.map(p=>[p.league,p.season].join(" · "))).size>1;
  const cards=players.map((p,i)=>{
    const minutes=Number.isFinite(p.minutes) ? fmt.format(p.minutes)+" min" : "Minutos não informados";
    const y=p.status ? " · "+p.status : "";
    return '<li><span class="player-index" style="background:'+visualReportColors[i]+'">'+(i+1)+'</span><div><strong>'+
      h(visualReportCrop(p.name,52))+'</strong><small>'+h(visualReportCrop([p.club,p.league,p.season].filter(Boolean).join(" · "),66))+
      '</small><small>'+h(minutes+y)+'</small></div></li>';
  }).join("");
  const table=keys.length ? '<table><thead><tr><th scope="col">Métrica</th>'+players.map((p,i)=>
    '<th scope="col" title="'+h(visualReportCrop(p.name,70))+'">'+(i+1)+'</th>').join("")+'</tr></thead><tbody>'+
    keys.map(key=>'<tr><th scope="row">'+h(visualReportCrop(metricLabel(key,mode),62))+'</th>'+players.map(p=>
      '<td>'+h(visualReportCrop(cell(p.row,key,mode,p.bio),26))+'</td>').join("")+'</tr>').join("")+'</tbody></table>':
    '<p>Não há métricas numéricas disponíveis para este perfil.</p>';
  const missing=axes.some(axis=>axis.percentiles.some(value=>!Number.isFinite(value)));
  const notes=[...caveats,
    missing ? "Radar aberto ou vazio: percentil indisponível. Traço na tabela não é zero." : "Traço na tabela não é zero.",
    mixed ? "Ligas ou temporadas diferentes, sem ajuste de nível." : ""].filter(Boolean);
  return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>Resumo visual · Scout90</title><style>'+
    ':root{color-scheme:light}*{box-sizing:border-box}body{margin:0;color:#172438;background:#edf2f6;font:13px/1.3 system-ui,sans-serif}'+
    'main{max-width:800px;margin:10px auto;background:white;padding:18px}h1,h2,p,figure{margin:0}h1{font-size:29px;line-height:1.08}'+
    'h2{font-size:15px;margin:10px 0 4px}p{margin:4px 0}small{display:block;font-size:.87em;color:#354b62}header{padding-bottom:7px;border-bottom:2px solid #145e64}'+
    '.eyebrow{font-weight:750;letter-spacing:.10em;color:#145e64}.muted{color:#435a70;font-size:.9em}.criteria,.people,.axes{list-style:none;margin:0;padding:0}'+
    '.criteria{display:flex;flex-wrap:wrap;gap:3px 5px}.criteria li{padding:2px 5px;border:1px solid #c4d2de;border-radius:4px;overflow-wrap:anywhere}'+
    '.people{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 6px}.people li{display:flex;gap:5px;padding:4px;border-bottom:1px solid #c8d4df;overflow-wrap:anywhere}'+
    '.player-index{display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;color:#fff;font-weight:700;flex:none}'+
    '.graphic{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,1fr);align-items:center;gap:8px}.visual-overlay svg{display:block;width:100%;max-height:230px}.axes li{padding:2px 0;overflow-wrap:anywhere}.axes b{color:#145e64}'+
    '.visual-small{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;text-align:center}.visual-small svg{width:100%;height:98px;display:block}.visual-small figcaption{font-size:.83em;overflow-wrap:anywhere}'+
    'svg .grid{fill:none;stroke:#718b9e;stroke-opacity:.58;stroke-width:1.5}svg text{font-size:22px;font-weight:700;fill:#264763}svg .area{fill-opacity:.15;stroke-width:4}svg .gap{fill:none;stroke-width:4;stroke-dasharray:7 4}'+
    'table{width:100%;border-collapse:collapse;table-layout:fixed;font-variant-numeric:tabular-nums}td,th{padding:3px;text-align:center;border-bottom:1px solid #d3dde6;overflow-wrap:anywhere}th:first-child{text-align:left;width:32%}thead{background:#e8f1f4}'+
    'aside{border-top:1px solid #cbd7e1;margin-top:8px;padding-top:4px}button{font:inherit;padding:5px 9px;border:1px solid #145e64;border-radius:5px;background:#fff;color:#145e64}'+
    '@media screen and (max-width:480px){main{margin:0;padding:10px}h1{font-size:24px}.graphic{grid-template-columns:minmax(0,2fr) minmax(0,1fr)}table{font-size:11px}}'+
    '@page{size:A4 portrait;margin:10mm}@media print{body{font:9pt/1.22 system-ui,sans-serif;background:#fff;print-color-adjust:exact;-webkit-print-color-adjust:exact}main{max-width:none;margin:0;padding:0}button{display:none}h1{font-size:22pt}h2{font-size:11pt;margin-top:2.5mm}header,section,aside{break-inside:avoid}'+
    'td,th{padding:1mm .7mm}.visual-overlay svg{max-height:57mm}.visual-small{grid-template-columns:repeat(4,minmax(0,1fr))}.visual-small svg{height:24mm}.criteria{gap:1mm}.criteria li{padding:.45mm 1mm}.people{grid-template-columns:repeat(3,minmax(0,1fr))}}'+
    '</style></head><body><main><header><p class="eyebrow">SCOUT90 · TRIAGEM DE JOGADORES</p><h1>Resumo visual</h1><p>'+
    h(visualReportCrop([origin,viewLabel,scope].filter(Boolean).join(" · "),150))+'</p><p class="muted">'+h(players.length+
    (players.length===1?" registro":" registros")+" · "+new Intl.DateTimeFormat("pt-BR",{dateStyle:"short"}).format(now))+'</p>'+control+'</header>'+
    '<section><h2>Recorte e critérios</h2><ul class="criteria">'+(shown.length?shown.map(x=>'<li>'+h(visualReportCrop(x,90))+'</li>').join(""):
      '<li>Sem filtros adicionais</li>')+(filters.length>shown.length?'<li>+'+(filters.length-shown.length)+' filtros não exibidos no resumo</li>':"")+
    '</ul></section><section><h2>Jogadores da seleção</h2><ul class="people">'+cards+'</ul></section>'+
    '<section><h2>Radar de percentis</h2><p class="muted">'+h(visualReportCrop(radarScope,150))+'</p>'+visualReportChart(axes,players)+'</section>'+
    '<section><h2>Números para decidir quem observar</h2>'+table+'</section>'+
    '<aside><h2>O que conferir em vídeo</h2><p>'+h(videoFocus)+'</p><p class="muted">'+h(notes.join(" "))+'</p></aside></main></body></html>';
}

function visualReportPlayer(row,entry,status="") {
  return {row,name:row.player.name,club:row.team.name,league:entry?.competition,season:entry?.season,minutes:row.minutesPlayed,status};
}

let pendingVisualReport;
function openVisualReport(model) {
  const dialog=$("visual-report-dialog");
  $("visual-report-frame").srcdoc=visualReportBuild(model,{preview:true});
  pendingVisualReport=model;
  if (!dialog.open) dialog.showModal();
}

function openRankingVisualReport(players,origin,columns,records=players.map(row=>({row,entry:row._edition ?? base}))) {
  if (!visualReportFits(records)) {
    notice("O resumo visual aceita até 6 jogadores e uma referência fixada. Para listas maiores, use Exportar relatório.");
    return;
  }
  const scopeSteps=rankingScopeSteps();
  const resultSteps=rankingResultSteps(columns);
  const filters=[...scopeSteps,...resultSteps].filter(step=>!step.private)
    .map(step=>step.label);
  const priority=resultSteps.filter(step=>!step.private && step.key).map(step=>step.key);
  const allKeys=visualReportKeys(priority,columns).filter(key=>priority.includes(key) ||
    records.some(({row,bio})=>measurement(row,key,unit,bio)!=null));
  const keys=allKeys.slice(0,6);
  const axes=visualReportRankingAxes(records.map(r=>r.row),benchmark,visualReportKeys(priority,columns),unit);
  const competition=$("competition-select").selectedOptions[0]?.textContent;
  const season=$("dataset").selectedOptions[0]?.textContent;
  const modeLabel={rate:"Por 90",count:"Totais",percent:"Só %"}[unit];
  const notes=[];
  if ([...scopeSteps,...resultSteps].some(step=>step.private)) notes.push("Filtros financeiros omitidos.");
  if (allKeys.length>keys.length) notes.push("Mais métricas no relatório completo.");
  const passes=new Set(lastResults.map(playerKey));
  if (records.some(r=>r.pinned && r.usesSnapshot)) notes.push("A referência de outro recorte usa os valores salvos e não recebe percentis da base ativa.");
  openVisualReport({players:records.map(({row,entry,bio,pinned,usesSnapshot})=>({
    ...visualReportPlayer(row,entry,pinned ? (usesSnapshot ? "Referência fixada · recorte salvo" : "Referência fixada") :
      passes.has(playerKey(row))?"Atende ao recorte atual":"Fora do recorte atual"),bio,pinned
  })),
    axes,keys,mode:unit,origin,viewLabel:[profiles[profile].label,modeLabel].join(" · "),
    scope:[competition,season].filter(Boolean).join(" · "),filters,
    radarScope:"P0–P100 no grupo de referência do ranking ("+number.format(benchmark.length)+" registros antes dos filtros por coluna).",
    videoFocus:visualReportVideoFocus(profile),caveats:notes});
}

function openSimilarVisualReport() {
  const {reference,axes,candidates,nationality,region,minimum,lens,sameGroup,poolCount}=similarityComparison??{};
  const candidate=candidates?.find(item=>item.key===$("similar-candidate").value);
  if (!reference || !candidate) return;
  const metrics=similarityComparisonMetrics(reference.row,candidate.row,axes);
  const visible=$("similar-radar-mode").value==="all" ? metrics : metrics.slice(0,6);
  const filters=["Candidatos ≥ "+number.format(minimum)+" min","Nacionalidade: "+nationality,
    "Região da competição: "+region,sameGroup || "Qualquer grupo de posição do perfil"];
  const score=candidate.visualSimilarityScore;
  const notes=visible.length>6?["A tabela mostra as primeiras seis métricas do radar."]:[];
  openVisualReport({players:[visualReportPlayer(reference.row,reference.entry,"Referência"),
    visualReportPlayer(candidate.row,candidate.entry,"Semelhança "+decimal.format(score)+"/100")],
    axes:visible.map(({key,label,reference,candidate})=>({key,label,percentiles:[reference,candidate]})),
    keys:visible.slice(0,6).map(x=>x.key),mode:"rate",origin:"Semelhantes",viewLabel:similarityProfiles[lens].label,
    scope:"Recortes selecionados",filters,
    radarScope:"P0–P100 da busca em Semelhantes ("+number.format(poolCount)+" registros elegíveis, além da referência).",
    videoFocus:visualReportVideoFocus(lens),caveats:notes});
}

$("print-visual-report").addEventListener("click",()=>{
  if (!pendingVisualReport) return;
  const frame=$("visual-report-frame");
  frame.contentWindow?.focus();
  frame.contentWindow?.print();
});
$("download-visual-report").addEventListener("click",()=>{
  if (!pendingVisualReport) return;
  const url=URL.createObjectURL(new Blob([visualReportBuild(pendingVisualReport)],{type:"text/html;charset=utf-8"}));
  const a=Object.assign(document.createElement("a"),{href:url,download:"scout90-resumo-visual-"+new Date().toISOString().slice(0,10)+".html"});
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
});
