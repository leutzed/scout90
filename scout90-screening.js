"use strict";

// Triagem: a tela inicial. O analista escolhe um perfil (pronto ou montado), os critérios viram
// faixas de percentil dentro da posição e da liga, e a tela mostra o funil, quem passou e quem
// ficou perto do corte. As funções puras ficam no início para os testes (tests/screening.test.cjs).

const screeningCohortMinutes = 450;
const screeningNearGap = 10;
const screeningMinimumGroup = 15;

// Perfis prontos. Cada critério pede um percentil mínimo dentro da posição, na mesma liga e temporada.
const screeningPresets = {
  "centroavante-area":{label:"Centroavante de área",position:"Avançado",minutes:900,
    criteria:[{key:"nonPen",min:70},{key:"aerial",min:50}],question:"Centroavante de área, para jogo de cruzamentos."},
  "goleador-sem-penalti":{label:"Goleador sem pênalti",position:"Avançado",minutes:1500,
    criteria:[{key:"nonPen",min:95}],question:"Atacante que faz gol sem depender de pênalti."},
  "ponta-1x1":{label:"Ponta de 1x1",position:"Ponta",minutes:900,
    criteria:[{key:"dribbles",min:70},{key:"key",min:50}],question:"Ponta que ganha no um contra um e cria chances."},
  "meia-criador":{label:"Meia criador",position:"Armador",minutes:900,
    criteria:[{key:"key",min:70},{key:"chances",min:60}],question:"Meia que cria chances claras para o ataque."},
  "volante-cobertura":{label:"Volante de cobertura",position:"Volante",minutes:900,
    criteria:[{key:"intercept",min:60},{key:"tackles",min:60},{key:"duelsPct",min:50}],question:"Volante que protege a defesa e ganha duelos."},
  "lateral-construtor":{label:"Lateral construtor",position:"Lateral",minutes:900,
    criteria:[{key:"key",min:60},{key:"passPct",min:50},{key:"cross",min:50}],question:"Lateral que participa da construção e cruza bem."},
  "zagueiro-saida":{label:"Zagueiro de saída",position:"Zagueiro",minutes:900,
    criteria:[{key:"passPct",min:60},{key:"longBalls",min:60},{key:"aerialPct",min:40}],question:"Zagueiro com saída de bola e jogo aéreo."}
};
const screeningCustomId = "montar";

// Posição no grupo, de 0 a 100, com empates no ponto médio. O valor não precisa estar no grupo.
function screeningRank(sorted,value) {
  if (!Number.isFinite(value) || sorted.length < 2) return null;
  let below = 0, through = 0;
  for (const item of sorted) {
    if (item < value) below++;
    if (item <= value) through++;
  }
  return Math.round(100 * Math.max(0,Math.min(1,(below + through - 1) / (2 * (sorted.length - 1)))));
}

function screeningThresholdText(min) {
  const value = Math.max(0,Math.min(99,Math.round(Number(min) || 0)));
  return value >= 50 ? "top " + (100 - value) + "%" : "acima do P" + value;
}

