"use strict";

// Relatório de triagem em duas páginas: a resposta (pergunta, critérios, funil e shortlist)
// e o comparativo (percentis por posição, minutos por temporada e o que validar em vídeo).
// Os percentis por posição são calculados aqui, dentro do módulo do relatório. Quando o
// ranking também passar a comparar por posição, este cálculo pode ser unificado com ele.

const triageMaxPlayers = 6;
const triageMaxMetrics = 10;
const triageCohortMinutes = 450;
const triageShortSample = 900;
// Nota proprietária e campos financeiros nunca entram no relatório compartilhável.
const triageExcluded = new Set(["min","rating"]);
const triageNumericTypes = new Set(["count","rate","percent","decimal"]);
const triageGroups = {
  G:{label:"goleiros",video:"goalkeeper"},
  D:{label:"defensores",video:"centerback"},
  M:{label:"meio-campistas",video:"boxToBox"},
  F:{label:"atacantes",video:"forward"}
};
const triagePositionLabels = {
  Goleiro:["goleiros","goalkeeper"],Zagueiro:["zagueiros","centerback"],Lateral:["laterais","fullback"],
  Volante:["volantes","holding"],"Box-to-Box":["meias box-to-box","boxToBox"],Armador:["armadores","playmaker"],
  Ponta:["pontas","wings"],Avançado:["avançados","forward"]
};
const triageWideRoles = new Set(["LW","RW","LM","RM"]);
// Quem assina o material que vai a clubes. Aparece no cabeçalho das duas páginas.
const triageAuthor = "Daniel Leutze · leutzed.github.io/scout90";
const triagePenaltyShare = 0.2;
const triageBenchGames = 6;
const triageFullbackRoles = new Set(["DL","DR","LB","RB","LWB","RWB"]);

// O relatório vai para clubes, então só usa edições com fonte e licença declaradas no catálogo.
// As demais continuam no site, mas ficam fora do pitch (decisão de 28/12/2026).
function triageLicensed(entry) {
  return typeof entry?.source?.license === "string" && entry.source.license.trim() !== "";
}

// Nomes de súmula às vezes vêm em caixa alta (CLEBER): no relatório saem com iniciais maiúsculas.
function triageName(name) {
  // O registro entre parênteses separa homônimos no site; no relatório o clube já identifica o jogador.
  const text = String(name ?? "").replace(/\s+/g," ").replace(/\s*\(CBF \d+\)$/,"").trim();
  if (text.length < 3 || text !== text.toUpperCase() || text === text.toLowerCase()) return text;
  return text.toLowerCase().replace(/(^|[\s(-])(\p{L})/gu,(m,sep,ch)=>sep+ch.toUpperCase()).replace(/\(Cbf /,"(CBF ");
}

function triageText(value,limit=140) {
  const text = String(value ?? "").replace(/\s+/g," ").trim();
  return text.length <= limit ? text : text.slice(0,limit-1) + "…";
}

// Posição do percentil no grupo, de 0 a 1, com empates no ponto médio.
function triageRank(sorted,value) {
  if (!Number.isFinite(value) || sorted.length < 2) return null;
  let below = 0, through = 0;
  for (const item of sorted) {
    if (item < value) below++;
    if (item <= value) through++;
  }
  return Math.max(0,Math.min(1,(below + through - 1) / (2 * (sorted.length - 1))));
}

function triagePositionGroup(bio = {},row) {
  const letter = String(bio.position ?? "").toUpperCase().slice(0,1);
  if (Object.hasOwn(triageGroups,letter)) return letter;
  const roles = (bio.positionsDetailed ?? []).map(role=>String(role).toUpperCase());
  if (roles.includes("GK")) return "G";
  if (roles.some(role=>["CB","DC",...triageFullbackRoles].includes(role))) return "D";
  if (roles.some(role=>["DM","CDM","CM","MC","AM","CAM","AMC","LM","RM"].includes(role))) return "M";
  if (roles.some(role=>["ST","CF","LW","RW","F"].includes(role))) return "F";
  return !bio.position && row?.saves > 0 ? "G" : null;
}

function triageVideoRole(bio = {},group,position) {
  if (position && Object.hasOwn(triagePositionLabels,position)) return triagePositionLabels[position][1];
  const roles = new Set((bio.positionsDetailed ?? []).map(role=>String(role).toUpperCase()));
  if (group === "D" && [...roles].some(role=>triageFullbackRoles.has(role)) && !roles.has("CB") && !roles.has("DC")) return "fullback";
  if (group === "M" && (roles.has("DM") || roles.has("CDM"))) return "holding";
  if (group === "M" && (roles.has("AM") || roles.has("CAM") || roles.has("AMC"))) return "playmaker";
  if ((group === "M" || group === "F") && [...roles].some(role=>triageWideRoles.has(role)) &&
      !roles.has("ST") && !roles.has("CF")) return "wings";
  return triageGroups[group]?.video ?? "";
}

function triageSeasonDate(season) {
  const match = /^(\d{4})(?:\s*[-/]\s*(\d{2}|\d{4}))?$/.exec(String(season ?? "").trim());
  if (!match) return null;
  const year = Number(match[1]);
  if (!match[2]) return year + "-12-31";
  return [String(year+1),String(year+1).slice(-2)].includes(match[2]) ? (year+1) + "-06-30" : null;
}

// Idade na temporada: 31/12 em temporada de ano único, 30/06 do último ano em temporada dividida.
function triageAge(birthDate,season) {
  const date = triageSeasonDate(season);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(birthDate ?? "")) || !date || birthDate > date) return null;
  return Number(date.slice(0,4)) - Number(birthDate.slice(0,4)) - (birthDate.slice(5) > date.slice(5) ? 1 : 0);
}

