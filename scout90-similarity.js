"use strict";

const similarityProfiles = {
  overview:{label:"Equilibrado",metrics:["nonPen","assists","key","dribbles","finalThird","tackles","intercept","duelsPct"]},
  finishing:{label:"Finalização",metrics:["nonPen","xg","shots","shotAccuracy","bigMiss","assists","key"]},
  creation:{label:"Criação",metrics:["key","chances","assists","finalThird","oppHalf","passPct","dribbles"]},
  wings:{label:"Jogo pelos lados",metrics:["cross","crossPct","dribbles","chances","key","finalThird","tackles"]},
  recovery:{label:"Defesa",metrics:["tackles","intercept","clearances","outfielderBlocks","aerial","aerialPct","passPct"]},
  aerial:{label:"Defesa aérea",metrics:["aerial","aerialPct","clearances","intercept","ground","duelsPct"]},
  goalkeeper:{label:"Goleiros",metrics:["saves","inside","saveRate","claims","punches","passPct","longBalls","cleanRate"]}
};
const manualPositionGroups = {
  Goleiro:"G",Zagueiro:"D",Lateral:"D",Volante:"M","Box-to-Box":"M",Armador:"M",Ponta:"F",Avançado:"F"
};
const positionLabels = {G:"Goleiro",D:"Defesa",M:"Meio-campo",F:"Ataque"};
// Posições detalhadas da ficha. Manual e códigos da fonte usam os mesmos nomes de posição do resto do painel.
const similarityRoles = {
  Goleiro:{label:"Goleiro",groups:["G"],lens:"goalkeeper",codes:["GK","G"]},
  Zagueiro:{label:"Zagueiro",groups:["D"],lens:"recovery",codes:["DC","CB"]},
  Lateral:{label:"Lateral",groups:["D"],lens:"wings",codes:["DL","DR","LB","RB","LWB","RWB","WB","FB"]},
  Volante:{label:"Volante",groups:["M"],lens:"recovery",codes:["DM","CDM"]},
  "Box-to-Box":{label:"Meia central",groups:["M"],lens:"overview",codes:["MC","CM"]},
  Armador:{label:"Armador",groups:["M"],lens:"creation",codes:["AM","CAM","AMC"]},
  Ponta:{label:"Ponta",groups:["M","F"],lens:"wings",codes:["LW","RW","W","ML","MR","LM","RM"]},
  Avançado:{label:"Centroavante",groups:["F"],lens:"finishing",codes:["ST","CF"]}
};
const similarityGroupLenses = {G:"goalkeeper",D:"recovery",M:"overview",F:"finishing"};
const similarityStoreKey = "scout90.similarity.v1";
const similarityMaxMetrics = 12;
let similarityReference = "";
let similarityPrepared = "";
let similarityMode = "profile";
let similarityChosen = null;
let similarityComparison;
let similarityRecords = [];
let similarityFullRows = new WeakMap();
let similarityFullLoad = null;

function similarityPosition(row,bio = athlete(row)) {
  const manual = manualPositionGroups[scout(row).position];
  if (manual) return manual;
  const group = bio.position?.toUpperCase();
  if (["GK","G"].includes(group) || bio.positionsDetailed?.includes("GK") || (!group && row.saves > 0)) return "G";
  return Object.hasOwn(positionLabels,group) ? group : null;
}

// Todas as posições detalhadas do jogador, com a principal primeiro. Vazio quando a base só traz o grupo amplo.
function similarityRolesOf(row,bio) {
  const manual = scout(row).position;
  if (Object.hasOwn(similarityRoles,manual ?? "")) return [manual];
  if (similarityPosition(row,bio) === "G") return ["Goleiro"];
  return [...new Set((bio.positionsDetailed ?? []).map(code=>Object.keys(similarityRoles)
    .find(role=>similarityRoles[role].codes.includes(String(code).toUpperCase()))).filter(Boolean))];
}

function similarityPlace(record) {
  const bio = {...record.bio,...storedProfiles.get(record.row.player.id)};
  return {group:similarityPosition(record.row,bio),roles:similarityRolesOf(record.row,bio)};
}