// Aplica os critérios em sequência e devolve o funil, quem passou e quem ficou perto.
// Recebe funções de acesso para não depender do estado da página.
function screeningRun(rows,{criteria=[],minutes=0,maxAge=null,cohortMinutes=screeningCohortMinutes,nearGap=screeningNearGap,
  valueOf,ageOf=()=>null,inGroup=()=>true,editionOf=()=>"",directionOf=()=>1}) {
  const group = rows.filter(inGroup);
  const pool = group.filter(row=>(row.minutesPlayed ?? 0) >= cohortMinutes);
  const sortedCache = new Map();
  const sortedFor = (edition,key)=>{
    const id = edition + "\u0000" + key;
    if (!sortedCache.has(id)) {
      sortedCache.set(id,pool.filter(row=>editionOf(row) === edition).map(row=>valueOf(row,key))
        .filter(Number.isFinite).sort((a,b)=>a-b));
    }
    return sortedCache.get(id);
  };
  const pctCache = new Map();
  const pctOf = (row,key)=>{
    if (!pctCache.has(row)) pctCache.set(row,new Map());
    const cache = pctCache.get(row);
    if (!cache.has(key)) {
      const sorted = sortedFor(editionOf(row),key);
      const direction = directionOf(key);
      const rank = sorted.length >= 5 && sorted[0] !== sorted.at(-1) ? screeningRank(sorted,valueOf(row,key)) : null;
      cache.set(key,rank === null ? null : direction < 0 ? 100 - rank : rank);
    }
    return cache.get(key);
  };
  const steps = [{kind:"pool",count:pool.length}];
  let missing = 0;
  let current = pool;
  const floor = Math.max(cohortMinutes,Number(minutes) || 0);
  if (floor > cohortMinutes) {
    current = current.filter(row=>(row.minutesPlayed ?? 0) >= floor);
    steps.push({kind:"minutes",value:floor,count:current.length});
  }
  if (Number.isFinite(maxAge) && maxAge > 0) {
    const known = current.filter(row=>Number.isFinite(ageOf(row)));
    missing += current.length - known.length;
    current = known.filter(row=>ageOf(row) <= maxAge);
    steps.push({kind:"age",value:maxAge,count:current.length,missing:current.length === known.length ? 0 : undefined});
  }
  const beforeCriteria = current;
  for (const criterion of criteria) {
    const known = current.filter(row=>pctOf(row,criterion.key) !== null);
    missing += current.length - known.length;
    current = known.filter(row=>pctOf(row,criterion.key) >= criterion.min);
    steps.push({kind:"criterion",key:criterion.key,value:criterion.min,count:current.length,missing:current.length});
  }
  const score = row=>criteria.length ? criteria.reduce((total,c)=>total + pctOf(row,c.key),0) / criteria.length : (row.minutesPlayed ?? 0);
  const passed = [...current].sort((a,b)=>score(b)-score(a) || (b.minutesPlayed ?? 0)-(a.minutesPlayed ?? 0));
  const passedSet = new Set(passed);
  const near = criteria.length ? beforeCriteria.filter(row=>!passedSet.has(row)).map(row=>{
    const values = criteria.map(c=>({key:c.key,pct:pctOf(row,c.key),min:c.min}));
    if (values.some(item=>item.pct === null)) return null;
    const misses = values.filter(item=>item.pct < item.min);
    if (misses.length !== 1 || misses[0].min - misses[0].pct > nearGap) return null;
    return {row,key:misses[0].key,gap:misses[0].min - misses[0].pct};
  }).filter(Boolean).sort((a,b)=>a.gap-b.gap || score(b.row)-score(a.row)) : [];
  return {group:group.length,pool:pool.length,steps,passed,near,missing,pctOf};
}

// Bases parciais: troca a métrica do critério por uma próxima quando a original não tem dado,
// ou marca o critério como ignorado. Assim a triagem não zera só porque a fonte não separa pênaltis.
const screeningFallbacks = {nonPen:"goals",npxg:"xg",nonPenaltyContributions:"contributions"};
function screeningResolveCriteria(criteria,hasData) {
  return criteria.map(criterion=>{
    if (hasData(criterion.key)) return {...criterion,status:"ok"};
    const alternative = screeningFallbacks[criterion.key];
    if (alternative && hasData(alternative)) return {...criterion,key:alternative,original:criterion.key,status:"fallback"};
    return {...criterion,status:"missing"};
  });
}

// Colunas da tabela: os critérios primeiro, depois as essenciais da posição.
function screeningColumns(criteriaKeys,positionKeys,limit = 9) {
  return [...new Set([...criteriaKeys,...positionKeys.filter(key=>key !== "appearances")])].slice(0,Math.max(limit,criteriaKeys.length));
}

// ---- Interface ----

const screeningStateKey = "scout90.triagem.v1";
const reportStateKey = "scout90.relatorio.v1";

function screeningDefaultState(presetId = "centroavante-area") {
  const preset = screeningPresets[presetId] ?? screeningPresets["centroavante-area"];
  return {preset:presetId in screeningPresets ? presetId : "centroavante-area",position:preset.position,
    criteria:preset.criteria.map(item=>({...item})),minutes:preset.minutes,maxAge:null,question:preset.question};
}
let screeningState = (()=>{
  const saved = readLocal(screeningStateKey,null);
  if (!saved || !Array.isArray(saved.criteria) || !positions.includes(saved.position)) return screeningDefaultState();
  return {preset:saved.preset in screeningPresets || saved.preset === screeningCustomId ? saved.preset : screeningCustomId,
    position:saved.position,minutes:Number(saved.minutes) || 900,maxAge:Number.isFinite(saved.maxAge) ? saved.maxAge : null,
    question:String(saved.question ?? ""),criteria:saved.criteria.filter(item=>fields[item?.key]).map(item=>({key:item.key,
      min:Math.max(0,Math.min(99,Math.round(Number(item.min) || 0)))}))};
})();
let screeningResult = null;
let screeningSnapshot = null;

function saveScreening() {
  persist(screeningStateKey,screeningState);
}

function screeningPositionKeys(position) {
  if (position === "Ponta") return wingerMetrics;
  return profiles[positionProfiles[position] ?? "overview"].core;
}

