"use strict";

// Ficha para post: imagem PNG da página do jogador, vertical (feed) ou horizontal.
// Tudo é desenhado em canvas no navegador. Salário, valor de mercado, contrato, nota e anotações nunca entram.

const postCardFormats = {
  vertical:{label:"Vertical",width:1080,height:1350},
  horizontal:{label:"Horizontal",width:1600,height:900}
};
const postCardColors = {bg:"#0b1019",surface:"#111a29",line:"#28384e",track:"#24344a",text:"#eef4fe",muted:"#aab9cd",
  accent:"#70e3c0",avatar:"#193c3d",good:"#70e3c0",mid:"#8aa0bd",weak:"#f0a35e"};
const postCardDisplay = '"Space Grotesk",Inter,system-ui,sans-serif';
const postCardBody = 'Inter,system-ui,sans-serif';

// ---- Dados ----

function postCardStats(row,position,availability) {
  const keeper = position === "Goleiro";
  const count = value=>Number.isFinite(value) ? number.format(value) : null;
  return [
    ["Minutos",count(row.minutesPlayed)],
    ["Jogos",count(row.appearances)],
    keeper ? ["Sem sofrer gol",count(row.cleanSheet)] : ["Gols",count(row.goals)],
    keeper ? ["Defesas",count(row.saves)] : ["Assistências",count(row.assists)],
    ["Disponibilidade",availability == null ? null : availability + "%"]
  ].filter(([,value])=>value !== null).map(([label,value])=>({label,value}));
}

function postCardBars(metrics) {
  // Todas as métricas da página com dado, na mesma ordem. As neutras (volume defensivo) entram sem cor de bom ou ruim.
  return metrics.filter(item=>Number.isFinite(item.position)).map(item=>({
    label:item.label,value:formatted(item.value,item.key,"rate"),pct:item.position,width:item.position,
    tone:!item.direction ? "mid" : item.position >= 67 ? "good" : item.position <= 33 ? "weak" : "mid"
  }));
}

// ---- Estatísticas escolhidas ----

const postCardMaxItems = 9;
const postCardGroups = {
  "Participação":["appearances","starts","startsPct","minutesPerGame","equivalentGames"],
  "Gols e finalização":["goals","nonPen","contributions","nonPenaltyContributions","xg","npxg","goalsOverXg","shots","shotsOn","shotAccuracy","offTarget","blocks","goalPct","ivo","goalAttempts","inBoxShots","outBoxShots",
    "minutesPerGoal","minutesPerContribution","insideGoals","outsideGoals","headerGoals","leftGoals","rightGoals","freeKickGoals","penaltyGoals","penaltyAttempts",
    "penaltyPct","bigMiss","woodwork","offsides"],
  "Criação e passe":["assists","xa","xgXa","key","chances","creation","preAssist","passes","accurate","wrongPasses","passPct","finalThird","ownHalf","oppHalf","longBalls","longPct",
    "cross","crossPct","dribbles","dribblePct","touches","possessionLost","dispossessed","fouled","wonPenalty"],
  "Defesa e duelos":["tackles","tacklesWon","tacklePct","recoveries","attThirdWins","intercept","clearances","outfielderBlocks","ballsCut","duels","duelsPct","ground","groundPct","aerial","aerialPct","aerialIndex","dribbledPast",
    "errorsGoal","errorsShot"],
  "Disciplina":["yellows","reds","totalCards","fouls","penaltyConceded","ownGoals"],
  "Goleiro":["clean","cleanRate","saves","saveRate","goalsPrevented","inside","outside","inBoxSavePct","outBoxSavePct","goalsConceded","concededPerGame","claims","punches","runs",
    "successRuns","runsPct","faced","savedPen","savesPct"]
};
const postCardKeys = new Set(Object.values(postCardGroups).flat());

// Só métricas "por 90" têm as duas leituras. As demais já são um total, uma taxa ou uma média.
const postCardHasUnits = key=>fields[key][1] === "rate";
const postCardUnit = item=>postCardHasUnits(item.key) && item.unit !== "rate" ? "count" : "rate";