function similarityPlaceLabel({group,roles}) {
  return roles.length ? roles.map(role=>similarityRoles[role].label).join(" / ") : group ? positionLabels[group] : "Sem posição";
}

// O alvo é uma posição detalhada, um grupo ("group:M") ou vazio, para qualquer posição.
function similarityPositionFit(target,{group,roles}) {
  if (!target) return "match";
  if (!group && !roles.length) return "unknown";
  if (target.startsWith("group:")) return group === target.slice(6) ? "match" : "other";
  if (roles.includes(target)) return "match";
  return !roles.length && similarityRoles[target].groups.includes(group) ? "broad" : "other";
}

function similarityDefaultTarget({group,roles}) {
  return roles[0] ?? (group ? "group:" + group : "");
}

function similaritySuggestedLens({group,roles}) {
  return roles.length ? similarityRoles[roles[0]].lens : similarityGroupLenses[group] ?? "overview";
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
  if (axes.length < minimum) return {axes,results:[],short:0};

  const bestByPlayer = new Map();
  let short = 0;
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
    if (shared < minimum) {
      short++;
      continue;
    }
    const score = 100*(1-Math.sqrt(squared/shared))*(shared/axes.length);
    const prior = bestByPlayer.get(row.player.id);
    if (!prior || score > prior.score || (score === prior.score && row.minutesPlayed > prior.row.minutesPlayed)) {
      bestByPlayer.set(row.player.id,{row,shared,score});
    }
  }
  const results = [...bestByPlayer.values()].sort((a,b)=>b.score-a.score ||
    b.shared-a.shared || b.row.minutesPlayed-a.row.minutesPlayed || a.row.player.name.localeCompare(b.row.player.name,"pt-BR"));
  return {axes,results,short};
}

// ---- Métricas escolhidas ----

// Totais que só crescem com os minutos ficam de fora: a comparação usa taxas, médias e valores por 90.
function similarityMetricGroups(keeper) {
  return Object.entries(postCardGroups).filter(([group])=>keeper || group !== "Goleiro")
    .map(([group,keys])=>[group,keys.filter(key=>fields[key][1] !== "count" && key !== "equivalentGames")]).filter(([,keys])=>keys.length);
}

function similarityCustomMetrics(value,keeper) {
  const allowed = new Set(similarityMetricGroups(keeper).flatMap(([,keys])=>keys));
  return [...new Set(Array.isArray(value) ? value : [])].filter(key=>allowed.has(key)).slice(0,similarityMaxMetrics);
}

function similarityLoadChoice() {
  if (similarityChosen) return;
  const saved = readLocal(similarityStoreKey,{}) ?? {};
  similarityMode = saved.mode === "custom" ? "custom" : "profile";
  similarityChosen = {field:Array.isArray(saved.field) ? similarityCustomMetrics(saved.field,false) : null,
    keeper:Array.isArray(saved.keeper) ? similarityCustomMetrics(saved.keeper,true) : null};
}

const similarityKeeperLens = () => $("similar-profile").value === "goalkeeper";

// Goleiros e jogadores de linha guardam seleções separadas. Sem escolha salva, começa pelas métricas do perfil.
function similarityMetricKeys() {
  const preset = similarityProfiles[$("similar-profile").value].metrics;
  return similarityMode === "custom" ? similarityChosen[similarityKeeperLens() ? "keeper" : "field"] ?? preset : preset;
}

function changeSimilarityMetrics(keys) {
  similarityChosen[similarityKeeperLens() ? "keeper" : "field"] = keys;
  persist(similarityStoreKey,{mode:similarityMode,...similarityChosen});
  renderSimilarity();
}

