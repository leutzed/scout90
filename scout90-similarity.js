"use strict";

const similarityProfiles = {
  overview:{label:"Equilibrado",metrics:["nonPen","assists","key","dribbles","finalThird","tackles","intercept","duelsPct"]},
  finishing:{label:"Finalização",metrics:["nonPen","xg","shots","shotAccuracy","bigMiss","assists","key"]},
  creation:{label:"Criação",metrics:["key","chances","assists","finalThird","oppHalf","passPct","dribbles"]},
  wings:{label:"Jogo pelos lados",metrics:["cross","crossPct","dribbles","chances","key","finalThird","tackles"]},
  recovery:{label:"Defesa",metrics:["tackles","intercept","clearances","blocks","aerial","aerialPct","passPct"]},
  aerial:{label:"Defesa aérea",metrics:["aerial","aerialPct","clearances","intercept","ground","duelsPct"]},
  goalkeeper:{label:"Goleiros",metrics:["saves","inside","saveRate","claims","punches","passPct","longBalls","cleanRate"]}
};
const manualPositionGroups = {
  Goleiro:"G",Zagueiro:"D",Lateral:"D",Volante:"M","Box-to-Box":"M",Armador:"M",Ponta:"F",Avançado:"F"
};
const positionLabels = {G:"Goleiro",D:"Defesa",M:"Meio-campo",F:"Ataque"};
let similarityReference = "";
let similarityComparison;
let similarityRecords = [];

function similarityPosition(row,bio = athlete(row)) {
  const manual = manualPositionGroups[scout(row).position];
  if (manual) return manual;
  const group = bio.position?.toUpperCase();
  if (["GK","G"].includes(group) || bio.positionsDetailed?.includes("GK") || (!group && row.saves > 0)) return "G";
  return Object.hasOwn(positionLabels,group) ? group : null;
}

function searchBound(values,value,inclusive) {
  let left = 0;
  let right = values.length;
  while (left < right) {
    const middle = Math.floor((left + right) / 2);
    if (values[middle] < value || (inclusive && values[middle] === value)) left = middle + 1;
    else right = middle;
  }
  return left;
}

function percentile(values,value) {
  const below = searchBound(values,value,false);
  const through = searchBound(values,value,true);
  return (below + through - 1) / (2*(values.length - 1));
}

function similarityRanking(reference,candidates,metricKeys) {
  const axes = metricKeys.flatMap(key=>{
    const target = measurement(reference,key,"rate");
    if (!Number.isFinite(target)) return [];
    const values = candidates.map(row=>measurement(row,key,"rate")).filter(Number.isFinite);
    if (values.length < 2) return [];
    values.push(target);
    values.sort((a,b)=>a-b);
    if (values[0] === values.at(-1)) return [];
    return [{key,values,target:percentile(values,target)}];
  });
  const minimum = Math.max(3,Math.ceil(axes.length*.75));
  if (axes.length < minimum) return {axes,results:[]};

  const bestByPlayer = new Map();
  for (const row of candidates) {
    let squared = 0;
    let shared = 0;
    for (const {key,values,target} of axes) {
      const value = measurement(row,key,"rate");
      if (!Number.isFinite(value)) continue;
      const difference = percentile(values,value) - target;
      squared += difference*difference;
      shared++;
    }
    if (shared < minimum) continue;
    const score = 100*(1-Math.sqrt(squared/shared))*(shared/axes.length);
    const prior = bestByPlayer.get(row.player.id);
    if (!prior || score > prior.score || (score === prior.score && row.minutesPlayed > prior.row.minutesPlayed)) {
      bestByPlayer.set(row.player.id,{row,shared,score});
    }
  }
  const results = [...bestByPlayer.values()].sort((a,b)=>b.score-a.score ||
    b.shared-a.shared || b.row.minutesPlayed-a.row.minutesPlayed || a.row.player.name.localeCompare(b.row.player.name,"pt-BR"));
  return {axes,results};
}