function postCardItems(value) {
  const seen = new Set();
  return (Array.isArray(value) ? value : []).filter(item=>postCardKeys.has(item?.key) && !seen.has(item.key) && seen.add(item.key))
    .slice(0,postCardMaxItems).map(item=>({key:item.key,unit:postCardUnit(item)}));
}

// Ponto de partida da seleção: as métricas da posição ou, em bases sem elas, os totais básicos da súmula.
function postCardStarter(row,metrics) {
  const items = postCardItems(metrics.filter(item=>Number.isFinite(item.position)).map(item=>({key:item.key,unit:"rate"})));
  return items.length ? items : postCardItems(["starts","goals","yellows","reds"].map(key=>({key,unit:"count"}))).filter(item=>postCardHasData(row,item.key));
}

function postCardHasData(row,key) {
  return Number.isFinite(measurement(row,key,"count"));
}

// Totais dependem dos minutos jogados, então aparecem sem percentil. Taxas e "por 90" são comparadas com o grupo.
function postCardCustomBars(row,items,cohortRows) {
  return items.filter(item=>postCardHasData(row,item.key)).flatMap(item=>{
    const unit = postCardUnit(item);
    if (unit === "count" || fields[item.key][1] === "count") {
      return [{label:metricLabel(item.key,"count"),value:formatted(measurement(row,item.key,"count"),item.key,"count"),pct:null,width:null,tone:"mid"}];
    }
    const metric = detailMetric(row,item.key,cohortRows);
    if (metric.position !== null) return postCardBars([metric]);
    return metric.value === null ? [] : [{label:metric.label,value:formatted(metric.value,item.key,"rate"),pct:null,width:null,tone:"mid"}];
  });
}

// Bases sem métricas de desempenho, como o histórico CBF, mostram os minutos por temporada no lugar dos percentis.
function postCardSeasons(items,licensedOnly) {
  const list = items.filter(item=>Number.isFinite(item.minutes) && (item.licensed || !licensedOnly)).slice(0,8);
  const max = Math.max(1,...list.map(item=>item.minutes));
  return list.map(item=>({
    label:[item.season,item.competition,item.club].filter(Boolean).join(" · "),value:number.format(item.minutes) + " min",
    width:100 * item.minutes / max,tone:item.current ? "good" : "mid"
  }));
}

function postCardModel(row,metrics = detailMetrics,history = [],items = null) {
  const data = athlete(row);
  const entry = triageEntryFor(row);
  const position = rankingPositionOf(row);
  const age = seasonAge(row);
  const cohort = detailCohort(row,position);
  const source = triageLicensed(entry) ? sourceInfo(entry) : null;
  const minutes = row.minutesPlayed ?? 0;
  const bars = items ? postCardCustomBars(row,items,cohort.rows) : postCardBars(metrics);
  const ranked = bars.some(item=>item.pct !== null);
  const byPosition = !/^jogadores/.test(cohort.label);
  return {
    name:triageName(row.player.name),club:row.team.name,
    competition:[entry.competition,entry.season].filter(Boolean).join(" · "),
    nationality:data.nationality ?? null,
    facts:[position,age != null ? age + " anos" : "",data.heightCm ? decimal.format(data.heightCm / 100) + " m" : "",
      {right:"Destro",left:"Canhoto",both:"Ambidestro"}[data.preferredFoot] ?? ""].filter(Boolean),
    stats:postCardStats(row,position,playerAvailability(row)),
    title:items ? "Estatísticas" : !bars.length ? "Minutos por temporada" : byPosition ? "Desempenho na posição" : "Desempenho na competição",
    bars:items || bars.length ? bars : postCardSeasons(history,Boolean(source)),
    // Só fotos do Commons, com autoria e licença, entram sozinhas. As demais dependem de o usuário enviar a imagem.
    photo:data.photoCredit && data.photoCredit.url === data.photoUrl ? data.photoCredit : null,
    note:!ranked ? (items ? "Números do jogador nesta edição." : "Temporadas com este registro no Scout90.") :
      "Percentil entre " + number.format(cohort.rows.length) + " " + cohort.label +
      " com 450+ minutos. P80: à frente de 80% do grupo." + (minutes < 900 ? " Amostra curta: menos de 900 minutos." : ""),
    source:source ? "Dados: " + [entry.source.attribution || source.name,source.license].filter(Boolean).join(" · ") : "",
    licensed:Boolean(source),nonCommercial:Boolean(source?.nonCommercial)
  };
}