// O índice de busca traz só parte das estatísticas. A escolha livre usa as linhas completas de cada edição.
function similarityFullReady() {
  const pending = globalInputs.filter(entry=>!similarityFullRows.has(entry));
  if (!pending.length) return true;
  similarityFullLoad ??= (async()=>{
    for (let i = 0; i < pending.length; i += 4) {
      await Promise.all(pending.slice(i,i+4).map(async entry=>{
        let lines = null;
        try { lines = new Map((await editionRows(entry)).map(row=>[globalRecordKey(entry,row),row])); }
        catch { /* A edição fica com as métricas do índice e a tela avisa. */ }
        similarityFullRows.set(entry,lines);
      }));
    }
  })().finally(()=>{
    similarityFullLoad = null;
    if (view === "similar") renderSimilarity();
  });
  return false;
}

function similarityWithFullRow(record) {
  const row = similarityFullRows.get(record.entry)?.get(record.key);
  return row ? {...record,row} : record;
}

function similarityShortLabel(key) {
  return similarityRadarShortLabels[key] || metricLabel(key,"rate").replace("/90","");
}

function renderSimilarityMetrics(reference,ready) {
  const custom = similarityMode === "custom";
  const keys = similarityMetricKeys();
  const hasData = key=>!reference || !ready || Number.isFinite(measurement(reference.row,key,"rate"));
  for (const button of $("similar-mode").querySelectorAll("button")) button.setAttribute("aria-pressed",String(button.dataset.mode === similarityMode));
  $("similar-profile-label").hidden = custom;
  $("similar-custom").hidden = !custom;
  $("similar-metrics").innerHTML = keys.map(key=>{
    const name = h(similarityShortLabel(key));
    const note = hasData(key) ? "" : ' <small>sem dado do jogador</small>';
    return '<li class="chip-static' + (note ? " warn" : "") + '"><span title="' + h(metricLabel(key,"rate")) + '">' + name + note + '</span>' +
      (custom ? '<button type="button" data-similar-remove="' + h(key) + '" aria-label="Tirar ' + name + '">×</button>' : "") + '</li>';
  }).join("");
  if (!custom) return;
  const chosen = new Set(keys);
  $("similar-metric-add").innerHTML = '<option value="">Escolha uma métrica</option>' + similarityMetricGroups(similarityKeeperLens()).map(([group,list])=>{
    const options = list.filter(key=>!chosen.has(key) && hasData(key));
    return options.length ? '<optgroup label="' + h(group) + '">' + options.map(key=>'<option value="' + key + '">' + h(metricLabel(key,"rate")) + '</option>').join("") + '</optgroup>' : "";
  }).join("");
  const full = keys.length >= similarityMaxMetrics;
  $("similar-metric-add").disabled = full || !ready;
  $("similar-metric-limit").textContent = keys.length + " de " + similarityMaxMetrics +
    (full ? ". Tire uma para trocar." : keys.length < 3 ? ". Escolha ao menos 3." : ". Todas têm o mesmo peso.");
}

function renderSimilarityPositions(place) {
  if (!place) similarityPrepared = "";
  const select = $("similar-position");
  select.disabled = !place || place.group === "G";
  const own = place && similarityDefaultTarget(place);
  const roles = Object.entries(similarityRoles).filter(([role])=>(place?.group === "G") === (role === "Goleiro"));
  const mark = value=>value === own ? " (a do jogador)" : "";
  const groups = place?.group === "G" ? [] : ["D","M","F"].map(group=>["group:" + group,"Grupo amplo: " + positionLabels[group] + mark("group:" + group)]);
  const options = !place ? [["","Escolha o jogador"]] : [...roles.map(([role,{label}])=>[role,label + mark(role)]),...groups,
    ...(place.group === "G" ? [] : [["","Qualquer posição"]])];
  globalOptionList("similar-position",options,own ?? "");
  const target = select.value;
  $("similar-broad-label").hidden = !place || !target || target.startsWith("group:") || target === "Goleiro";
  for (const option of $("similar-profile").options) option.disabled = Boolean(place) && (option.value === "goalkeeper") !== (place.group === "G");
  $("similar-suggestion").textContent = !place || similarityMode === "custom" ? "" :
    !place.group && !place.roles.length ? "Sem posição na base. Escolha o perfil que faz sentido para o jogador." :
    similaritySuggestedLens(place) === $("similar-profile").value ? "Perfil sugerido para " + similarityPlaceLabel({...place,roles:place.roles.slice(0,1)}).toLowerCase() + "." :
    "O sugerido para " + similarityPlaceLabel({...place,roles:place.roles.slice(0,1)}).toLowerCase() + " é " + similarityProfiles[similaritySuggestedLens(place)].label + ".";
}