function similarityRecordPosition(record) {
  return similarityPosition(record.row,{...record.bio,...storedProfiles.get(record.row.player.id)});
}

function similarityLabel({row,entry}) {
  return row.player.name + " · " + row.team.name + " · " + globalEntryLabel(entry);
}

function similarityPlayerButton(record) {
  return flag(globalBiography(record).nationality) + '<button type="button" class="player" data-similar-detail="' +
    h(record.key) + '">' + h(record.row.player.name) + '</button>';
}

function similaritySearchTokens(value) {
  return normalized(value).match(/[a-z0-9]+/g) ?? [];
}

function similarityMatches(record,tokens) {
  const label = normalized(similarityLabel(record) + " " + record.row.player.id);
  return tokens.every(token=>label.includes(token));
}

function renderSimilarityChoices() {
  if (globalLoading) return;
  const tokens = similaritySearchTokens($("similar-search").value);
  const matches = tokens.length ? similarityRecords.filter(record=>similarityMatches(record,tokens))
    .sort((a,b)=>globalSort.compare(similarityLabel(a),similarityLabel(b))) : [];
  const options = matches.slice(0,100);
  const reference = globalByKey.get(similarityReference);
  if (reference && similarityRecords.includes(reference) && !options.includes(reference)) options.unshift(reference);
  globalOptionList("similar-player",[["",tokens.length ? "Escolha um recorte" : "Busque um jogador acima"],
    ...options.map(record=>[record.key,similarityLabel(record)])]);
  $("similar-player").value = options.includes(reference) ? similarityReference : "";
  $("similar-player").disabled = !options.length;
  $("similar-search-status").textContent = "A busca inclui todas as ligas e temporadas do catálogo." +
    (tokens.length && !matches.length ? " Nenhum jogador encontrado." : matches.length > 100 ? " Refine a busca para ver mais resultados." : "");
}

function similarityLeagueRegions() {
  return {...leagueContinents,europe:{...leagueContinents.europe,countries:[...leagueContinents.europe.countries,"gb"]},
    "north-america":{label:"América do Norte e Central",countries:"ca cr cu do gt hn ht jm mx ni pa sv tt us".split(" ")},
    asia:{label:"Ásia",countries:"ae bh cn hk id in iq ir jo jp kr kw kz lb my om ph qa sa sg th uz vn".split(" ")},
    africa:{label:"África",countries:"ao cm dz eg gh ke ma ng sn tn tz za".split(" ")},
    oceania:{label:"Oceania",countries:"au fj nz pg sb vu".split(" ")}};
}

function similarityCompetitionRegion(entry,countriesByCompetition,regions) {
  const country = profileCountry(entry.country) || countriesByCompetition.get(baseLabelKey(entry.competition));
  if (!country) return "unknown";
  return Object.keys(regions).find(key=>regions[key].countries.includes(country)) || "other";
}

function similarityMarketMatch(candidate,nationality,region) {
  return (!nationality || candidate.nationality === nationality) && (!region || candidate.region === region);
}

