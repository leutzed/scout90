"use strict";

// Triagem, ficha por posição, fontes e estado na URL.
// As funções puras ficam no início para os testes (tests/triage.test.cjs).

const routeViews = {
  screening:"triagem", report:"relatorio", ranking:"jogadores", shortlist:"observacao", "global-search":"todas-as-ligas",
  explore:"explorar", compare:"comparador", similar:"semelhantes", sources:"fontes", about:"sobre"
};
const routeViewByName = Object.fromEntries(Object.entries(routeViews).map(([view,name])=>[name,view]));

function routeSlug(text) {
  return String(text ?? "").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase()
    .replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
}

function parseRoute(hash) {
  const text = String(hash ?? "").replace(/^#\/?/,"");
  if (!text) return null;
  const [path,query = ""] = text.split("?");
  const parts = path.split("/").filter(Boolean).map(part=>{
    try { return decodeURIComponent(part); } catch { return part; }
  });
  const params = Object.fromEntries(new URLSearchParams(query));
  if (parts[0] === "jogador" && /^\d+$/.test(parts[1] ?? "")) {
    return {view:"player",player:Number(parts[1]),params};
  }
  const view = routeViewByName[parts[0]];
  return view ? {view,player:null,params} : null;
}

function buildRoute({view,player,params = {}}) {
  const query = new URLSearchParams(Object.entries(params).filter(([,value])=>value !== "" && value != null));
  const tail = query.toString() ? "?" + query.toString() : "";
  if (player != null) return "#/jogador/" + encodeURIComponent(player) + tail;
  return "#/" + (routeViews[view] ?? routeViews.screening) + tail;
}

// Percentil por posto médio, de 0 a 100, igual ao do Comparador.
function cohortPercentile(values,value) {
  if (!Number.isFinite(value) || values.length < 2) return null;
  let below = 0, equal = 0;
  for (const item of values) {
    if (item < value) below++;
    else if (item === value) equal++;
  }
  if (!equal) return null;
  return Math.round((below + (equal - 1) / 2) / (values.length - 1) * 100);
}

function heatRange(values) {
  const sorted = values.filter(Number.isFinite).sort((a,b)=>a-b);
  if (sorted.length < 2 || sorted[0] === sorted.at(-1)) return null;
  let low = sorted[Math.floor((sorted.length - 1) * .05)];
  let high = sorted[Math.ceil((sorted.length - 1) * .95)];
  if (low === high) [low,high] = [sorted[0],sorted.at(-1)];
  return {low,high};
}

// Escalas de cor por grupo de posição. Grupos pequenos ou sem posição usam a escala geral.
function groupedHeatRanges(rows,keys,valueOf,groupOf,minimumGroup = 12) {
  const all = new Map(), byGroup = new Map();
  const groups = new Map();
  for (const row of rows) {
    const group = groupOf(row);
    if (!group) continue;
    if (!groups.has(group)) groups.set(group,[]);
    groups.get(group).push(row);
  }
  for (const key of keys) {
    const range = heatRange(rows.map(row=>valueOf(row,key)));
    if (range) all.set(key,range);
    for (const [group,members] of groups) {
      if (members.length < minimumGroup) continue;
      const scoped = heatRange(members.map(row=>valueOf(row,key)));
      if (!scoped) continue;
      if (!byGroup.has(group)) byGroup.set(group,new Map());
      byGroup.get(group).set(key,scoped);
    }
  }
  return {all,byGroup};
}

// Perfil do ranking usado para cada posição na ficha do jogador. Ponta não tem aba própria no ranking.
const positionProfiles = {
  Goleiro:"goalkeeper", Zagueiro:"centerback", Lateral:"fullback", Volante:"holding",
  "Box-to-Box":"boxToBox", Armador:"playmaker", Avançado:"forward"
};
const wingerMetrics = ["nonPen","assists","shots","key","chances","cross","dribbles","dribblePct","possessionLost"];

// ---- Interface ----

function rankingPositionOf(row) {
  const manual = scout(row).position;
  if (manual) return manual;
  return positions.find(position=>positionMatches(row,position)) ?? null;
}

function heatGroupOf(row) {
  return rankingPositionOf(row);
}

function seasonAge(row) {
  const season = row._edition?.season ?? base.season;
  const date = typeof exploreSeasonDate === "function" ? exploreSeasonDate(season) : null;
  return ageAtDate(athlete(row).birthDate,date);
}

function hasAges() {
  return base.results.some(row=>athlete(row).birthDate);
}

const columnModeKey = "scout90.columns-mode.v1";
let columnMode = readLocal(columnModeKey,"all") === "core" ? "core" : "all";

// A escolha feita em Colunas vale por perfil e fica neste navegador.
const customColumnsKey = "scout90.columns.v1";
const savedColumns = readLocal(customColumnsKey,{}) ?? {};
for (const [key,columns] of Object.entries(savedColumns)) {
  if (Object.hasOwn(profiles,key) && Array.isArray(columns)) custom.set(key,columns.filter(column=>column !== "min" && Object.hasOwn(fields,column)));
}
function saveColumns(key) {
  if (custom.has(key)) savedColumns[key] = custom.get(key);
  else delete savedColumns[key];
  persist(customColumnsKey,savedColumns);
}

function renderColumnMode() {
  const switcher = $("column-mode");
  if (!switcher) return;
  switcher.innerHTML = Object.entries({core:"Essenciais",all:"Todas"}).map(([key,label])=>
    '<button type="button" data-column-mode="' + key + '" aria-pressed="' + (key === columnMode) + '">' + label + '</button>').join("");
  switcher.hidden = custom.has(profile) || unit === "percent";
}

function setColumnMode(mode) {
  columnMode = mode === "all" ? "all" : "core";
  persist(columnModeKey,columnMode);
  if (!rankingColumns().includes(order.key)) order = defaultOrder(profile);
  render();
  $("column-mode").querySelector('[aria-pressed="true"]')?.focus();
}

function defaultOrder(key) {
  return {key:profiles[key]?.sort || "min",asc:false};
}

// Quando a métrica padrão do perfil não tem dado na base, ordena pela primeira coluna de desempenho disponível.
function fallbackOrder(columns) {
  const preferred = defaultOrder(profile);
  if (columns.includes(preferred.key)) return preferred;
  const key = columns.find(column=>metricDirection(column) > 0 && fields[column][1] !== "percent");
  return {key:key ?? "min",asc:false};
}

// ---- Selo da liga e página de fontes ----

function sourceDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value ?? "") ? value.split("-").reverse().join("/") : "";
}