// Métricas que podem virar critério: taxas e percentuais com direção de desempenho.
function screeningMetricChoices(position) {
  const profileKey = positionProfiles[position] ?? "overview";
  const pool = [...screeningPositionKeys(position),...(profiles[profileKey]?.cols ?? []),...profiles.overview.cols];
  return [...new Set(pool)].filter(key=>fields[key] && metricDirection(key) !== 0 &&
    ["rate","percent","decimal"].includes(fields[key][1]) && !financeColumns.includes(key) && key !== "rating");
}

function screeningGroupLabel(position) {
  return (triagePositionLabels[position]?.[0]) ?? "jogadores";
}

function screeningEditionId(row) {
  return row._edition?.id ?? activeBaseId ?? "";
}

// Quando a base não informa posição para a maioria, compara com todos os jogadores de linha.
function screeningGroupTest(position) {
  const editions = new Map();
  for (const row of base.results) {
    const id = screeningEditionId(row);
    if (!editions.has(id)) editions.set(id,{total:0,matched:0});
    const stats = editions.get(id);
    if ((row.minutesPlayed ?? 0) < screeningCohortMinutes) continue;
    stats.total++;
    if (rankingPositionOf(row) === position) stats.matched++;
  }
  const fallback = new Set([...editions].filter(([,stats])=>stats.matched < screeningMinimumGroup).map(([id])=>id));
  const keeper = position === "Goleiro";
  const test = row=>!hiddenPlayers.has(row.player.id) && (fallback.has(screeningEditionId(row)) ?
    positionMatches(row,"Goleiro") === keeper : rankingPositionOf(row) === position);
  return {test,fallback:fallback.size > 0,allFallback:fallback.size === editions.size};
}

function runScreening() {
  const {test,fallback,allFallback} = screeningGroupTest(screeningState.position);
  const pool = base.results.filter(row=>test(row) && (row.minutesPlayed ?? 0) >= screeningCohortMinutes);
  const resolved = screeningResolveCriteria(screeningState.criteria,key=>pool.some(row=>Number.isFinite(measurement(row,key,"rate"))));
  const active = resolved.filter(item=>item.status !== "missing");
  const result = screeningRun(base.results,{
    criteria:active,minutes:screeningState.minutes,maxAge:screeningState.maxAge,
    valueOf:(row,key)=>measurement(row,key,"rate"),ageOf:seasonAge,inGroup:test,editionOf:screeningEditionId,
    directionOf:metricDirection
  });
  return {...result,resolved,active,fallback,allFallback,groupLabel:allFallback ? (screeningState.position === "Goleiro" ? "goleiros" : "jogadores de linha") :
    screeningGroupLabel(screeningState.position)};
}

function screeningStepLabel(step,groupLabel) {
  if (step.kind === "pool") return groupLabel.charAt(0).toUpperCase() + groupLabel.slice(1) + " com " + number.format(screeningCohortMinutes) + "+ min";
  if (step.kind === "minutes") return "Com " + number.format(step.value) + "+ minutos";
  if (step.kind === "age") return "Até " + step.value + " anos";
  return metricLabel(step.key,"rate") + " P" + step.value + "+";
}

function screeningCriterionLabel(criterion,groupLabel) {
  return screeningThresholdText(criterion.min).replace(/^./,char=>char.toUpperCase()) + " dos " + groupLabel + " em " +
    fields[criterion.key][0].toLowerCase() + (fields[criterion.key][1] === "rate" ? " por 90" : "");
}

function percentileTone(pct) {
  return pct === null ? "none" : pct >= 67 ? "good" : pct <= 33 ? "weak" : "mid";
}

function percentileCell(row,key,pctOf) {
  const value = measurement(row,key,"rate");
  const pct = pctOf(row,key);
  return '<td class="num"><span class="pv"><span>' + h(formatted(value,key,"rate")) + '</span>' +
    '<span class="pb ' + percentileTone(pct) + '" aria-hidden="true"><i style="width:' + (pct ?? 0) + '%"></i></span>' +
    '<span class="pt">' + (pct === null ? "sem percentil" : "P" + pct) + '</span></span></td>';
}

function screeningPositionName(row) {
  const position = rankingPositionOf(row);
  const roles = athlete(row).positionsDetailed;
  return position ? position + (roles?.length ? " (" + roles.join(", ") + ")" : "") : "";
}