function triageMetricKeys(priority,columns,cohort,mode) {
  const usable = key=>Object.hasOwn(fields,key) && triageNumericTypes.has(fields[key][1]) &&
    !triageExcluded.has(key) && !financeColumns.includes(key);
  const keys = [...new Set([...priority,...columns])].filter(usable);
  const covered = keys.filter(key=>cohort.some(row=>Number.isFinite(measurement(row,key,mode))));
  // Métricas com direção de desempenho primeiro; as de volume completam o perfil.
  const ordered = [...covered.filter(key=>priority.includes(key)),
    ...covered.filter(key=>!priority.includes(key) && metricDirection(key) !== 0),
    ...covered.filter(key=>!priority.includes(key) && metricDirection(key) === 0)];
  return {keys:[...new Set(ordered)].slice(0,triageMaxMetrics),uncovered:keys.filter(key=>!covered.includes(key))};
}

// Percentil favorável: para métricas em que menor é melhor, P90 significa estar entre os 10% melhores.
function triageMetrics(row,cohort,keys,mode,bio) {
  return keys.map(key=>{
    const values = cohort.map(item=>measurement(item,key,mode)).filter(Number.isFinite).sort((a,b)=>a-b);
    const value = measurement(row,key,mode,bio);
    const rank = values.length >= 5 && values[0] !== values.at(-1) ? triageRank(values,value) : null;
    const direction = metricDirection(key);
    const pct = rank === null ? null : Math.round(100 * (direction < 0 ? 1 - rank : rank));
    return {key,label:metricLabel(key,mode),text:cell(row,key,mode,bio),pct,direction};
  });
}

// Gols por jogo e minuto, quando a edição traz o detalhe (súmulas da CBF). Os que deram vantagem
// ou empate vêm primeiro, porque são os lances que o analista mais quer rever.
function triageGoalEvents(row) {
  const list = Array.isArray(row?.goalEvents) ? row.goalEvents.filter(e=>e && typeof e === "object") : [];
  return list.map(e=>({date:String(e.date ?? ""),opponent:String(e.opponent ?? ""),minute:String(e.minute ?? ""),
    decisive:e.decisive === true,penalty:e.penalty === true}));
}

function triageGoalLine(events,limit = 3) {
  const picked = [...events.filter(e=>e.decisive && !e.penalty),...events.filter(e=>!e.decisive && !e.penalty)].slice(0,limit)
    .sort((a,b)=>a.date.localeCompare(b.date));
  if (!picked.length) return "";
  return "Gols para rever: " + picked.map(e=>"x " + e.opponent + " (" + [triageDate(e.date)?.slice(0,5),e.minute].filter(Boolean).join(", ") + ")").join(", ") + ".";
}