// O catálogo descreve a fonte em formatos diferentes por provedor. Esta função junta o essencial.
function sourceInfo(entry) {
  const source = entry?.source;
  const name = source?.name ?? source?.author ?? source?.provider;
  if (!name) return null;
  const coverage = source.coverage;
  const partial = entry.status === "partial" || (typeof coverage === "string" && coverage.startsWith("partial")) ||
    (Array.isArray(coverage?.unavailable) && coverage.unavailable.length > 0);
  return {
    name, license:source.license ?? "", url:source.url ?? source.doi ?? source.release ?? "", licenseUrl:source.licenseUrl ?? "",
    cut:sourceDate(source.retrieved), coverage:partial ? "métricas parciais" : "",
    nonCommercial:/\bNC\b/.test(source.license ?? "")
  };
}

function renderLeagueBadge() {
  const badge = $("league-badge");
  if (!badge) return;
  const link = '<button type="button" class="link-button" data-view="sources">Fontes e cobertura</button>';
  if (base.combined) {
    badge.innerHTML = h(number.format(base.editions) + " edições, cada uma com sua fonte. Sem ajuste de nível entre ligas. ") + link;
    return;
  }
  const source = sourceInfo(base);
  if (!source) {
    badge.innerHTML = activeBaseId ? '<span class="badge-internal">Uso interno · fica fora do material para clubes</span> ' + link : "";
    return;
  }
  const parts = ["Fonte: " + source.name, source.license, source.cut ? "corte de " + source.cut : "", source.coverage,
    source.nonCommercial ? "uso não comercial" : ""].filter(Boolean);
  badge.innerHTML = h(parts.join(" · ")) + " · " + link;
}

function renderSourcesCatalog() {
  const entries = [...library.values()].map(entry=>({entry,source:sourceInfo(entry)})).filter(item=>item.source)
    .sort((a,b)=>a.entry.competition.localeCompare(b.entry.competition,"pt-BR") ||
      b.entry.season.localeCompare(a.entry.season,"pt-BR",{numeric:true}));
  const safeUrl = value=>{
    try { const url = new URL(value); return url.protocol === "https:" ? url.href : ""; } catch { return ""; }
  };
  const anchor = (text,url)=>safeUrl(url) ? '<a href="' + h(safeUrl(url)) + '">' + h(text) + '</a>' : h(text);
  $("sources-catalog").innerHTML = entries.length ? '<div class="table-scroll"><table class="sources-table"><thead><tr>' +
    '<th scope="col">Competição</th><th scope="col">Temporada</th><th scope="col">Fonte</th><th scope="col">Licença</th>' +
    '<th scope="col">Corte</th><th scope="col">Cobertura</th></tr></thead><tbody>' +
    entries.map(({entry,source})=>'<tr><td>' + h(entry.competition) + '</td><td>' + h(entry.season) + '</td><td>' +
      anchor(source.name,source.url) + '</td><td>' + anchor(source.license || "—",source.licenseUrl) +
      '</td><td>' + h(source.cut || "—") + '</td><td>' + h(source.coverage || "completa na fonte") +
      '</td></tr>').join("") + '</tbody></table></div>' : "";
}