function screeningTable(entries,columns,pctOf,{near=false}={}) {
  if (!entries.length) {
    return '<p class="empty">' + (near ? "Ninguém ficou a até " + screeningNearGap + " pontos de um critério." :
      "Ninguém passou em todos os critérios. Afrouxe um percentil ou veja quem ficou perto.") + '</p>';
  }
  const criteriaKeys = new Set((screeningResult?.active ?? screeningState.criteria).map(item=>item.key));
  const head = '<thead><tr><th scope="col" class="identity">Jogador</th><th scope="col" class="num">Idade</th><th scope="col" class="num">Min</th>' +
    columns.map(key=>'<th scope="col" class="num' + (criteriaKeys.has(key) ? ' criterion' : '') + '" title="' + h(metricDirectionLabel(key)) + '">' +
      h(metricLabel(key,"rate")) + '</th>').join("") + '</tr></thead>';
  const body = entries.slice(0,100).map(entry=>{
    const row = entry.row ?? entry;
    const key = playerKey(row);
    const watching = Boolean(info.shortlist[row.player.id]);
    const age = seasonAge(row);
    const detail = near ? "faltou " + entry.gap + (entry.gap === 1 ? " ponto" : " pontos") + " em " + fields[entry.key][0].toLowerCase() :
      screeningPositionName(row);
    const edition = row._edition ? " · " + row._edition.competition + " " + row._edition.season : "";
    return '<tr><th scope="row" class="identity"><span class="who"><button type="button" class="icon-btn star" data-watch="' + h(key) +
      '" aria-pressed="' + watching + '" aria-label="' + h((watching ? "Remover " : "Adicionar ") + row.player.name + (watching ? " da observação" : " à observação")) + '">' +
      (watching ? "★" : "☆") + '</button><span><button type="button" class="player" data-player="' + h(key) + '">' + h(row.player.name) + '</button>' +
      '<span class="sub' + (near ? ' warn' : '') + '">' + h([row.team.name,detail].filter(Boolean).join(" · ") + edition) + '</span></span></span></th>' +
      '<td class="num">' + (age ?? "—") + '</td><td class="num">' + h(formatted(row.minutesPlayed ?? null,"min")) + '</td>' +
      columns.map(column=>percentileCell(row,column,pctOf)).join("") + '</tr>';
  }).join("");
  const more = entries.length > 100 ? '<p class="hint">Mostrando 100 de ' + number.format(entries.length) + '. Aperte um critério para reduzir a lista.</p>' : "";
  return '<div class="table-scroll"><table class="screening-table">' + head + '<tbody>' + body + '</tbody></table></div>' + more;
}

function renderScreeningControls() {
  $("screening-presets").innerHTML = Object.entries(screeningPresets).map(([id,preset])=>
    '<button type="button" class="chip" data-screening-preset="' + id + '" aria-pressed="' + (screeningState.preset === id) + '">' + h(preset.label) + '</button>').join("") +
    '<button type="button" class="chip chip-add" data-screening-preset="' + screeningCustomId + '" aria-pressed="' + (screeningState.preset === screeningCustomId) + '">+ Montar perfil</button>';
  const position = $("screening-position");
  if (!position.options.length) position.innerHTML = positions.map(item=>'<option>' + h(item) + '</option>').join("");
  position.value = screeningState.position;
  if (document.activeElement !== $("screening-question")) $("screening-question").value = screeningState.question;
  if (document.activeElement !== $("screening-minutes")) $("screening-minutes").value = screeningState.minutes;
  if (document.activeElement !== $("screening-age")) $("screening-age").value = screeningState.maxAge ?? "";
  const groupLabel = screeningGroupLabel(screeningState.position);
  $("screening-criteria").innerHTML = screeningState.criteria.length ? screeningState.criteria.map((criterion,index)=>
    '<li class="criterion-row"><div><strong>' + h(metricLabel(criterion.key,"rate")) + '</strong><span class="sub">' +
    h(screeningThresholdText(criterion.min).replace(/^./,char=>char.toUpperCase()) + " dos " + groupLabel) + '</span>' +
    '<span class="sub warn" data-criterion-note="' + index + '" hidden></span></div>' +
    '<span class="range" aria-hidden="true"><i style="left:' + criterion.min + '%"></i></span>' +
    '<label class="threshold">Percentil mínimo<input type="number" min="0" max="99" step="5" value="' + criterion.min +
    '" data-criterion-index="' + index + '" aria-label="Percentil mínimo em ' + h(metricLabel(criterion.key,"rate")) + '"></label>' +
    '<button type="button" class="icon-btn" data-remove-criterion="' + index + '" aria-label="Tirar o critério ' + h(metricLabel(criterion.key,"rate")) + '">✕</button></li>').join("") :
    '<li class="empty">Sem critério de desempenho. Adicione um abaixo.</li>';
  const used = new Set(screeningState.criteria.map(item=>item.key));
  $("screening-add-metric").innerHTML = '<option value="">Escolha uma métrica</option>' +
    screeningMetricChoices(screeningState.position).filter(key=>!used.has(key))
      .map(key=>'<option value="' + key + '">' + h(metricLabel(key,"rate")) + '</option>').join("");
}