function postCardFileName(model,format) {
  return ["scout90",routeSlug(model.name) || "jogador",format].join("-") + ".png";
}

// ---- Texto ----

function postCardClip(ctx,text,width) {
  if (ctx.measureText(text).width <= width) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(cut + "…").width > width) cut = cut.slice(0,-1);
  return cut.trimEnd() + "…";
}

// Fonte do texto corrido no maior corpo, entre `size` e `minimum`, em que a linha cabe inteira.
function postCardFit(ctx,text,width,size,minimum) {
  const font = value=>"500 " + value + "px " + postCardBody;
  ctx.font = font(size);
  while (size > minimum && ctx.measureText(text).width > width) ctx.font = font(--size);
  return font(size);
}

// Quebra em até `limit` linhas; o que sobra é cortado com reticências na última.
function postCardWrap(ctx,text,width,limit,separator = " ") {
  const lines = [];
  let line = "";
  for (const word of Array.isArray(text) ? text : String(text).split(/\s+/).filter(Boolean)) {
    const next = line ? line + separator + word : word;
    if (!line || ctx.measureText(next).width <= width) line = next;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  if (lines.length > limit) lines.splice(limit - 1,lines.length,lines.slice(limit - 1).join(separator));
  return lines.map(item=>postCardClip(ctx,item,width));
}

// Maior corpo em que o nome cabe em duas linhas sem cortar.
function postCardName(ctx,name,width,sizes) {
  for (const size of sizes) {
    ctx.font = "700 " + size + "px " + postCardDisplay;
    const lines = postCardWrap(ctx,name,width,2);
    if (lines.every(line=>!line.endsWith("…"))) return {size,lines};
  }
  const size = sizes.at(-1);
  return {size,lines:postCardWrap(ctx,name,width,2)};
}

// ---- Desenho ----

function postCardText(ctx,text,x,y,{font,color = postCardColors.text,align = "left",width} = {}) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(width ? postCardClip(ctx,text,width) : text,x,y);
}