// ---- Ficha do jogador por posição ----

function detailCohort(row,position) {
  const sameEdition = item=>(item._edition?.id ?? "") === (row._edition?.id ?? "");
  const pool = base.results.filter(item=>sameEdition(item) && !hiddenPlayers.has(item.player.id) &&
    item.minutesPlayed >= 450);
  if (position) {
    const peers = pool.filter(item=>rankingPositionOf(item) === position);
    if (peers.length >= 15) return {rows:peers,label:position.toLowerCase() + "s"};
  }
  const keeper = position === "Goleiro";
  return {rows:pool.filter(item=>positionMatches(item,"Goleiro") === keeper),
    label:keeper ? "goleiros" : "jogadores de linha"};
}

// Valor por 90 e percentil de uma métrica no grupo. `position` já vem invertido quando menor é melhor.
function detailMetric(row,key,cohortRows) {
  const value = measurement(row,key,"rate");
  const values = cohortRows.map(item=>measurement(item,key,"rate")).filter(Number.isFinite);
  const inCohort = Number.isFinite(value) ? cohortPercentile(values.includes(value) ? values : [...values,value],value) : null;
  const direction = metricDirection(key);
  const position = inCohort === null ? null : direction < 0 ? 100 - inCohort : inCohort;
  return {key,label:metricLabel(key,"rate"),value:Number.isFinite(value) ? value : null,pct:direction ? position : null,position,direction,inCohort};
}

function renderDetailPerformance(row) {
  const position = rankingPositionOf(row);
  const keys = (position === "Ponta" ? wingerMetrics : profiles[positionProfiles[position] ?? "overview"].core)
    .filter(key=>key !== "appearances");
  const cohort = detailCohort(row,position);
  const league = row._edition ? globalEntryLabel(row._edition) : [base.competition,base.season].filter(Boolean).join(" ");
  detailMetrics = [];
  const bars = keys.map(key=>{
    const metric = detailMetric(row,key,cohort.rows);
    const {value,direction,position:favorable,inCohort} = metric;
    const tone = favorable === null || !direction ? "" : favorable >= 67 ? " good" : favorable <= 33 ? " weak" : "";
    detailMetrics.push(metric);
    return '<li><span class="detail-bar-label">' + h(metricLabel(key,"rate")) + '</span>' +
      '<span class="detail-bar' + tone + '" aria-hidden="true"><i style="width:' + (favorable ?? 0) + '%"></i></span>' +
      '<span class="detail-bar-value">' + h(formatted(value,key,"rate")) +
      (inCohort === null ? ' · sem dado' : ' · P' + inCohort) + '</span></li>';
  }).join("");
  $("detail-bars").innerHTML = bars;
  const minutes = row.minutesPlayed ?? 0;
  $("detail-performance-note").textContent = "Percentil entre " + number.format(cohort.rows.length) + " " + cohort.label +
    " com 450 minutos ou mais em " + league + ". A barra mostra o lado favorável da métrica. Sem ajuste de nível entre ligas." +
    (minutes < 900 ? " Amostra curta: menos de 900 minutos." : "");
}

function renderDetailSummary(row) {
  const data = athlete(row);
  const sourcePosition = data.position ? String(data.position).toUpperCase() : "";
  const count = value=>Number.isFinite(value) ? number.format(value) : "—";
  const availability = typeof playerAvailability === "function" ? playerAvailability(row) : null;
  const facts = [
    ["Minutos",count(row.minutesPlayed),""],
    ["Jogos",count(row.appearances),Number.isFinite(row.matchesStarted) ? number.format(row.matchesStarted) + " como titular" : ""],
    ["Gols",count(row.goals),Number.isFinite(row.penaltyGoals) && row.penaltyGoals ? number.format(row.penaltyGoals) + " de pênalti" : ""],
    ["Assistências",count(row.assists),""],
    ["Disponibilidade",availability == null ? "—" : availability + "%",availability == null ? "" : "dos minutos do clube (estimado)"]
  ];
  $("detail-summary").innerHTML = facts.map(([label,value,note])=>'<div><span>' + h(label) + '</span><strong>' + h(value) + '</strong>' +
    (note ? '<small>' + h(note) + '</small>' : '') + '</div>').join("");
  const manual = $("detail-position").options[0];
  if (manual) manual.textContent = sourcePosition ? "Usar posição da fonte (" + sourcePosition + ")" : "Sem posição na fonte";
}
// ---- Estado na URL ----