function similarityMarket(records) {
  const regions = similarityLeagueRegions();
  const entries = new Map();
  const countriesByCompetition = new Map();
  for (const entry of globalInputs) {
    const country = profileCountry(entry.country);
    if (country) countriesByCompetition.set(baseLabelKey(entry.competition),country);
  }
  const markets = new Map();
  const nationalities = new Set(), competitionRegions = new Set();
  for (const record of records) {
    const entry = record.entry;
    if (!entries.has(entry)) entries.set(entry,similarityCompetitionRegion(entry,countriesByCompetition,regions));
    const nationality = profileCountry(globalBiography(record).nationality) || "unknown";
    const region = entries.get(entry);
    nationalities.add(nationality);
    competitionRegions.add(region);
    markets.set(record,{nationality,region});
  }
  const nationalOptions = [...nationalities].filter(code=>code !== "unknown").map(code=>[code,countryName(code)])
    .sort((a,b)=>globalSort.compare(a[1],b[1]));
  if (nationalities.has("unknown")) nationalOptions.push(["unknown","Sem informação"]);
  const regionOptions = Object.entries(regions).filter(([key])=>competitionRegions.has(key)).map(([key,{label}])=>[key,label]);
  if (competitionRegions.has("other")) regionOptions.push(["other","Outras regiões"]);
  if (competitionRegions.has("unknown")) regionOptions.push(["unknown","Sem região identificada"]);
  const nationality = globalOptionList("similar-nationality",[["","Todas"],...nationalOptions]);
  const region = globalOptionList("similar-region",[["","Todas"],...regionOptions]);
  return {markets,nationality,region};
}

function renderSimilarity() {
  refreshGlobalIndexes();
  $("similar-reference").hidden = true;
  $("similar-metrics").textContent = "";
  $("similar-chart").innerHTML = "";
  $("similar-breakdown").hidden = true;
  $("similar-retry").hidden = globalLoading || !globalFailed.length;
  const samePosition = $("similar-position");
  for (const id of ["similar-nationality","similar-region"]) $(id).disabled = globalLoading;
  if (globalLoading) {
    $("similar-player").disabled = true;
    samePosition.disabled = true;
    $("similar-message").textContent = "Carregando os índices das ligas…";
    return;
  }
  const hiddenByBase = new Map();
  similarityRecords = globalRecords.filter(record=>!globalRecordHidden(record,hiddenByBase));
  const record = globalByKey.get(similarityReference);
  const reference = record && similarityRecords.includes(record) ? record : null;
  renderSimilarityChoices();
  const {markets,nationality,region} = similarityMarket(similarityRecords);
  $("similar-reference").hidden = !reference;
  const group = reference && similarityRecordPosition(reference);
  samePosition.disabled = !group;
  $("similar-position-label").textContent = group ? "Mesmo grupo de posição · " + positionLabels[group] : "Mesmo grupo de posição";
  const unavailable = globalFailed.length ? " " + number.format(globalFailed.length) + " bases indisponíveis." : "";
  if (!reference) {
    $("similar-message").textContent = "Escolha o jogador de referência para ver os mais próximos." + unavailable;
    return;
  }
  const activeRow = reference.entry.id === activeBaseId && rows.get(playerKey(reference.row));
  $("similar-reference").innerHTML = '<div class="similar-reference">' + portrait(activeRow || reference.row) + '<div><strong>' +
    similarityPlayerButton(reference) + '</strong><span class="sub">' + h(reference.row.team.name + " · " + globalEntryLabel(reference.entry)) +
    ' · ' + number.format(reference.row.minutesPlayed) + ' min</span></div></div>';
  const minimum = Math.max(0,$("similar-minutes").valueAsNumber || 0);
  const lens = $("similar-profile").value;
  const pool = similarityRecords.filter(candidate=>{
    if (candidate.row.player.id === reference.row.player.id || candidate.row.minutesPlayed < minimum) return false;
    if (!similarityMarketMatch(markets.get(candidate),nationality,region)) return false;
    const position = similarityRecordPosition(candidate);
    return (!(group && samePosition.checked) || position === group) && (position === "G") === (lens === "goalkeeper");
  });
  const poolByRow = new Map(pool.map(candidate=>[candidate.row,candidate]));
  const {axes,results} = similarityRanking(reference.row,[...poolByRow.keys()],similarityProfiles[lens].metrics);
  if (!results.length) {
    $("similar-message").textContent = (pool.length ? "A amostra não tem métricas suficientes em comum para este perfil." :
      "Nenhum candidato atende a estes filtros.") + unavailable;
    return;
  }
  const top = results.slice(0,10);
  $("similar-message").textContent = "Exibindo " + top.length + " de " + number.format(results.length) + " jogadores com dados suficientes." + unavailable;
  $("similar-metrics").textContent = "Métricas usadas: " + axes.map(axis=>metricLabel(axis.key,"rate")).join(", ") + ".";
  $("similar-chart").innerHTML = top.map(({row,shared,score},index)=>{
    const candidate = poolByRow.get(row);
    return '<li class="similar-result"><span class="similar-rank">' + (index+1) + '</span><div class="similar-person">' +
      similarityPlayerButton(candidate) + '<span class="sub">' + h(row.team.name + " · " + globalEntryLabel(candidate.entry)) + ' · ' +
      number.format(row.minutesPlayed) + ' min</span></div><div class="similar-score"><div class="similar-track" aria-hidden="true"><span style="--score:' +
      Math.max(0,score).toFixed(2) + '%"></span></div><span class="sub">' + shared + '/' + axes.length +
      ' métricas</span></div><strong class="similar-value">' + decimal.format(score) + '<small>/100</small></strong>' +
      '<div class="similar-actions"><button type="button" class="btn" data-similar-radar-for="' + h(candidate.key) +
      '" aria-label="Ver radar com ' + h(row.player.name) + '">Radar</button>' +
      '<button type="button" class="btn" data-similar-compare="' + h(candidate.key) +
      '" aria-label="Comparar com ' + h(row.player.name) + '">Comparar</button></div></li>';
  }).join("");
  const candidates = top.map(({row,score})=>({...poolByRow.get(row),visualSimilarityScore:score}));
  if (similarityComparison?.reference.key !== reference.key) $("similar-candidate").value = "";
  similarityComparison = {reference,axes,candidates,minimum,lens,poolCount:pool.length,
    nationality:$("similar-nationality").selectedOptions[0]?.textContent || "Todas",
    region:$("similar-region").selectedOptions[0]?.textContent || "Todas",
    sameGroup:group && samePosition.checked ? "Mesmo grupo de posição: " + positionLabels[group] : ""};
  globalOptionList("similar-candidate",candidates.map(candidate=>[candidate.key,similarityLabel(candidate)]));
  $("similar-breakdown").hidden = false;
  renderSimilarityBreakdown();
}