function triageReading({metrics,minutes,outside,row = {}}) {
  const ranked = metrics.filter(m=>m.direction !== 0 && Number.isFinite(m.pct));
  const best = [...ranked].sort((a,b)=>b.pct-a.pct)[0];
  const worst = [...ranked].sort((a,b)=>a.pct-b.pct)[0];
  const strength = best && best.pct >= 70 ? best.label + " (P" + best.pct + ")" : "nenhuma métrica do perfil acima de P70";
  const alerts = [];
  if (!(minutes >= triageShortSample)) alerts.push("amostra curta" + (Number.isFinite(minutes) ? " (" + number.format(minutes) + " min)" : ""));
  if (worst && worst.pct <= 30) alerts.push(worst.label + " (P" + worst.pct + ")");
  const missing = metrics.filter(m=>m.text === "—").length;
  if (missing) alerts.push(missing + (missing === 1 ? " métrica sem dado" : " métricas sem dado"));
  const goals = row.goals, penalties = row.penaltyGoals;
  if (Number.isFinite(goals) && Number.isFinite(penalties) && goals >= 3 && penalties / goals >= triagePenaltyShare)
    alerts.push(penalties + " dos " + goals + " gols de pênalti");
  if (Number.isFinite(row.appearances) && Number.isFinite(row.matchesStarted) && row.appearances - row.matchesStarted >= triageBenchGames)
    alerts.push((row.appearances - row.matchesStarted) + " jogos saindo do banco");
  if (outside) alerts.push("fora do recorte atual");
  const events = triageGoalEvents(row);
  const decisive = events.filter(e=>e.decisive).length;
  const extra = events.length ? "; " + decisive + (decisive === 1 ? " gol deu" : " gols deram") + " vantagem ou empate" : "";
  return {strength:strength + extra,alert:alerts.length ? alerts.join("; ") : "nenhum de amostra, pênalti ou percentil baixo",best,worst};
}

function triageVideoBase(role) {
  return typeof visualReportVideoFocus === "function" ? visualReportVideoFocus(role) :
    "Conferir função real, decisões sob pressão e repetição do comportamento em partidas diferentes.";
}

// Só o que é próprio de cada jogador. O foco geral da posição aparece uma vez, acima da lista.
function triageVideoLines(player) {
  const lines = [];
  if (player.goalLine) lines.push(player.goalLine);
  if (player.reading.best?.pct >= 70) lines.push("Ver se " + player.reading.best.label + " se repete contra adversários diferentes.");
  if (player.reading.worst?.pct <= 30) lines.push("Entender o contexto de " + player.reading.worst.label + ": função, sistema ou limitação.");
  if (!lines.length) lines.push("Sem destaque nos números; seguir o foco geral acima.");
  return lines;
}

function triageSourceLine(entry = {}) {
  const label = [entry.competition,entry.season].filter(Boolean).join(" ");
  const src = entry.source;
  if (!triageLicensed(entry)) return null;
  const who = src.attribution || src.author || src.name || "fonte declarada";
  const terms = /\bNC\b/.test(src.license) ? " · uso não comercial" : "";
  return {label,text:who + " · " + src.license + terms,cut:src.retrieved || src.seasonEnd || null};
}

function triageDate(value) {
  return /^\d{4}-\d{2}-\d{2}/.test(String(value ?? "")) ? String(value).slice(0,10).split("-").reverse().join("/") : null;
}