// O link de entrada é guardado antes de a biblioteca carregar, para não ser sobrescrito pela base padrão.
const initialHash = location.hash;
let routeApplying = Boolean(parseRoute(initialHash));

function baseRouteSlug(record = base) {
  if (!record) return "";
  if (record.combined) return "todas" + (record.season && record.season !== "Todas as temporadas" ? "-" + routeSlug(record.season) : "");
  return routeSlug(record.competition + " " + record.season);
}

function baseIdFromSlug(slug) {
  if (!slug) return null;
  if (slug === "todas" || slug.startsWith("todas-")) {
    const season = slug.slice("todas-".length);
    return combinedSeasons().find(entry=>entry.id !== allLeaguesId && routeSlug(entry.season) === season)?.id ??
      (slug === "todas" ? allLeaguesId : null);
  }
  for (const record of library.values()) {
    if (routeSlug(record.competition + " " + record.season) === slug) return record.id;
  }
  return null;
}

function currentRoute() {
  const params = {liga:baseRouteSlug()};
  if (view === "player" && activePlayer) {
    return buildRoute({player:activePlayer.player.id,params:{...params,clube:activePlayer.team.id,
      ...(activePlayer._edition ? {edicao:routeSlug(activePlayer._edition.competition + " " + activePlayer._edition.season)} : {})}});
  }
  if (view === "ranking") {
    Object.assign(params,{perfil:rankingProfile === "overview" ? "" : rankingProfile,
      posicao:$("position").value ? routeSlug($("position").value) : "",
      min:$("minutes").value === (base.combined ? "0" : "900") ? "" : $("minutes").value,
      clube:$("team").value});
  }
  if (view === "screening" && typeof screeningState !== "undefined" && screeningState.preset in screeningPresets) {
    params.perfil = screeningState.preset;
  }
  if (view === "sources" || view === "shortlist" || view === "about") delete params.liga;
  return buildRoute({view,params});
}

function syncRoute() {
  if (routeApplying || !activeBaseId) return;
  const next = currentRoute();
  if (location.hash !== next) history.replaceState(null,"",next);
}

async function applyRoute(hash = location.hash) {
  const route = parseRoute(hash);
  if (!route) {
    routeApplying = false;
    syncRoute();
    return;
  }
  routeApplying = true;
  try {
    const id = baseIdFromSlug(route.params.liga);
    if (id && id !== activeBaseId) await selectBase(id);
    if (route.view === "ranking") {
      const profileKey = rankingProfileKeys.includes(route.params.perfil) ? route.params.perfil : rankingProfile;
      const position = positions.find(item=>routeSlug(item) === route.params.posicao) ?? "";
      if ($("position").value !== position) $("position").value = position;
      if (/^\d+$/.test(route.params.min ?? "")) $("minutes").value = route.params.min;
      if (route.params.clube && !route.player && [...$("team").options].some(option=>option.value === route.params.clube)) {
        $("team").value = route.params.clube;
      }
      rankingProfile = profileKey;
      if (view !== "ranking") setView("ranking");
      if (profile !== profileKey) selectProfile(profileKey);
      else render();
    } else if (route.view === "screening") {
      if (route.params.perfil in screeningPresets && screeningState.preset !== route.params.perfil) applyScreeningPreset(route.params.perfil);
      if (view !== "screening") setView("screening");
    } else if (route.view !== "player" && view !== route.view) setView(route.view);
    if (route.player != null) {
      const edition = route.params.edicao;
      const candidates = base.results.filter(row=>row.player.id === route.player &&
        (!route.params.clube || String(row.team.id) === route.params.clube) &&
        (!edition || !row._edition || routeSlug(row._edition.competition + " " + row._edition.season) === edition));
      const row = candidates.sort((a,b)=>(b.minutesPlayed ?? 0)-(a.minutesPlayed ?? 0))[0];
      if (row) fillDetail(row);
      else notice("O jogador do link não está nesta base.");
    }
  } finally {
    routeApplying = false;
    syncRoute();
  }
}

async function copyPlayerLink() {
  syncRoute();
  const url = location.href;
  try {
    await navigator.clipboard.writeText(url);
    notice("Link do jogador copiado.");
  } catch {
    window.prompt("Copie o link do jogador:",url);
  }
}

$("detail-link").addEventListener("click",copyPlayerLink);
window.addEventListener("hashchange",()=>{
  if (location.hash !== currentRoute()) applyRoute();
});
document.addEventListener("click",event=>{
  const mode = event.target.closest("[data-column-mode]")?.dataset.columnMode;
  if (mode) setColumnMode(mode);
});