function renderScreening() {
  if (!$("screening")) return;
  renderScreeningControls();
  if (!base.results.length) {
    $("screening-results").hidden = true;
    $("screening-funnel").innerHTML = '<p class="hint">Carregando a base…</p>';
    return;
  }
  $("screening-results").hidden = false;
  const result = runScreening();
  screeningResult = result;
  result.resolved.forEach((item,index)=>{
    const note = $("screening-criteria").querySelector('[data-criterion-note="' + index + '"]');
    if (!note) return;
    note.hidden = item.status === "ok";
    note.textContent = item.status === "fallback" ? "Nesta base, usa " + metricLabel(item.key,"rate") + ": a fonte não traz esta métrica." :
      item.status === "missing" ? "Sem dado nesta base: o critério fica de fora." : "";
  });
  const steps = [...result.steps];
  const top = Math.max(1,steps[0]?.count ?? 1);
  $("screening-funnel").innerHTML = '<ol class="funnel-steps">' + steps.map((step,index)=>{
    const last = index === steps.length - 1;
    return '<li' + (last ? ' class="end"' : '') + '><span class="label">' + h(screeningStepLabel(step,result.groupLabel) + (last && index ? " · shortlist" : "")) +
      '</span><strong>' + number.format(step.count) + '</strong><span class="bar" aria-hidden="true"><i style="width:' +
      Math.max(step.count ? 2 : 0,100 * step.count / top).toFixed(1) + '%"></i></span></li>';
  }).join("") + '</ol><p class="hint">' + h([
    result.missing ? number.format(result.missing) + (result.missing === 1 ? " ficou fora por falta de dado." : " ficaram fora por falta de dado.") : "Nenhum ficou fora por falta de dado.",
    result.allFallback ? "Esta base não informa posição: os percentis comparam todos os " + result.groupLabel + "." :
      result.fallback ? "Em edições sem posição suficiente, a comparação usa todos os jogadores de linha." : "",
    "Percentis na mesma liga e temporada, sem ajuste de nível entre ligas."
  ].filter(Boolean).join(" ")) + '</p>';
  const columns = screeningColumns(result.active.map(item=>item.key),screeningPositionKeys(screeningState.position))
    .filter(key=>result.passed.concat(result.near.map(item=>item.row)).some(row=>measurement(row,key,"rate") != null) ||
      result.active.some(item=>item.key === key));
  $("screening-passed-count").textContent = number.format(result.passed.length);
  $("screening-table").innerHTML = screeningTable(result.passed,columns,result.pctOf);
  $("screening-near-count").textContent = number.format(result.near.length);
  $("screening-near-table").innerHTML = screeningTable(result.near,columns,result.pctOf,{near:true});
  const count = Math.min(triageMaxPlayers,result.passed.length);
  $("screening-report").disabled = !count;
  $("screening-report").textContent = count ? "Montar relatório com " + count : "Montar relatório";
}

function applyScreeningPreset(id) {
  if (id === screeningCustomId) {
    screeningState = {...screeningState,preset:screeningCustomId,criteria:[]};
  } else {
    const keep = screeningState.maxAge;
    screeningState = {...screeningDefaultState(id),maxAge:keep};
  }
  saveScreening();
  renderScreening();
  syncRoute();
}

function screeningEdited() {
  if (screeningState.preset !== screeningCustomId) {
    const preset = screeningPresets[screeningState.preset];
    const same = preset && preset.position === screeningState.position &&
      JSON.stringify(preset.criteria) === JSON.stringify(screeningState.criteria);
    if (!same) screeningState.preset = screeningCustomId;
  }
  saveScreening();
  renderScreening();
}

function exportScreening() {
  if (!screeningResult) return;
  const columns = screeningColumns(screeningResult.active.map(item=>item.key),screeningPositionKeys(screeningState.position));
  const lines = screeningResult.passed.map(row=>[row.player.id,row.player.name,row.team.name,
    row._edition?.competition ?? base.competition,row._edition?.season ?? base.season,rankingPositionOf(row) ?? "",
    seasonAge(row) ?? "",row.minutesPlayed ?? "",
    ...columns.flatMap(key=>[csvMetric(row,key),screeningResult.pctOf(row,key) ?? ""])]);
  writeCsv("scout90-triagem.csv",["ID jogador","Jogador","Clube","Competição","Temporada","Posição","Idade","Minutos",
    ...columns.flatMap(key=>[metricLabel(key,"rate"),"Percentil · " + metricLabel(key,"rate")])],lines);
}