// Uma nova referência traz a posição e o perfil dela. Depois disso valem as escolhas feitas na tela.
function prepareSimilarityReference(reference,place) {
  if (!reference || similarityPrepared === reference.key) return;
  similarityPrepared = reference.key;
  $("similar-profile").value = similaritySuggestedLens(place);
  renderSimilarityPositions(place);
  $("similar-position").value = similarityDefaultTarget(place);
}

// Conta cada registro uma vez, pelo primeiro motivo que o tira da comparação.
function similarityPool(records,{reference,keeper,target,broad,minimum,inMarket}) {
  const out = {minutes:0,market:0,unknown:0,other:0,broad:0};
  const pool = [];
  for (const record of records) {
    if (record.row.player.id === reference.row.player.id) continue;
    if (record.row.minutesPlayed < minimum) { out.minutes++; continue; }
    if (!inMarket(record)) { out.market++; continue; }
    const place = similarityPlace(record);
    if ((place.group === "G") !== keeper) { out.other++; continue; }
    const fit = similarityPositionFit(target,place);
    if (fit === "unknown" || fit === "other") { out[fit]++; continue; }
    if (fit === "broad" && !broad) { out.broad++; continue; }
    pool.push({record,place,broad:fit === "broad"});
  }
  return {pool,out};
}

function similarityExcludedText(out,minimum) {
  const parts = [[out.minutes,"com menos de " + number.format(minimum) + " min"],[out.market,"fora do mercado escolhido"],
    [out.other,"de outra posição"],[out.unknown,"sem posição na base"],[out.broad,"só com posição ampla"],[out.short,"sem métricas suficientes"]]
    .filter(([count])=>count);
  return parts.length ? "Registros que ficaram de fora: " + parts.map(([count,text])=>number.format(count) + " " + text).join(", ") + "." : "";
}