function postCardBox(ctx,x,y,width,height,radius,fill,stroke) {
  ctx.beginPath();
  ctx.roundRect(x,y,width,height,radius);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function postCardPortrait(ctx,model,photo,x,y,size) {
  ctx.save();
  postCardBox(ctx,x,y,size,size,28,postCardColors.avatar);
  ctx.clip();
  if (photo) {
    // Preenche o quadro. Em foto alta, corta mais embaixo para preservar o rosto.
    const width = photo.naturalWidth || photo.width, height = photo.naturalHeight || photo.height;
    const side = Math.min(width,height);
    ctx.drawImage(photo,(width - side) / 2,(height - side) * .15,side,side,x,y,size,size);
  } else {
    ctx.textBaseline = "middle";
    postCardText(ctx,initials(model.name),x + size / 2,y + size / 2 + size * .02,
      {font:"700 " + Math.round(size * .36) + "px " + postCardDisplay,color:postCardColors.accent,align:"center"});
  }
  ctx.restore();
}

function postCardHeader(ctx,model,x,y,width) {
  const font = "700 34px " + postCardDisplay;
  postCardText(ctx,"Scout",x,y,{font});
  const brand = ctx.measureText("Scout").width;
  postCardText(ctx,"90",x + brand,y,{font,color:postCardColors.accent});
  const used = brand + ctx.measureText("90").width + 40;
  postCardText(ctx,model.competition,x + width,y,{font:"600 26px " + postCardBody,color:postCardColors.muted,align:"right",width:width - used});
}

// Nome, clube e dados pessoais, com o bloco centralizado na altura disponível.
function postCardIdentity(ctx,model,flagImage,x,y,width,height,sizes) {
  const {size,lines} = postCardName(ctx,model.name,width,sizes);
  const lead = Math.round(size * 1.04);
  ctx.font = "500 28px " + postCardBody;
  const facts = postCardWrap(ctx,model.facts,width,2," · ");
  const total = lines.length * lead + 52 + facts.length * 40;
  let cursor = y + Math.max(0,(height - total) / 2) + size * .8;
  for (const line of lines) {
    postCardText(ctx,line,x,cursor,{font:"700 " + size + "px " + postCardDisplay});
    cursor += lead;
  }
  cursor += 52 - size * .8 - 8;
  let left = x;
  if (flagImage) {
    const flagWidth = 40, flagHeight = Math.round(flagWidth * flagImage.height / flagImage.width);
    ctx.drawImage(flagImage,x,cursor - 11 - flagHeight / 2,flagWidth,flagHeight);
    left += flagWidth + 14;
  }
  postCardText(ctx,model.club,left,cursor,{font:"600 32px " + postCardBody,color:postCardColors.accent,width:width - (left - x)});
  for (const line of facts) {
    cursor += 44;
    postCardText(ctx,line,x,cursor,{font:"500 28px " + postCardBody,color:postCardColors.muted});
  }
}

function postCardStatsGrid(ctx,stats,x,y,width,height) {
  const each = width / stats.length;
  postCardBox(ctx,x,y,width,height,20,postCardColors.surface,postCardColors.line);
  stats.forEach((item,index)=>{
    const middle = x + each * (index + .5);
    postCardText(ctx,item.value,middle,y + height * .54,{font:"700 46px " + postCardDisplay,align:"center",width:each - 12});
    postCardText(ctx,item.label,middle,y + height * .82,{font:"500 20px " + postCardBody,color:postCardColors.muted,align:"center",width:each - 12});
  });
}

function postCardBarList(ctx,{bars,title},x,y,width,height) {
  postCardText(ctx,title,x,y + 28,{font:"600 32px " + postCardDisplay});
  if (!bars.length) {
    postCardText(ctx,"Sem dados comparáveis nesta edição.",x,y + 90,{font:"500 26px " + postCardBody,color:postCardColors.muted,width});
    return;
  }
  const ranked = bars.some(item=>item.pct != null);
  if (ranked) postCardText(ctx,"Percentil",x + width,y + 28,{font:"500 22px " + postCardBody,color:postCardColors.muted,align:"right"});
  const top = y + 52;
  const step = Math.min(96,(height - 52) / bars.length);
  bars.forEach((item,index)=>{
    const line = top + step * index + step * .5;
    const percentileWidth = ranked ? 84 : 0, valueWidth = 130;
    if (item.pct != null) postCardText(ctx,"P" + item.pct,x + width,line,{font:"700 28px " + postCardDisplay,color:postCardColors[item.tone],align:"right"});
    postCardText(ctx,item.value,x + width - percentileWidth,line,{font:"600 26px " + postCardBody,align:"right"});
    const labelWidth = width - percentileWidth - valueWidth - 12;
    postCardText(ctx,item.label,x,line,{font:postCardFit(ctx,item.label,labelWidth,26,20),width:labelWidth});
    const barY = line + 13;
    if (item.width === null) {
      postCardBox(ctx,x,barY + 3,width,2,1,postCardColors.line);
      return;
    }
    postCardBox(ctx,x,barY,width,8,4,postCardColors.track);
    if (item.width > 0) postCardBox(ctx,x,barY,Math.max(8,width * item.width / 100),8,4,postCardColors[item.tone]);
  });
}

function postCardFooter(ctx,model,credit,x,bottom,width) {
  const site = "leutzed.github.io/scout90";
  postCardText(ctx,site,x + width,bottom,{font:"600 22px " + postCardBody,color:postCardColors.accent,align:"right"});
  const sources = [model.source,credit].filter(Boolean).join("  ·  ");
  const free = width - ctx.measureText(site).width - 32;
  if (sources) postCardText(ctx,sources,x,bottom,{font:postCardFit(ctx,sources,free,18,14),color:postCardColors.muted,width:free});
  ctx.font = "500 20px " + postCardBody;
  const lines = postCardWrap(ctx,model.note,width,2);
  lines.forEach((line,index)=>postCardText(ctx,line,x,bottom - 42 - (lines.length - 1 - index) * 28,
    {font:"500 20px " + postCardBody,color:postCardColors.muted}));
}

function drawPostCard(canvas,model,format,{photo = null,flagImage = null,credit = ""} = {}) {
  const {width,height} = postCardFormats[format];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = postCardColors.bg;
  ctx.fillRect(0,0,width,height);
  ctx.textBaseline = "alphabetic";
  const pad = 64, inner = width - pad * 2;
  postCardHeader(ctx,model,pad,92,inner);
  if (format === "vertical") {
    postCardPortrait(ctx,model,photo,pad,140,290);
    postCardIdentity(ctx,model,flagImage,pad + 326,140,inner - 326,290,[84,72,62,52,44]);
    postCardStatsGrid(ctx,model.stats,pad,466,inner,132);
    postCardBarList(ctx,model,pad,640,inner,560);
  } else {
    const left = 660, right = pad + left + 72;
    postCardPortrait(ctx,model,photo,pad,150,270);
    postCardIdentity(ctx,model,flagImage,pad + 302,150,left - 302,270,[68,60,52,44,38,32,28]);
    postCardStatsGrid(ctx,model.stats.slice(0,3),pad,460,left,132);
    if (model.stats.length > 3) postCardStatsGrid(ctx,model.stats.slice(3),pad,612,left,132);
    postCardBarList(ctx,model,right,150,width - pad - right,600);
  }
  postCardFooter(ctx,model,credit,pad,height - 48,inner);
}

// ---- Interface ----

const postCardStoreKey = "scout90.post-card.v1";
const postCardState = {row:null,mode:"position",items:[],model:null,format:"vertical",photo:null,credit:"",own:false,request:0};

function postCardImage(src,cors = false) {
  return new Promise((resolve,reject)=>{
    const image = new Image();
    if (cors) { image.crossOrigin = "anonymous"; image.referrerPolicy = "no-referrer"; }
    image.onload = ()=>resolve(image);
    image.onerror = ()=>reject(Error("Imagem indisponível"));
    image.src = src;
  });
}

// Goleiros e jogadores de linha guardam seleções separadas, reaproveitadas de um jogador para o outro.
const postCardRole = row=>rankingPositionOf(row) === "Goleiro" ? "keeper" : "field";

function savePostCardChoice() {
  const saved = readLocal(postCardStoreKey,{}) ?? {};
  persist(postCardStoreKey,{...saved,mode:postCardState.mode,[postCardRole(postCardState.row)]:postCardState.items});
}

function rebuildPostCard() {
  const {row,mode,items} = postCardState;
  postCardState.model = postCardModel(row,detailMetrics,playerHistoryItems(row),mode === "custom" ? items : null);
}

function renderPostCardOptions(focus = null) {
  const {row,mode,items} = postCardState;
  const custom = mode === "custom";
  for (const button of $("post-card-mode").querySelectorAll("button")) button.setAttribute("aria-pressed",String(button.dataset.mode === mode));
  $("post-card-custom").hidden = !custom;
  $("post-card-body").classList.toggle("custom",custom);
  if (!custom) return;
  $("post-card-items").innerHTML = items.map(({key,unit},index)=>{
    const name = h(metricLabel(key,"count"));
    const units = !postCardHasUnits(key) ? "" : '<button type="button" class="btn" data-action="unit" aria-label="' + name + ": mostrar " +
      (unit === "count" ? "por 90" : "total") + '">' + (unit === "count" ? "Total" : "Por 90") + '</button>';
    return '<li data-key="' + key + '"><span>' + name + (postCardHasData(row,key) ? "" : '<small class="warn">Sem dado para este jogador</small>') + '</span>' + units +
      '<button type="button" class="btn" data-action="up" aria-label="Subir ' + name + '"' + (index ? "" : " disabled") + '>↑</button>' +
      '<button type="button" class="btn" data-action="remove" aria-label="Tirar ' + name + '">×</button></li>';
  }).join("");
  const chosen = new Set(items.map(item=>item.key));
  $("post-card-add").innerHTML = '<option value="">Escolha uma estatística</option>' + Object.entries(postCardGroups).map(([group,keys])=>{
    const options = keys.filter(key=>!chosen.has(key) && postCardHasData(row,key));
    return options.length ? '<optgroup label="' + h(group) + '">' + options.map(key=>'<option value="' + key + '">' + h(metricLabel(key,"count")) + '</option>').join("") + '</optgroup>' : "";
  }).join("");
  const full = items.length >= postCardMaxItems;
  $("post-card-add").disabled = full;
  $("post-card-limit").textContent = items.length + " de " + postCardMaxItems + (full ? ". Tire uma para trocar." : "");
  if (focus) ($("post-card-items").querySelector(focus) ?? $("post-card-add")).focus();
}

function changePostCardItems(items,focus) {
  postCardState.items = items;
  savePostCardChoice();
  rebuildPostCard();
  renderPostCardOptions(focus);
  return renderPostCard();
}

async function renderPostCard() {
  const {model,format,photo,credit} = postCardState;
  if (!model) return;
  const request = ++postCardState.request;
  const encoded = model.nationality && Object.hasOwn(flagAssets,model.nationality) ? flagAssets[model.nationality] : null;
  const [flagImage] = await Promise.all([
    encoded ? postCardImage("data:image/png;base64," + encoded).catch(()=>null) : null,
    // Sem isto o canvas desenharia com a fonte do sistema na primeira abertura.
    ...["500 20px Inter","600 20px Inter",'600 20px "Space Grotesk"','700 20px "Space Grotesk"'].map(font=>document.fonts.load(font).catch(()=>null))
  ]);
  if (request !== postCardState.request) return;
  const canvas = $("post-card-canvas");
  drawPostCard(canvas,model,format,{photo,flagImage,credit});
  canvas.setAttribute("aria-label","Ficha de " + model.name + " em formato " + postCardFormats[format].label.toLowerCase());
  canvas.dataset.format = format;
  for (const button of $("post-card-format").querySelectorAll("button")) {
    button.setAttribute("aria-pressed",String(button.dataset.format === format));
  }
  $("post-card-photo-clear").hidden = !photo;
  $("post-card-download").disabled = $("post-card-copy").disabled = false;
}

async function openPostCard(row) {
  const saved = readLocal(postCardStoreKey,{}) ?? {};
  const items = postCardItems(saved[postCardRole(row)]);
  // Se nada da seleção salva existe nesta base, a janela abre com um ponto de partida que tem dado.
  Object.assign(postCardState,{row,mode:saved.mode === "custom" ? "custom" : "position",items:items.some(item=>postCardHasData(row,item.key)) ? items : postCardStarter(row,detailMetrics),
    photo:null,credit:"",own:false});
  rebuildPostCard();
  const model = postCardState.model;
  renderPostCardOptions();
  $("post-card-file").value = "";
  $("post-card-download").disabled = $("post-card-copy").disabled = true;
  $("post-card-warning").hidden = model.licensed && !model.nonCommercial;
  $("post-card-warning").textContent = !model.licensed ?
    "Edição sem fonte licenciada declarada. Não use esta imagem em material para clubes." :
    "A licença desta edição permite só uso não comercial, com crédito à fonte.";
  $("post-card-dialog").showModal();
  await renderPostCard();
  if (!detailMetrics.some(item=>Number.isFinite(item.position))) {
    // As outras temporadas podem ainda estar carregando quando a janela abre.
    try { await refreshGlobalIndexes(); } catch { /* fica com as temporadas já carregadas */ }
    if (postCardState.row !== row) return;
    rebuildPostCard();
    await renderPostCard();
  }
  if (!model.photo) return;
  try {
    const photo = await postCardImage(model.photo.url,true);
    if (postCardState.row !== row || postCardState.own) return;
    Object.assign(postCardState,{photo,credit:"Foto: " + [model.photo.author,model.photo.license,"Wikimedia Commons"].filter(Boolean).join(", ")});
    await renderPostCard();
  } catch { /* fica com as iniciais */ }
}

function postCardBlob() {
  return new Promise((resolve,reject)=>$("post-card-canvas").toBlob(blob=>blob ? resolve(blob) : reject(Error("PNG vazio")),"image/png"));
}

if (typeof document !== "undefined" && document.getElementById("post-card-dialog")) {
  $("detail-post-card").addEventListener("click",()=>{ if (activePlayer) openPostCard(activePlayer); });
  $("post-card-format").addEventListener("click",event=>{
    const button = event.target.closest("button[data-format]");
    if (!button) return;
    postCardState.format = button.dataset.format;
    renderPostCard();
  });
  $("post-card-mode").addEventListener("click",event=>{
    const button = event.target.closest("button[data-mode]");
    if (!button) return;
    postCardState.mode = button.dataset.mode;
    changePostCardItems(postCardState.items);
  });
  $("post-card-add").addEventListener("change",event=>{
    const key = event.target.value;
    if (key) changePostCardItems(postCardItems([...postCardState.items,{key,unit:"count"}]),"#post-card-add");
  });
  $("post-card-items").addEventListener("click",event=>{
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const key = button.closest("li").dataset.key, action = button.dataset.action;
    const items = postCardState.items.map(item=>({...item}));
    const index = items.findIndex(item=>item.key === key);
    if (action === "unit") items[index].unit = items[index].unit === "count" ? "rate" : "count";
    if (action === "up") items.splice(index - 1,0,...items.splice(index,1));
    if (action === "remove") items.splice(index,1);
    const target = action === "remove" ? items[Math.min(index,items.length - 1)]?.key : key;
    changePostCardItems(items,'li[data-key="' + target + '"] [data-action="' + (action === "up" && index === 1 ? "remove" : action) + '"]');
  });
  $("post-card-reset").addEventListener("click",()=>changePostCardItems(postCardStarter(postCardState.row,detailMetrics)));
  $("post-card-file").addEventListener("change",async event=>{
    const file = event.target.files[0];
    if (!file) return;
    const row = postCardState.row;
    const url = URL.createObjectURL(file);
    try {
      const photo = await postCardImage(url);
      if (postCardState.row !== row) return;
      Object.assign(postCardState,{photo,credit:"",own:true});
      await renderPostCard();
    } catch {
      notice("Não foi possível abrir essa imagem. Use JPG, PNG ou WebP.");
    } finally {
      URL.revokeObjectURL(url);
    }
  });
  $("post-card-photo-clear").addEventListener("click",()=>{
    Object.assign(postCardState,{photo:null,credit:"",own:true});
    $("post-card-file").value = "";
    renderPostCard();
    $("post-card-file").focus();
  });
  $("post-card-download").addEventListener("click",async ()=>{
    const {model,format} = postCardState;
    try {
      const url = URL.createObjectURL(await postCardBlob());
      const link = Object.assign(document.createElement("a"),{href:url,download:postCardFileName(model,format)});
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    } catch { notice("Não foi possível gerar a imagem neste navegador."); }
  });
  $("post-card-copy").hidden = typeof ClipboardItem === "undefined" || !navigator.clipboard?.write;
  $("post-card-copy").addEventListener("click",async ()=>{
    try {
      // O Safari exige a promessa dentro do ClipboardItem para manter o gesto do usuário.
      await navigator.clipboard.write([new ClipboardItem({"image/png":postCardBlob()})]);
      $("post-card-status").textContent = "Imagem copiada.";
    } catch { $("post-card-status").textContent = "O navegador não deixou copiar. Use Baixar PNG."; }
  });
  $("post-card-dialog").addEventListener("close",()=>{ $("post-card-status").textContent = ""; });
}