// ---- Relatório ----

let reportState = (()=>{
  const saved = readLocal(reportStateKey,null);
  return {base:saved?.base ?? null,keys:Array.isArray(saved?.keys) ? saved.keys.slice(0,triageMaxPlayers) : [],
    notes:saved?.notes && typeof saved.notes === "object" ? saved.notes : {},context:saved?.context ?? null};
})();

function saveReport() {
  persist(reportStateKey,reportState);
  const counter = $("report-counter");
  if (counter) counter.textContent = reportState.keys.length || "";
}

function reportRows() {
  if (reportState.base !== activeBaseId) return [];
  return reportState.keys.map(key=>rows.get(key)).filter(Boolean);
}

function addToReport(list,{replace = false,context = null} = {}) {
  if (reportState.base !== activeBaseId) reportState = {base:activeBaseId,keys:[],notes:{},context:null};
  const keys = replace ? [] : [...reportState.keys];
  for (const row of list) {
    const key = playerKey(row);
    if (!keys.includes(key)) keys.push(key);
  }
  if (keys.length > triageMaxPlayers) notice("O relatório comporta até seis jogadores. Os primeiros seis ficaram.");
  reportState.keys = keys.slice(0,triageMaxPlayers);
  if (context) reportState.context = context;
  else if (replace) reportState.context = null;
  saveReport();
}

function screeningReportContext() {
  if (!screeningResult) return null;
  const groupLabel = screeningResult.groupLabel;
  return {
    label:screeningState.preset in screeningPresets ? screeningPresets[screeningState.preset].label : "Perfil montado",
    position:screeningResult.allFallback ? "" : screeningState.position,priority:screeningResult.active.map(item=>item.key),
    // O relatório compara com o mesmo grupo da triagem: mesma posição, 450 minutos ou mais.
    minutes:screeningCohortMinutes,
    criteria:[
      ...screeningResult.active.map(item=>({label:screeningCriterionLabel(item,groupLabel),
        detail:item.status === "fallback" ? "· a base não traz " + fields[item.original][0].toLowerCase() : ""})),
      {label:"Pelo menos " + number.format(Math.max(screeningCohortMinutes,screeningState.minutes)) + " minutos na temporada"},
      ...(screeningState.maxAge ? [{label:"Até " + screeningState.maxAge + " anos na temporada"}] : [])
    ],
    notes:screeningResult.resolved.filter(item=>item.status === "missing")
      .map(item=>"Critério sem dado nesta base, que ficou de fora: " + fields[item.key][0].toLowerCase() + "."),
    funnel:{total:base.results.length,reference:screeningResult.pool,passed:screeningResult.passed.length,missing:screeningResult.missing,outside:0},
    question:screeningState.question
  };
}

function reportEntryLicensed(row) {
  return triageLicensed(triageEntryFor(row));
}

function buildReportModels() {
  const list = reportRows();
  if (!list.length) return null;
  const context = reportState.context;
  const position = context?.position ?? "";
  const minutes = context?.minutes ?? screeningCohortMinutes;
  const population = base.results.filter(row=>!hiddenPlayers.has(row.player.id))
    .map(row=>({row,entry:triageEntryFor(row),bio:athlete(row)}));
  const passedKeys = new Set((screeningResult?.passed ?? []).map(playerKey));
  const records = list.map(row=>({row,key:playerKey(row),entry:triageEntryFor(row),bio:athlete(row),
    outside:Boolean(context) && !passedKeys.has(playerKey(row))}));
  const positionTest = position ? item=>rankingPositionOf(item.row) === position : null;
  const priority = context?.priority ?? [];
  const columns = screeningPositionKeys(position || rankingPositionOf(list[0]) || "Avançado").filter(key=>key !== "appearances");
  const histories = new Map(records.map(record=>[record,typeof triageHistory === "function" ? triageHistory(record) : []]));
  const scope = [base.competition,base.season].filter(Boolean).join(" · ");
  const funnel = context?.funnel ? {...context.funnel,outside:records.filter(record=>record.outside).length} : null;
  const common = {population,question:$("report-question").value,origin:"Triagem" + (context ? " · " + context.label : ""),
    scope,mode:"rate",priority,columns,criteria:context?.criteria ?? [],funnel,position,positionTest,minutes,histories,
    notes:[...(context?.notes ?? [])]};
  const apply = model=>{
    for (const player of model.players) {
      const note = reportState.notes[player.key];
      if (note?.strength) player.reading.strength = note.strength;
      if (note?.alert) player.reading.alert = note.alert;
    }
    return model;
  };
  let club = null, internal = null;
  const licensed = records.filter(record=>triageLicensed(record.entry));
  if (licensed.length) {
    try { club = apply(triageReportModel({...common,records})); } catch { club = null; }
  }
  if (licensed.length < records.length) internal = apply(triageReportModel({...common,records,internal:true}));
  return {club,internal,records,licensed:licensed.length};
}