function triageReportBuild(model,{preview=false}={}) {
  const {question,origin,scope,cohortLabel,criteria=[],funnel,players,keys,sources=[],uncovered=[],notes=[],now=new Date(),internal=false,
    positional=true}=model;
  if (!players?.length || players.length > triageMaxPlayers) throw Error("O relatório de triagem aceita de 1 a 6 jogadores.");
  const fmt = value=>Number.isFinite(value) ? number.format(value) : "—";
  const today = new Intl.DateTimeFormat("pt-BR",{dateStyle:"short"}).format(now);
  const ask = triageText(question,220);
  const shortlist = players.map((p,i)=>{
    const facts = [Number.isFinite(p.age) ? p.age + " anos" : "idade não consta na fonte",p.club,
      Number.isFinite(p.minutes) ? fmt(p.minutes) + " min" : "minutos não informados"].filter(Boolean).join(", ");
    return '<li><span class="n">'+(i+1)+'</span><div><strong>'+h(triageText(p.name,60))+'</strong>, '+h(facts)+'.'+
      '<small>'+h(triageText([p.league,p.season].filter(Boolean).join(" · "),70))+'</small>'+
      '<p><b>Forte:</b> '+h(p.reading.strength)+'. <b>Alerta:</b> '+h(p.reading.alert)+'.</p></div></li>';
  }).join("");
  const funnelLine = funnel ? [
    ['Na base',funnel.total],['No grupo de referência',funnel.reference],['Passaram nos critérios',funnel.passed],['Na shortlist',players.length]
  ].map(([label,value],i)=>'<li'+(i===3?' class="end"':'')+'><b>'+h(fmt(value))+'</b><span>'+h(label)+'</span></li>').join("") : "";
  const funnelNote = funnel ? [
    funnel.missing ? fmt(funnel.missing) + (funnel.missing === 1 ? " registro ficou fora por falta de dado" : " registros ficaram fora por falta de dado") + ", não por desempenho." : "Nenhum registro ficou fora por falta de dado.",
    funnel.outside ? fmt(funnel.outside) + " nome(s) da shortlist não passam no recorte atual e foram incluídos à mão." : ""
  ].filter(Boolean).join(" ") : "";
  const bars = '<table class="bars"><thead><tr><th scope="col">Métrica</th>'+players.map((p,i)=>
    '<th scope="col" title="'+h(triageText(p.name,70))+'">'+(i+1)+' '+h(triageText(p.name,16))+'</th>').join("")+'</tr></thead><tbody>'+
    keys.map(({key,label,direction},row)=>'<tr><th scope="row">'+h(triageText(label,48))+
      (direction < 0 ? '<small>menor é melhor</small>' : direction === 0 ? '<small>volume, sem direção</small>' : '')+'</th>'+
      players.map(p=>{
        const m = p.metrics[row];
        if (!Number.isFinite(m.pct)) return '<td><span class="value">'+h(triageText(m.text,14))+'</span><span class="pnone">sem percentil</span></td>';
        return '<td><span class="value">'+h(triageText(m.text,14))+'</span><span class="meter"><i style="width:'+m.pct+'%"></i></span><span class="p">P'+m.pct+'</span></td>';
      }).join("")+'</tr>').join("")+'</tbody></table>';
  const timeline = players.map((p,i)=>{
    const max = Math.max(1,...p.history.map(x=>x.minutes ?? 0));
    const rowsHtml = p.history.length ? '<ul>'+p.history.map(x=>'<li'+(x.current?' class="current"':'')+'><span class="when">'+
      h(triageText(x.label,34))+'</span><span class="meter"><i style="width:'+(Number.isFinite(x.minutes)?(100*x.minutes/max).toFixed(1):0)+'%"></i></span><span class="mins">'+
      h(Number.isFinite(x.minutes) ? fmt(x.minutes) + " min" : "sem dado")+(Number.isFinite(x.starts) ? " · " + fmt(x.starts) + " tit." : "")+
      '</span></li>').join("")+'</ul>' : "";
    return '<div class="tl"><strong>'+(i+1)+' '+h(triageText(p.name,40))+'</strong>'+rowsHtml+
      (p.historyNote ? '<small>'+h(p.historyNote)+'</small>' : "")+'</div>';
  }).join("");
  const videoBase = [...new Set(players.map(p=>triageVideoBase(p.videoRole)))];
  const video = players.map((p,i)=>'<li><strong>'+(i+1)+' '+h(triageText(p.name,40))+':</strong> '+
    triageVideoLines(p).map(line=>h(line)).join(" ")+'</li>').join("");
  const sourceItems = sources.map(s=>'<li>'+h(s.label)+': '+h(s.text)+' · corte: '+h(triageDate(s.cut) || "não declarado")+'</li>').join("");
  const limits = [
    "Percentis contra " + cohortLabel + ". Sem ajuste de nível entre ligas.",
    "Traço não é zero: o dado não existe ou não tem amostra.",
    uncovered.length ? "Sem dado nesta base: " + uncovered.join(", ") + "." : "",
    ...notes,
    internal ? "Prévia interna: usa edição sem fonte licenciada declarada. Não envie a clubes." : "",
    "Não inclui nota proprietária, salários, valores cadastrados nem anotações privadas.",
    "Use para triagem e observação em vídeo, não como recomendação de contratação."
  ].filter(Boolean);
  const control = preview ? "" : '<button type="button" onclick="window.print()">Imprimir / salvar como PDF</button>';
  const shortFooter = '<footer class="mini">'+h([
    "Fontes, licenças e limites na página 2",
    "Gerado em " + today,
    "Sem ajuste de nível entre ligas"
  ].join(" · "))+'</footer>';
  return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>Relatório de triagem · Scout90</title><style>'+
    ':root{color-scheme:light}*{box-sizing:border-box}body{margin:0;color:#172438;background:#edf2f6;font:13px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}'+
    '.page{max-width:800px;margin:12px auto;background:#fff;padding:20px 22px;position:relative}h1,h2,p,ul,ol{margin:0}'+
    'h1{font-size:24px;line-height:1.15;margin:4px 0 2px}h2{font-size:14px;margin:12px 0 5px;color:#0f4f54;text-transform:uppercase;letter-spacing:.04em}'+
    'small{display:block;color:#4a5f74;font-size:.86em}.eyebrow{font-weight:750;letter-spacing:.1em;color:#145e64;font-size:11px}'+
    'header{border-bottom:2px solid #145e64;padding-bottom:8px}.muted{color:#4a5f74}'+
    '.criteria{padding-left:18px}.criteria li{margin:2px 0}.criteria small{display:inline;margin-left:4px}'+
    '.funnel{list-style:none;padding:0;display:flex;gap:4px;align-items:stretch}.funnel li{flex:1;background:#e8f1f4;border-radius:6px;padding:6px 8px;position:relative}'+
    '.funnel li.end{background:#145e64;color:#fff}.funnel b{display:block;font-size:20px;font-variant-numeric:tabular-nums}.funnel span{font-size:.88em}'+
    '.shortlist{list-style:none;padding:0}.shortlist li{display:flex;gap:8px;padding:7px 0;border-bottom:1px solid #d3dde6}.shortlist p{margin-top:3px}'+
    '.n{display:inline-block;text-align:center;line-height:20px;width:20px;height:20px;border-radius:50%;background:#145e64;color:#fff;font-weight:700;flex:none;font-size:12px}'+
    'table{width:100%;border-collapse:collapse;table-layout:fixed;font-variant-numeric:tabular-nums}th,td{padding:3px 4px;border-bottom:1px solid #d3dde6;text-align:left;vertical-align:top;overflow-wrap:anywhere}'+
    'thead{background:#e8f1f4}.bars th:first-child{width:27%}.bars td{font-size:.92em}.bars .value{display:block}.meter{display:block;height:6px;background:#e3eaf0;border-radius:3px;overflow:hidden;margin:2px 0}'+
    '.meter i{display:block;height:100%;background:#145e64}.p{font-weight:700;color:#0f4f54}.pnone{color:#6a7c8e;font-size:.9em}'+
    '.timeline{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 14px}.tl ul{list-style:none;padding:0;margin-top:2px}'+
    '.tl li{display:grid;grid-template-columns:42% 1fr auto;gap:5px;align-items:center;font-size:.9em}.tl li.current{font-weight:700}.tl .meter{margin:0}.tl .mins{white-space:nowrap}'+
    '.video{padding-left:0;list-style:none}.video li{margin:3px 0}'+
    'footer{border-top:1px solid #cbd7e1;margin-top:10px;padding-top:5px;font-size:.84em;color:#4a5f74}footer ul{padding-left:16px}footer.mini{margin-top:12px}'+
    'button{font:inherit;padding:5px 9px;border:1px solid #145e64;border-radius:5px;background:#fff;color:#145e64;margin-top:6px}'+
    '@media screen and (max-width:520px){.page{margin:0;padding:12px}.funnel{flex-wrap:wrap}.timeline{grid-template-columns:1fr}}'+
    '@page{size:A4 portrait;margin:10mm}@media print{body{background:#fff;font-size:9pt;print-color-adjust:exact;-webkit-print-color-adjust:exact}'+
    '.page{max-width:none;margin:0;padding:0}.page+.page{break-before:page}button{display:none}h1{font-size:18pt}h2{font-size:10pt;margin:3mm 0 1.5mm}.tl li,.video li{font-size:8.5pt}footer{margin-top:3mm}.bars th,.bars td{padding:.6mm .8mm}.meter{margin:.4mm 0}header{padding-bottom:2mm}'+
    'section,.shortlist li,.tl,tr{break-inside:avoid}}'+
    (internal ? '.page::before{content:"PRÉVIA INTERNA · NÃO ENVIAR";position:absolute;top:42%;left:50%;transform:translate(-50%,-50%) rotate(-28deg);'+
      'font:700 46px/1 system-ui,sans-serif;color:#c0602a;opacity:.16;white-space:nowrap;pointer-events:none}.internal{color:#9a4a1c;font-weight:700}' : '')+
    '</style></head><body>'+
    '<main class="page"><header><p class="eyebrow">SCOUT90 · TRIAGEM DE JOGADORES · PÁGINA 1 DE 2 · '+h(triageAuthor)+'</p>'+
      (internal ? '<p class="internal">Prévia interna · não enviar a clubes</p>' : '')+'<h1>'+
      h(ask || "Pergunta do clube não informada")+'</h1><p class="muted">'+
      h(triageText([origin,scope,today].filter(Boolean).join(" · "),160))+'</p>'+control+'</header>'+
    '<section><h2>Critérios</h2><ol class="criteria">'+(criteria.length ? criteria.map(c=>'<li>'+h(triageText(c.label,110))+
      (c.detail ? '<small>'+h(triageText(c.detail,110))+'</small>' : "")+'</li>').join("") : '<li>Sem filtros além do recorte da base.</li>')+'</ol></section>'+
    (funnel ? '<section><h2>Funil</h2><ol class="funnel">'+funnelLine+'</ol><p class="muted" style="margin-top:4px">'+h(funnelNote)+'</p></section>' : "")+
    '<section><h2>Shortlist</h2><ol class="shortlist">'+shortlist+'</ol></section>'+shortFooter+'</main>'+
    '<main class="page"><header><p class="eyebrow">SCOUT90 · TRIAGEM DE JOGADORES · PÁGINA 2 DE 2 · '+h(triageAuthor)+'</p><h1>Comparativo</h1>'+
      '<p class="muted">'+h("Percentil favorável" + (positional ? " dentro da posição" : "") + ": P90 é melhor que 90% de " + cohortLabel + ".")+'</p></header>'+
    '<section><h2>'+(positional ? "Percentis por posição" : "Percentis no grupo de referência")+'</h2>'+bars+'</section>'+
    '<section><h2>Minutos por temporada</h2><div class="timeline">'+timeline+'</div></section>'+
    '<section><h2>O que validar em vídeo</h2><p class="muted">'+h("Foco geral: " + videoBase.join(" "))+'</p><ul class="video">'+video+'</ul></section>'+
    '<footer><strong>Fontes e limites</strong><ul>'+sourceItems+limits.map(x=>'<li>'+h(x)+'</li>').join("")+'</ul></footer></main></body></html>';
}

