"use strict";

const cutMapAxisPreferences = {
  forward:["aerialPct","minutesPerContribution"],centerback:["aerialPct","intercept"],
  fullback:["cross","tackles"],holding:["intercept","passPct"],boxToBox:["key","tackles"],
  playmaker:["key","chances"],goalkeeper:["savesPct","saves"],overview:["aerialPct","goals"]
};
const cutMapAxesByProfile = new Map();
const cutMapNumber = new Intl.NumberFormat("pt-BR",{maximumFractionDigits:2});

function cutMapBounds(key,read) {
  const range = {};
  for (const bound of ["min","max"]) {
    const raw = read(key,bound);
    if (raw === "" || raw == null || !Number.isFinite(Number(raw))) continue;
    range[bound] = {value:Number(raw),strict:read(key,bound+"-op") === "strict"};
  }
  return range;
}

function cutMapDomain(values,bounds) {
  let low = Math.min(...values), high = Math.max(...values);
  for (const bound of Object.values(bounds)) {
    low = Math.min(low,bound.value);
    high = Math.max(high,bound.value);
  }
  const padding = low === high ? Math.max(Math.abs(low)*0.05,0.05) : (high-low)*0.05;
  return [low >= 0 ? Math.max(0,low-padding) : low-padding,high+padding];
}

function cutMapModel(cohort,results,xKey,yKey,measure,read) {
  const inRanking = new Set(results);
  const points = [];
  let missing = 0;
  for (const row of cohort) {
    const x = measure(row,xKey), y = measure(row,yKey);
    if (!Number.isFinite(x) || !Number.isFinite(y)) { missing++; continue; }
    points.push({row,x,y,pass:inRanking.has(row)});
  }
  return {points,missing,xBounds:cutMapBounds(xKey,read),yBounds:cutMapBounds(yKey,read)};
}

function cutMapChoice(choices,previous,preferred,except) {
  return [previous,preferred,...choices].find(key=>key !== except && choices.includes(key));
}