let reportModels = null;
let reportRenderTimer;

function renderReport() {
  if (!$("report")) return;
  if (document.activeElement !== $("report-question")) {
    $("report-question").value = reportState.context?.question ?? screeningState.question ?? "";
  }
  const list = reportRows();
  $("report-empty").hidden = Boolean(list.length);
  $("report-body").hidden = !list.length;
  if (!list.length) {
    reportModels = null;
    $("report-print").disabled = $("report-download").disabled = $("report-internal").disabled = true;
    $("report-alert").hidden = true;
    return;
  }
  reportModels = buildReportModels();
  const {club,internal,records,licensed} = reportModels;
  const shown = internal ?? club;
  const readings = new Map((internal ?? club).players.map(player=>[player.key,player.reading]));
  $("report-list").innerHTML = records.map((record,index)=>{
    const row = record.row;
    const reading = readings.get(record.key) ?? {strength:"",alert:""};
    const note = reportState.notes[record.key] ?? {};
    const age = seasonAge(row);
    return '<li class="report-item"><div class="report-item-head"><span class="n">' + (index + 1) + '</span><strong>' + h(row.player.name) + '</strong>' +
      '<span class="sub">' + h([age != null ? age + " anos" : "",row.team.name,number.format(row.minutesPlayed ?? 0) + " min"].filter(Boolean).join(" · ")) + '</span>' +
      (triageLicensed(record.entry) ? "" : '<span class="tag warn">uso interno</span>') +
      '<span class="report-item-actions"><button type="button" class="icon-btn" data-report-move="' + h(record.key) + '" data-direction="-1" aria-label="Subir ' + h(row.player.name) + '"' + (index ? "" : " disabled") + '>↑</button>' +
      '<button type="button" class="icon-btn" data-report-move="' + h(record.key) + '" data-direction="1" aria-label="Descer ' + h(row.player.name) + '"' + (index < records.length - 1 ? "" : " disabled") + '>↓</button>' +
      '<button type="button" class="icon-btn" data-report-remove="' + h(record.key) + '" aria-label="Tirar ' + h(row.player.name) + ' do relatório">✕</button></span></div>' +
      '<label class="reading good">Forte<input data-report-note="strength" data-report-key="' + h(record.key) + '" maxlength="140" value="' + h(note.strength ?? reading.strength) + '"></label>' +
      '<label class="reading weak">Alerta<input data-report-note="alert" data-report-key="' + h(record.key) + '" maxlength="140" value="' + h(note.alert ?? reading.alert) + '"></label></li>';
  }).join("");
  const missing = records.length - licensed;
  $("report-alert").hidden = !missing;
  $("report-alert-text").textContent = !missing ? "" : licensed ?
    missing + (missing === 1 ? " jogador vem" : " jogadores vêm") + " de edição de uso interno e fica" + (missing === 1 ? "" : "m") +
      " fora do PDF para clubes. O PDF usa só edições com fonte e licença declaradas." :
    "Esta shortlist vem de edição de uso interno. O PDF para clubes só aceita edições com fonte e licença declaradas, como o histórico CBF.";
  $("report-print").disabled = $("report-download").disabled = !club;
  $("report-internal").disabled = !internal;
  $("report-frame").srcdoc = triageReportBuild(shown,{preview:true});
  $("report-preview-note").textContent = internal ? "Prévia interna, com marca d'água. Não envie a clubes." : "Prévia do PDF para clubes.";
}