// Monta o modelo a partir de registros {row,entry,bio}. Não usa estado da página,
// por isso também serve para gerar exemplos e testes fora do navegador.
function triageReportModel({records,population,question="",origin="Ranking",scope="",mode="rate",
  priority=[],columns=[],criteria=[],funnel=null,position="",positionTest=null,minutes=0,histories=new Map(),sources=[],notes=[],now=new Date(),
  internal=false}) {
  const cohortMinutes = Math.max(triageCohortMinutes,Number(minutes) || 0);
  // A prévia interna aceita edições sem licença, mas sai marcada para não ir a clubes.
  const allowed = record=>internal || triageLicensed(record.entry);
  const excluded = records.filter(record=>!allowed(record)).length;
  records = records.filter(allowed);
  population = population.filter(allowed);
  if (!records.length) throw Error("O relatório de triagem usa só bases com fonte licenciada declarada no catálogo.");
  const bioOf = record=>record.bio ?? {};
  const groupOf = record=>triagePositionGroup(bioOf(record),record.row);
  const editionOf = record=>record.entry ?? {};
  const sameEdition = (a,b)=>a === b || (a?.id && a.id === b?.id) ||
    (!a?.id && !b?.id && a?.competition === b?.competition && a?.season === b?.season);
  const cohortFor = record=>population.filter(item=>sameEdition(editionOf(item),editionOf(record)) &&
    item.row.minutesPlayed >= cohortMinutes &&
    (positionTest ? positionTest(item) : groupOf(item) === groupOf(record)));
  const groups = records.map(groupOf);
  const dominant = [...new Set(groups)].sort((a,b)=>groups.filter(x=>x===b).length-groups.filter(x=>x===a).length)[0];
  const positionName = Object.hasOwn(triagePositionLabels,position) ? position : "";
  // Súmulas da CBF só marcam o goleiro: sem posição, os demais formam o grupo dos jogadores de linha.
  const keepersOnly = !positionName && !dominant && population.some(item=>groupOf(item) === "G");
  const groupLabel = positionName && triagePositionLabels[positionName] ? triagePositionLabels[positionName][0] :
    new Set(groups).size > 1 ? "jogadores da mesma posição" : keepersOnly ? "jogadores de linha" : (triageGroups[dominant]?.label ?? "todos os jogadores");
  const cohortLabel = groupLabel + " com pelo menos " + number.format(cohortMinutes) + " min na mesma competição e temporada" +
    (!positionName && !dominant ? (keepersOnly ? " (a base só identifica goleiros)" : " (a base não informa posição)") : "");
  const positional = Boolean(positionName || dominant);
  const allCohort = records.flatMap(cohortFor);
  const {keys,uncovered} = triageMetricKeys(priority,columns,allCohort.map(item=>item.row),mode);
  const players = records.map(record=>{
    const bio = bioOf(record);
    const entry = editionOf(record);
    const group = groupOf(record);
    const metrics = triageMetrics(record.row,cohortFor(record).map(item=>item.row),keys,mode,bio);
    const history = histories.get(record) ?? [];
    const reading = triageReading({metrics,minutes:record.row.minutesPlayed,outside:record.outside,row:record.row});
    const cbf = Number(record.row.player.id) >= 3e15;
    const historyNote = history.length > 1 ? "" : String(entry.country ?? "").toLowerCase() === "br" && !cbf ?
      "Só esta temporada aparece com este registro. O histórico CBF (2017–2025) usa outro identificador e ainda não está ligado a esta base." :
      "Só esta temporada aparece com este registro nas bases carregadas.";
    return {key:record.key ?? null,name:triageName(record.row.player.name),club:record.row.team.name,
      goalLine:triageGoalLine(triageGoalEvents(record.row)),league:entry.competition,season:entry.season,
      minutes:record.row.minutesPlayed,age:triageAge(bio.birthDate,entry.season),group,metrics,reading,
      videoRole:triageVideoRole(bio,group,positionName),history,historyNote};
  });
  const seen = new Set();
  const internalLine = entry=>({label:[entry.competition,entry.season].filter(Boolean).join(" "),
    text:"edição de uso interno, sem fonte licenciada declarada",cut:null});
  const listed = [...sources.filter(Boolean),...records.map(record=>triageSourceLine(editionOf(record)) ??
      (internal ? internalLine(editionOf(record)) : null))]
    .filter(line=>line && !seen.has(line.label) && seen.add(line.label));
  const extra = excluded ? [excluded + (excluded === 1 ? " registro ficou" : " registros ficaram") +
    " fora por vir de base sem fonte licenciada declarada."] : [];
  return {internal,positional,question,origin,scope,cohortLabel,criteria,funnel,players,
    keys:keys.map(key=>({key,label:metricLabel(key,mode),direction:metricDirection(key)})),
    sources:listed,uncovered:uncovered.map(key=>metricLabel(key,mode)),notes:[...extra,...notes],now};
}