// Resume em uma linha onde o candidato mais se aproxima e onde mais se afasta da referência.
function similarityReasons(metrics) {
  const list = metrics.filter(item=>item.candidate !== null)
    .map(item=>({...item,gap:Math.abs(item.candidate-item.reference)})).sort((a,b)=>a.gap-b.gap);
  const far = list.at(-1);
  const p = value=>"P" + Math.round(value*100);
  return {near:list.slice(0,2).map(item=>similarityShortLabel(item.key)),
    far:far && far.gap >= .05 ? similarityShortLabel(far.key) + ", " + (far.candidate > far.reference ? "acima" : "abaixo") +
      " (" + p(far.candidate) + " contra " + p(far.reference) + ")" : ""};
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
  similarityLoadChoice();
  refreshGlobalIndexes();
  $("similar-excluded").textContent = "";
  $("similar-reference").hidden = true;
  $("similar-chart").innerHTML = "";
  $("similar-breakdown").hidden = true;
  $("similar-retry").hidden = globalLoading || !globalFailed.length;
  for (const id of ["similar-nationality","similar-region"]) $(id).disabled = globalLoading;
  if (globalLoading) {
    $("similar-player").disabled = true;
    renderSimilarityPositions(null);
    renderSimilarityMetrics(null,false);
    $("similar-message").textContent = "Carregando os índices das ligas…";
    return;
  }
  const hiddenByBase = new Map();
  similarityRecords = globalRecords.filter(record=>!globalRecordHidden(record,hiddenByBase));
  const record = globalByKey.get(similarityReference);
  const found = record && similarityRecords.includes(record) ? record : null;
  renderSimilarityChoices();
  const {markets,nationality,region} = similarityMarket(similarityRecords);
  const place = found && similarityPlace(found);
  prepareSimilarityReference(found,place);
  renderSimilarityPositions(place);
  const custom = similarityMode === "custom";
  const ready = !custom || similarityFullReady();
  const reference = found && custom && ready ? similarityWithFullRow(found) : found;
  $("similar-reference").hidden = !reference;
  renderSimilarityMetrics(reference,ready);
  const incomplete = custom && ready ? globalInputs.filter(entry=>!similarityFullRows.get(entry)).length : 0;
  const unavailable = (globalFailed.length ? " " + number.format(globalFailed.length) + " bases indisponíveis." : "") +
    (incomplete ? " " + number.format(incomplete) + " bases sem as estatísticas completas." : "");
  if (!reference) {
    $("similar-message").textContent = "Escolha o jogador de referência para ver os mais próximos." + unavailable;
    return;
  }
  const activeRow = reference.entry.id === activeBaseId && rows.get(playerKey(found.row));
  $("similar-reference").innerHTML = '<div class="similar-reference">' + portrait(activeRow || reference.row) + '<div><strong>' +
    similarityPlayerButton(reference) + '</strong><span class="sub">' + h(reference.row.team.name + " · " + globalEntryLabel(reference.entry)) +
    ' · ' + number.format(reference.row.minutesPlayed) + ' min · ' + h(similarityPlaceLabel(place)) + '</span></div></div>';
  if (!ready) {
    $("similar-message").textContent = "Carregando as estatísticas completas das ligas…";
    return;
  }
  const minimum = Math.max(0,$("similar-minutes").valueAsNumber || 0);
  const lens = $("similar-profile").value;
  const target = $("similar-position").value;
  const keys = similarityMetricKeys();
  const {pool,out} = similarityPool(similarityRecords,{reference,keeper:place.group === "G",target,broad:$("similar-broad").checked,minimum,
    inMarket:candidate=>similarityMarketMatch(markets.get(candidate),nationality,region)});
  const poolByRow = new Map(pool.map(item=>{
    const candidate = custom ? similarityWithFullRow(item.record) : item.record;
    return [candidate.row,{...candidate,place:item.place,broad:item.broad}];
  }));
  const {axes,results,short} = similarityRanking(reference.row,[...poolByRow.keys()],keys);
  $("similar-excluded").textContent = similarityExcludedText({...out,short},minimum);
  if (!results.length) {
    const known = keys.filter(key=>Number.isFinite(measurement(reference.row,key,"rate"))).length;
    $("similar-message").textContent = (keys.length < 3 ? "Escolha ao menos 3 métricas para comparar." :
      known < 3 ? "Este jogador tem dado em só " + known + " das " + keys.length + " métricas nesta edição. São necessárias ao menos 3." :
      pool.length ? "A amostra não tem métricas suficientes em comum para esta comparação." :
      "Nenhum candidato atende a estes filtros.") + unavailable;
    return;
  }
  const top = results.slice(0,10);
  $("similar-message").textContent = "Exibindo " + top.length + " de " + number.format(results.length) + " jogadores com dados suficientes." + unavailable;
  $("similar-chart").innerHTML = top.map(({row,shared,score},index)=>{
    const candidate = poolByRow.get(row);
    const {near,far} = similarityReasons(similarityComparisonMetrics(reference.row,row,axes));
    return '<li class="similar-result"><span class="similar-rank">' + (index+1) + '</span><div class="similar-person">' +
      similarityPlayerButton(candidate) + '<span class="sub">' + h(row.team.name + " · " + globalEntryLabel(candidate.entry)) + ' · ' +
      number.format(row.minutesPlayed) + ' min</span><span class="sub similar-place">' + h(similarityPlaceLabel(candidate.place)) +
      (candidate.broad ? ' <span class="tag warn">Posição ampla</span>' : "") + '</span></div><div class="similar-score"><div class="similar-track" aria-hidden="true"><span style="--score:' +
      Math.max(0,score).toFixed(2) + '%"></span></div><span class="sub">' + shared + '/' + axes.length +
      ' métricas</span></div><strong class="similar-value">' + decimal.format(score) + '<small>/100</small></strong>' +
      '<div class="similar-actions"><button type="button" class="btn" data-similar-radar-for="' + h(candidate.key) +
      '" aria-label="Ver radar com ' + h(row.player.name) + '">Radar</button>' +
      '<button type="button" class="btn" data-similar-compare="' + h(candidate.key) +
      '" aria-label="Comparar com ' + h(row.player.name) + '">Comparar</button></div><p class="similar-why"><b>Mais parecido:</b> ' + h(near.join(" e ")) +
      (far ? '. <b>Maior diferença:</b> ' + h(far) : '. Sem diferença relevante') + '.</p></li>';
  }).join("");
  const candidates = top.map(({row,score})=>({...poolByRow.get(row),visualSimilarityScore:score}));
  if (similarityComparison?.reference.key !== reference.key) $("similar-candidate").value = "";
  similarityComparison = {reference,axes,candidates,minimum,lens,
    viewLabel:custom ? "Métricas escolhidas" : similarityProfiles[lens].label,poolCount:pool.length,
    nationality:$("similar-nationality").selectedOptions[0]?.textContent || "Todas",
    region:$("similar-region").selectedOptions[0]?.textContent || "Todas",
    position:!target ? "Qualquer posição" : "Posição: " + (target.startsWith("group:") ? positionLabels[target.slice(6)] :
      similarityRoles[target].label + (out.broad || !pool.some(item=>item.broad) ? "" : ", com posição ampla incluída"))};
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
  similarityPrepared = "";
  setView("similar");
  $("similar-title").focus();
}