function downloadReport(model,name) {
  model.question = $("report-question").value;
  const url = URL.createObjectURL(new Blob([triageReportBuild(model)],{type:"text/html;charset=utf-8"}));
  const link = Object.assign(document.createElement("a"),{href:url,download:name + "-" + new Date().toISOString().slice(0,10) + ".html"});
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

if (typeof document !== "undefined" && document.getElementById("screening")) {
  $("screening-presets").addEventListener("click",event=>{
    const id = event.target.closest("[data-screening-preset]")?.dataset.screeningPreset;
    if (!id) return;
    applyScreeningPreset(id);
    $("screening-presets").querySelector('[aria-pressed="true"]')?.focus();
  });
  $("screening-position").addEventListener("change",event=>{
    screeningState.position = event.target.value;
    screeningEdited();
  });
  $("screening-question").addEventListener("input",event=>{
    screeningState.question = event.target.value;
    saveScreening();
  });
  for (const [id,keyName] of [["screening-minutes","minutes"],["screening-age","maxAge"]]) {
    $(id).addEventListener("change",event=>{
      const value = event.target.value === "" ? null : Math.max(0,Math.round(event.target.valueAsNumber));
      screeningState[keyName] = keyName === "minutes" ? (value ?? screeningCohortMinutes) : (value || null);
      saveScreening();
      renderScreening();
    });
  }
  $("screening-criteria").addEventListener("change",event=>{
    const index = event.target.dataset.criterionIndex;
    if (index == null) return;
    const value = Math.max(0,Math.min(99,Math.round(event.target.valueAsNumber || 0)));
    screeningState.criteria[Number(index)].min = value;
    screeningEdited();
    $("screening-criteria").querySelector('[data-criterion-index="' + index + '"]')?.focus();
  });
  $("screening-criteria").addEventListener("click",event=>{
    const index = event.target.closest("[data-remove-criterion]")?.dataset.removeCriterion;
    if (index == null) return;
    screeningState.criteria.splice(Number(index),1);
    screeningEdited();
    $("screening-add-metric").focus();
  });
  $("screening-add").addEventListener("click",()=>{
    const key = $("screening-add-metric").value;
    if (!key) { $("screening-add-metric").focus(); return; }
    screeningState.criteria.push({key,min:60});
    screeningEdited();
    $("screening-criteria").querySelector('[data-criterion-index="' + (screeningState.criteria.length - 1) + '"]')?.focus();
  });
  $("screening-export").addEventListener("click",exportScreening);
  $("screening-report").addEventListener("click",()=>{
    if (!screeningResult?.passed.length) return;
    addToReport(screeningResult.passed.slice(0,triageMaxPlayers),{replace:true,context:screeningReportContext()});
    setView("report");
    $("report-title").focus();
  });

  $("report-question").addEventListener("input",()=>{
    if (reportState.context) reportState.context.question = $("report-question").value;
    else screeningState.question = $("report-question").value;
    saveReport();
    clearTimeout(reportRenderTimer);
    reportRenderTimer = setTimeout(renderReport,300);
  });
  $("report-list").addEventListener("input",event=>{
    const {reportNote,reportKey} = event.target.dataset;
    if (!reportNote) return;
    reportState.notes[reportKey] = {...reportState.notes[reportKey],[reportNote]:event.target.value};
    saveReport();
    clearTimeout(reportRenderTimer);
    reportRenderTimer = setTimeout(()=>{
      if (!reportModels) return;
      reportModels = buildReportModels();
      $("report-frame").srcdoc = triageReportBuild(reportModels.internal ?? reportModels.club,{preview:true});
    },400);
  });
  $("report-list").addEventListener("click",event=>{
    const move = event.target.closest("[data-report-move]");
    const remove = event.target.closest("[data-report-remove]");
    if (move) {
      const keys = reportState.keys;
      const from = keys.indexOf(move.dataset.reportMove);
      const to = from + Number(move.dataset.direction);
      if (from < 0 || to < 0 || to >= keys.length) return;
      [keys[from],keys[to]] = [keys[to],keys[from]];
      saveReport();
      renderReport();
      $("report-list").querySelector('[data-report-move="' + CSS.escape(move.dataset.reportMove) + '"][data-direction="' + move.dataset.direction + '"]:not([disabled])')?.focus();
    }
    if (remove) {
      reportState.keys = reportState.keys.filter(key=>key !== remove.dataset.reportRemove);
      delete reportState.notes[remove.dataset.reportRemove];
      saveReport();
      renderReport();
      ($("report-list").querySelector("button") ?? $("report-title")).focus();
    }
  });
  $("report-print").addEventListener("click",()=>{
    if (!reportModels?.club) return;
    reportModels.club.question = $("report-question").value;
    const frame = $("report-frame");
    frame.srcdoc = triageReportBuild(reportModels.club,{preview:true});
    frame.addEventListener("load",()=>{ frame.contentWindow?.focus(); frame.contentWindow?.print(); },{once:true});
  });
  $("report-download").addEventListener("click",()=>{ if (reportModels?.club) downloadReport(reportModels.club,"scout90-triagem"); });
  $("report-internal").addEventListener("click",()=>{ if (reportModels?.internal) downloadReport(reportModels.internal,"scout90-triagem-interna"); });
  saveReport();
}