function similarityComparisonMetrics(reference,candidate,axes) {
  return axes.map(({key,values,target})=>{
    const actual = measurement(candidate,key,"rate");
    return {key,label:metricLabel(key,"rate"),sample:values.length,reference:target,
      candidate:Number.isFinite(actual) ? percentile(values,actual) : null,
      referenceValue:measurement(reference,key,"rate"),candidateValue:actual};
  });
}

function renderSimilarityBreakdown() {
  const {reference:ref,axes,candidates} = similarityComparison;
  const chosen = candidates.find(item=>item.key === $("similar-candidate").value);
  if (!chosen) return;
  const metrics = similarityComparisonMetrics(ref.row,chosen.row,axes);
  $("similar-radar-mode-label").hidden = axes.length <= 6;
  $("similar-radar").innerHTML = similarityRadarMarkup(metrics,$("similar-radar-mode").value === "all");
  const marker = (record, style) => '<span class="similar-key ' + style + '">' + h(similarityLabel(record)) + '</span>';
  $("similar-legend").innerHTML = '<p class="similar-keys">' + marker(ref,"reference") + marker(chosen,"candidate") + '</p>';
  const details = metrics.map(({key,label,sample,reference,candidate,referenceValue,candidateValue})=>{
    const a = Math.round(reference * 100);
    const b = candidate === null ? null : Math.round(candidate * 100);
    const line = b === null ? "" : '<i class="similar-gap" style="left:' + Math.min(a,b) +
      '%;width:' + Math.abs(a-b) + '%"></i><i class="similar-point candidate" style="left:' + b + '%"></i>';
    return '<li><div><strong>' + h(label) + '</strong><small>n=' + sample +
      '</small></div><div class="similar-axis" aria-hidden="true">' + line +
      '<i class="similar-point reference" style="left:' + a + '%"></i></div><div><span>' +
      h(formatted(referenceValue,key,"rate")) + ' · P' + a + '</span><span>' +
      (b === null ? "Sem dado" : h(formatted(candidateValue,key,"rate")) + ' · P' + b) + '</span></div></li>';
  }).join("");
  $("similar-dumbbell").innerHTML = '<div class="similar-ticks" aria-hidden="true">' +
    '<span>P0</span><span>P25</span><span>P50</span><span>P75</span><span>P100</span></div>' +
    '<ul class="similar-axes" aria-label="Valores e percentis na ordem da legenda">' + details + '</ul>';
}