// Critério absoluto do ranking traduzido para a posição: quantos do grupo de referência atendem.
function triageCriterion(step,cohortRows) {
  if (!step.key || !cohortRows.length) return {label:step.label};
  const known = cohortRows.filter(row=>step.evaluate(row) !== "missing");
  if (known.length < 5) return {label:step.label};
  const share = known.filter(row=>step.evaluate(row) === "pass").length / known.length;
  const pct = Math.max(1,Math.round(100 * share));
  return {label:step.label,detail:"· " + pct + "% do grupo de referência atende" + (pct <= 50 ? " (top " + pct + "%)" : "")};
}

// ---- Integração com a página ----
let pendingTriageReport;
let triageRenderTimer;

function triageHistory(record) {
  const id = record.row.player.id;
  const items = ((typeof globalByPlayer !== "undefined" && globalByPlayer.get(id)) || []).filter(item=>triageLicensed(item.entry));
  const mapped = items.map(item=>({entry:item.entry,club:item.row.team?.name,minutes:item.row.minutesPlayed,
    starts:Number.isFinite(item.row.matchesStarted) ? item.row.matchesStarted : null}));
  if (!mapped.length) mapped.push({entry:record.entry,club:record.row.team.name,minutes:record.row.minutesPlayed,
    starts:Number.isFinite(record.row.matchesStarted) ? record.row.matchesStarted : null});
  const current = record.entry ?? {};
  return mapped.sort((a,b)=>String(a.entry?.season).localeCompare(String(b.entry?.season),"pt-BR",{numeric:true}))
    .slice(-6).map(x=>({label:[x.entry?.season,x.entry?.competition?.replace("Brasileirão ","")].filter(Boolean).join(" ") +
      (x.club ? " · " + x.club : ""),minutes:x.minutes,starts:x.starts,
      current:x.entry === current || (x.entry?.competition === current.competition && x.entry?.season === current.season)}));
}