$("similar-profile").innerHTML = Object.entries(similarityProfiles)
  .map(([key,value])=>'<option value="' + key + '">' + h(value.label) + '</option>').join("");
$("similar-player").addEventListener("change",event=>{
  similarityReference = event.target.value;
  renderSimilarity();
});
$("similar-search").addEventListener("input",renderSimilarityChoices);
$("similar-mode").addEventListener("click",event=>{
  const mode = event.target.closest("button[data-mode]")?.dataset.mode;
  if (!mode || mode === similarityMode) return;
  similarityMode = mode;
  // Uma base que falhou antes ganha nova tentativa ao voltar para a escolha livre.
  for (const entry of globalInputs) if (similarityFullRows.get(entry) === null) similarityFullRows.delete(entry);
  changeSimilarityMetrics(similarityChosen[similarityKeeperLens() ? "keeper" : "field"]);
});
$("similar-metric-add").addEventListener("change",event=>{
  if (event.target.value) changeSimilarityMetrics(similarityCustomMetrics([...similarityMetricKeys(),event.target.value],similarityKeeperLens()));
});
$("similar-metrics").addEventListener("click",event=>{
  const key = event.target.closest("[data-similar-remove]")?.dataset.similarRemove;
  if (!key) return;
  const keys = similarityMetricKeys();
  const next = keys[keys.indexOf(key)+1] ?? keys[keys.indexOf(key)-1];
  changeSimilarityMetrics(keys.filter(item=>item !== key));
  ($("similar-metrics").querySelector('[data-similar-remove="' + next + '"]') ?? $("similar-metric-add")).focus();
});
$("similar-metric-reset").addEventListener("click",()=>changeSimilarityMetrics(null));
for (const id of ["similar-profile","similar-minutes","similar-position","similar-broad","similar-nationality","similar-region"]) $(id).addEventListener("input",renderSimilarity);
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
    showGlobalComparison([reference,candidate],similarityMetricKeys()[0]);
    return;
  }
  const referenceKey = playerKey(reference.row);
  const candidateKey = playerKey(candidate.row);
  selection = [referenceKey,candidateKey,...selection.filter(key=>key !== candidateKey && key !== referenceKey)].slice(0,4);
  if (similarityMode !== "custom" && profile !== lens) selectProfile(lens);
  setView("compare");
  $("compare").querySelector("h2").focus();
});