function startSimilarity(row) {
  if (!row || hiddenPlayers.has(row.player.id)) return;
  similarityReference = globalRecordKey(row._edition ?? base,row);
  $("similar-search").value = "";
  $("similar-position").checked = false;
  const group = similarityPosition(row);
  const lens = profiles[profile].lens || profile;
  $("similar-profile").value = group === "G" ? "goalkeeper" :
    Object.hasOwn(similarityProfiles,lens) && lens !== "goalkeeper" ? lens : "overview";
  $("player-dialog").close();
  setView("similar");
  $("similar-title").focus();
}

$("similar-profile").innerHTML = Object.entries(similarityProfiles)
  .map(([key,value])=>'<option value="' + key + '">' + h(value.label) + '</option>').join("");
$("similar-player").addEventListener("change",event=>{
  similarityReference = event.target.value;
  const record = globalByKey.get(similarityReference);
  if (record) {
    if (similarityRecordPosition(record) === "G") $("similar-profile").value = "goalkeeper";
    else if ($("similar-profile").value === "goalkeeper") $("similar-profile").value = "overview";
  }
  renderSimilarity();
});
$("similar-search").addEventListener("input",renderSimilarityChoices);
for (const id of ["similar-profile","similar-minutes","similar-position","similar-nationality","similar-region"]) $(id).addEventListener("input",renderSimilarity);
$("similar-candidate").addEventListener("change",renderSimilarityBreakdown);
$("similar-radar-mode").addEventListener("change",renderSimilarityBreakdown);
$("similar-retry").addEventListener("click",()=>retryGlobalIndexes());
$("visual-similar-report").addEventListener("click",()=>openSimilarVisualReport());

$("similar").addEventListener("click",event=>{
  const radar = event.target.closest("[data-similar-radar-for]")?.dataset.similarRadarFor;
  if (radar && similarityComparison?.candidates.some(item=>item.key === radar)) {
    $("similar-candidate").value = radar;
    renderSimilarityBreakdown();
    $("similar-candidate").focus({preventScroll:true});
    $("similar-breakdown").scrollIntoView({block:"start"});
    return;
  }
  const detail = event.target.closest("[data-similar-detail]")?.dataset.similarDetail;
  if (detail) showGlobalDetail(detail,true);
  const candidate = globalByKey.get(event.target.closest("[data-similar-compare]")?.dataset.similarCompare);
  const reference = globalByKey.get(similarityReference);
  if (!candidate || !reference || globalLoading) return;
  const lens = $("similar-profile").value;
  if (candidate.entry.id !== activeBaseId || reference.entry.id !== activeBaseId) {
    showGlobalComparison([reference,candidate],similarityProfiles[lens].metrics[0]);
    return;
  }
  const referenceKey = playerKey(reference.row);
  const candidateKey = playerKey(candidate.row);
  selection = [referenceKey,candidateKey,...selection.filter(key=>key !== candidateKey && key !== referenceKey)].slice(0,4);
  if (profile !== lens) selectProfile(lens);
  setView("compare");
  $("compare").querySelector("h2").focus();
});