function triageEntryFor(row) {
  const edition = row._edition;
  if (edition) return edition;
  const listed = typeof library !== "undefined" ? library.get(activeBaseId) : null;
  return {...(listed ?? {}),competition:base.competition ?? listed?.competition,season:base.season ?? listed?.season,
    source:base.source ?? listed?.source,country:base.country ?? listed?.country};
}

async function openRankingTriageReport(records) {
  const picked = records.filter(record=>record?.row?.player);
  const list = picked.filter(record=>triageLicensed(record.entry ?? triageEntryFor(record.row)));
  if (picked.length && !list.length) {
    notice("O relatório de triagem usa só bases com fonte licenciada, como o histórico CBF. Esta edição fica fora do pitch.");
    return;
  }
  if (!list.length || list.length > triageMaxPlayers) {
    notice("O relatório de triagem aceita de 1 a 6 jogadores. Para listas maiores, use Exportar relatório.");
    return;
  }
  const columns = rankingColumns();
  const scopeSteps = rankingScopeSteps();
  const resultSteps = rankingResultSteps(columns);
  const steps = [...scopeSteps,...resultSteps];
  const visible = steps.filter(step=>!step.private);
  const priority = resultSteps.filter(step=>!step.private && step.key).map(step=>step.key);
  const keeper = profile === "goalkeeper";
  const position = keeper ? "Goleiro" : $("position").value;
  const population = base.results.filter(row=>!hiddenPlayers.has(row.player.id))
    .map(row=>({row,entry:triageEntryFor(row),bio:athlete(row)}));
  const withEntry = list.map(record=>({...record,entry:triageEntryFor(record.row),bio:record.bio ?? athlete(record.row),
    outside:!lastResults.some(row=>playerKey(row) === playerKey(record.row))}));
  const positionTest = position ? item=>positionMatches(item.row,position) : null;
  const minutes = Math.max(0,Number($("minutes").value) || 0);
  const groups = withEntry.map(record=>triagePositionGroup(record.bio,record.row));
  const dominant = groups.sort((a,b)=>groups.filter(x=>x===b).length-groups.filter(x=>x===a).length)[0];
  const referenceRows = population.filter(item=>item.row.minutesPlayed >= Math.max(triageCohortMinutes,minutes) &&
    (positionTest ? positionTest(item) : triagePositionGroup(item.bio,item.row) === dominant)).map(item=>item.row);
  const funnelModel = cutFunnelModel(base.results.filter(row=>!hiddenPlayers.has(row.player.id)),steps);
  const funnel = {total:funnelModel.total,reference:benchmark.length,passed:funnelModel.kept,
    missing:funnelModel.transitions.reduce((sum,step)=>sum+step.missing,0),outside:withEntry.filter(r=>r.outside).length};
  if (typeof refreshGlobalIndexes === "function") {
    // Espera os índices por no máximo 5 s; sem eles, o histórico mostra só a temporada atual.
    try { await Promise.race([refreshGlobalIndexes(),new Promise(done=>setTimeout(done,5000))]); } catch { /* segue sem histórico */ }
  }
  const histories = new Map(withEntry.map(record=>[record,triageHistory(record)]));
  const notes = steps.some(step=>step.private) ? ["Filtros financeiros ficaram fora do relatório."] : [];
  if (picked.length > list.length) notes.push((picked.length - list.length) + " jogador(es) marcado(s) vêm de base sem fonte licenciada e ficaram fora.");
  const modeLabel = {rate:"Por 90",count:"Totais",percent:"Só %"}[unit];
  pendingTriageReport = triageReportModel({records:withEntry,population,mode:unit,priority,columns,
    position,positionTest,minutes,histories,notes,
    origin:[profiles[profile].label,modeLabel].join(" · "),
    scope:[$("competition-select").selectedOptions[0]?.textContent,$("dataset").selectedOptions[0]?.textContent].filter(Boolean).join(" · "),
    criteria:visible.map(step=>triageCriterion(step,referenceRows)),funnel,question:$("triage-question").value});
  renderTriagePreview();
  const dialog = $("triage-report-dialog");
  if (!dialog.open) dialog.showModal();
}

function renderTriagePreview() {
  if (!pendingTriageReport) return;
  pendingTriageReport.question = $("triage-question").value;
  $("triage-report-frame").srcdoc = triageReportBuild(pendingTriageReport,{preview:true});
}

if (typeof document !== "undefined" && document.getElementById("triage-report-dialog")) {
  $("triage-picked-report").addEventListener("click",()=>openRankingTriageReport(pickedRankingReportRecords()));
  $("triage-question").addEventListener("input",()=>{
    clearTimeout(triageRenderTimer);
    triageRenderTimer = setTimeout(renderTriagePreview,250);
  });
  $("print-triage-report").addEventListener("click",()=>{
    if (!pendingTriageReport) return;
    renderTriagePreview();
    const frame = $("triage-report-frame");
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
  });
  $("download-triage-report").addEventListener("click",()=>{
    if (!pendingTriageReport) return;
    pendingTriageReport.question = $("triage-question").value;
    const url = URL.createObjectURL(new Blob([triageReportBuild(pendingTriageReport)],{type:"text/html;charset=utf-8"}));
    const a = Object.assign(document.createElement("a"),{href:url,download:"scout90-triagem-"+new Date().toISOString().slice(0,10)+".html"});
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  });
}