function renderCutMap() {
  const host = $("ranking-cut-map");
  if (!host) return;
  if (!host.querySelector(".cut-map-controls")) {
    host.innerHTML = '<div class="cut-map-controls"><label>Métrica do eixo X<select id="cut-map-x"></select></label>' +
      '<label>Métrica do eixo Y<select id="cut-map-y"></select></label></div>' +
      '<p id="cut-map-status" class="hint" role="status"></p><div id="cut-map-content"></div>';
  }
  const columns = rankingColumns().filter(key=>!["money","valuation","date","text"].includes(fields[key]?.[1]));
  const current = cutMapAxesByProfile.get(profile) || [];
  const defaults = cutMapAxisPreferences[profile] || [];
  const xKey = cutMapChoice(columns,current[0],defaults[0]);
  const yKey = cutMapChoice(columns,current[1],defaults[1],xKey);
  for (const [id,value] of [["cut-map-x",xKey],["cut-map-y",yKey]]) {
    const select = $(id);
    const options = columns.map(key=>'<option value="'+h(key)+'">'+h(metricLabel(key))+'</option>').join("");
    if (select.dataset.options !== options) {
      select.innerHTML = options;
      select.dataset.options = options;
    }
    select.value = value || "";
    select.disabled = !yKey;
  }
  host.dataset.axes = [xKey,yKey].join(",");
  const status = $("cut-map-status"), content = $("cut-map-content");
  if (!yKey) {
    status.textContent = "Mostre duas colunas numéricas no ranking para montar o mapa.";
    content.innerHTML = "";
    return;
  }
  const query = normalized($("search").value.trim());
  const cohort = query ? benchmark.filter(row=>normalized(row.player.name).includes(query) || String(row.player.id).includes(query)) : benchmark;
  const {points,missing,xBounds,yBounds} = cutMapModel(cohort,lastResults,xKey,yKey,measurement,rankingFilterValue);
  const plottedPass = points.filter(point=>point.pass).length;
  status.textContent = number.format(points.length) + " registros no mapa; " + number.format(plottedPass) +
    " passam no ranking." + (missing ? " " + number.format(missing) + " sem dados para pelo menos um dos eixos." : "");
  if (!points.length) {
    content.innerHTML = '<p class="hint">Não há candidatos com dados para as duas métricas.</p>';
    return;
  }
  const width=760, height=360, left=70, right=724, top=25, bottom=310;
  const xDomain = cutMapDomain(points.map(p=>p.x),xBounds);
  const yDomain = cutMapDomain(points.map(p=>p.y),yBounds);
  const x = value=>left + (value-xDomain[0])*(right-left)/(xDomain[1]-xDomain[0]);
  const y = value=>bottom - (value-yDomain[0])*(bottom-top)/(yDomain[1]-yDomain[0]);
  const zoneX1 = x(xBounds.min?.value ?? xDomain[0]), zoneX2 = x(xBounds.max?.value ?? xDomain[1]);
  const zoneY1 = y(yBounds.max?.value ?? yDomain[1]), zoneY2 = y(yBounds.min?.value ?? yDomain[0]);
  const anyLimits = !!(Object.keys(xBounds).length || Object.keys(yBounds).length);
  const validZone = zoneX2 > zoneX1 && zoneY2 > zoneY1;
  const line = (x1,y1,x2,y2,style='stroke="var(--line)"')=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+style+'/>';
  const label = (tx,ty,s,anchor="middle")=>'<text x="'+tx+'" y="'+ty+'" text-anchor="'+anchor+'" fill="var(--muted)" font-size="14">'+h(s)+'</text>';
  let decorations = "";
  for(let i=0;i<=5;i++){
    const xv = xDomain[0] + (xDomain[1]-xDomain[0])*i/5, yv = yDomain[0] + (yDomain[1]-yDomain[0])*i/5;
    decorations += line(x(xv),top,x(xv),bottom)+line(left,y(yv),right,y(yv))+
      label(x(xv),bottom+21,cutMapNumber.format(xv))+label(left-8,y(yv)+5,cutMapNumber.format(yv),"end");
  }
  for(const b of Object.values(xBounds)) decorations += line(x(b.value),top,x(b.value),bottom,'stroke="var(--accent)" stroke-width="1.5"'+(b.strict?' stroke-dasharray="6 4"':''));
  for(const b of Object.values(yBounds)) decorations += line(left,y(b.value),right,y(b.value),'stroke="var(--accent)" stroke-width="1.5"'+(b.strict?' stroke-dasharray="6 4"':''));
  const pointsMarkup = [...points].sort((a,b)=>Number(a.pass)-Number(b.pass)).map(({row,x:xv,y:yv,pass})=>{
    const title = row.player.name + " · " + row.team.name + " · " + formatted(xv,xKey) + " / " + formatted(yv,yKey) +
      (pass ? " · Passa nos filtros" : " · Fora do recorte");
    return '<circle data-cut-map-point="'+h(playerKey(row))+'" cx="'+x(xv)+'" cy="'+y(yv)+'" r="'+(pass?6:4.5)+
      '" fill="'+(pass?'var(--accent)':'#91a5bc')+'" stroke="var(--bg)" opacity="'+(pass?'1':'0.72')+'"><title>'+h(title)+'</title></circle>';
  }).join("");
  function limitLabels(key,bounds) {
    return Object.entries(bounds).map(([bound,{value,strict}])=>metricLabel(key)+" "+
      (bound === "min" ? (strict?">":"≥") : (strict?"<":"≤"))+" "+cutMapNumber.format(value)+(fields[key][1] === "percent" ? "%" : ""));
  }
  const limitLabelsShown = [...limitLabels(xKey,xBounds),...limitLabels(yKey,yBounds)];
  const remaining = rankingColumnSteps(rankingColumns().filter(key=>key !== xKey && key !== yKey)).map(stage=>stage.label);
  content.innerHTML = '<div class="cut-map-scroll"><svg class="cut-map-plot" viewBox="0 0 '+width+' '+height+
    '" role="img" aria-label="'+h("Dispersão: "+metricLabel(xKey)+" × "+metricLabel(yKey))+'">'+
    (anyLimits && validZone ? '<rect x="'+zoneX1+'" y="'+zoneY1+'" width="'+(zoneX2-zoneX1)+'" height="'+(zoneY2-zoneY1)+'" fill="var(--accent)" opacity="0.12"/>' : '')+
    decorations+pointsMarkup+label((left+right)/2,height-4,metricLabel(xKey))+'</svg></div>'+
    '<p class="hint cut-map-legend"><span><b style="color:var(--accent)">●</b> Passa em todos os filtros</span> <span><b style="color:#91a5bc">●</b> Não passa</span></p>'+
    '<p class="hint">Eixo Y: '+h(metricLabel(yKey))+'. '+
    (anyLimits ? h((validZone ? "Zona-alvo: " : "Os limites não formam uma zona: ")+limitLabelsShown.join(" · ")+".") : "Adicione limites por coluna para destacar a zona-alvo.")+
    (remaining.length ? " Outros critérios do ranking: "+h(remaining.join(" · "))+"." : "")+
    ' Clique num ponto ou escolha abaixo.</p>'+
    '<div class="cut-map-controls"><label>Jogador no mapa<select id="cut-map-player"><option value="">Selecione um registro</option>'+
    [...points].sort((a,b)=>Number(b.pass)-Number(a.pass) || a.row.player.name.localeCompare(b.row.player.name,"pt-BR")).map(({row,pass})=>
      '<option value="'+h(playerKey(row))+'">'+h(row.player.name+" · "+row.team.name+(pass?" · Passa":" · Não passa"))+'</option>').join("")+
    '</select></label><button type="button" class="btn" id="cut-map-open" disabled>Abrir ficha</button></div>';
}

document.addEventListener("change",event=>{
  const target = event.target;
  if (target.id === "cut-map-x" || target.id === "cut-map-y") {
    let x = $("cut-map-x").value, y = $("cut-map-y").value;
    if (x === y) {
      const [previousX,previousY] = $("ranking-cut-map").dataset.axes.split(",");
      if (target.id === "cut-map-x") y = previousX;
      else x = previousY;
    }
    cutMapAxesByProfile.set(profile,[x,y]);
    renderCutMap();
  } else if (target.id === "cut-map-player") {
    $("cut-map-open").disabled = !target.value;
  }
});
document.addEventListener("click",event=>{
  const mark = event.target.closest("[data-cut-map-point]");
  const key = mark ? mark.dataset.cutMapPoint : event.target.closest("#cut-map-open") ? $("cut-map-player").value : null;
  if (key && rows.has(key)) fillDetail(rows.get(key));
});
