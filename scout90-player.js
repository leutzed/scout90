"use strict";

// Página do jogador, com link próprio: cabeçalho, números da temporada, percentis na posição,
// leitura rápida, alertas de amostra, temporadas e semelhantes da mesma posição.

let previousView = "screening";
let detailMetrics = [];
let playerTimelineRequest = 0;

// Disponibilidade estimada: minutos do jogador sobre os jogos do clube na edição vezes 90.
// Os jogos do clube são o maior número de partidas de um atleta do mesmo clube na mesma edição.
function playerAvailability(row) {
  const edition = row._edition?.id ?? "";
  const mates = base.results.filter(item=>item.team.id === row.team.id && (item._edition?.id ?? "") === edition);
  const games = Math.max(0,...mates.map(item=>item.appearances ?? 0));
  if (!games || !Number.isFinite(row.minutesPlayed)) return null;
  return Math.min(100,Math.round(100 * row.minutesPlayed / (games * 90)));
}

function playerEntryLicensed(row) {
  return typeof triageLicensed === "function" && typeof triageEntryFor === "function" ? triageLicensed(triageEntryFor(row)) : true;
}

function renderPlayerChips(row) {
  const data = athlete(row);
  const age = seasonAge(row);
  const position = rankingPositionOf(row);
  const roles = data.positionsDetailed?.length ? data.positionsDetailed.join(", ") : data.position ? String(data.position).toUpperCase() : "";
  const chips = [
    age != null ? age + " anos" : "",
    [position,roles && roles !== position ? "(" + roles + ")" : ""].filter(Boolean).join(" "),
    footNames[data.preferredFoot] ?? "",
    data.heightCm ? decimal.format(data.heightCm / 100) + " m" : "",
    data.nationality ? countryName(data.nationality) : ""
  ].filter(Boolean).map(text=>'<span class="chip-static">' + h(text) + '</span>');
  if (!playerEntryLicensed(row)) chips.push('<span class="chip-static warn">Edição de uso interno</span>');
  $("detail-chips").innerHTML = chips.join("");
}

function renderPlayerReading(row) {
  const ranked = detailMetrics.filter(item=>item.direction !== 0 && Number.isFinite(item.pct));
  const best = [...ranked].sort((a,b)=>b.pct-a.pct)[0];
  const worst = [...ranked].sort((a,b)=>a.pct-b.pct)[0];
  const position = rankingPositionOf(row);
  const role = position === "Ponta" ? "wings" : positionProfiles[position] ?? "overview";
  const video = typeof visualReportVideoFocus === "function" ? visualReportVideoFocus(role) : "";
  const lines = [
    best && best.pct >= 70 ? ['good',"Forte",best.label + ", P" + best.pct + " na posição."] :
      ['',"Forte","Nenhuma métrica do perfil acima de P70."],
    worst && worst.pct <= 30 ? ['weak',"Alerta",worst.label + ", P" + worst.pct + " na posição."] :
      ['',"Alerta","Nenhuma métrica do perfil abaixo de P30."],
    video ? ['',"Validar em vídeo",video] : null
  ].filter(Boolean);
  $("detail-reading").innerHTML = lines.map(([tone,label,text])=>'<p><strong class="' + tone + '">' + h(label) + ':</strong> ' + h(text) + '</p>').join("");
}

function renderPlayerAlerts(row,history = null) {
  const minutes = row.minutesPlayed ?? 0;
  const alerts = [];
  if (minutes < 900) alerts.push(["warn","Amostra curta: " + number.format(minutes) + " minutos. Trate os percentis com cuidado."]);
  else alerts.push(["",
    "Amostra boa: " + number.format(minutes) + " minutos" + (Number.isFinite(row.matchesStarted) ? ", " + number.format(row.matchesStarted) + " jogos como titular." : ".")]);
  const missing = detailMetrics.filter(item=>item.value === null).length;
  if (missing) alerts.push(["warn",missing + (missing === 1 ? " métrica do perfil sem dado nesta base." : " métricas do perfil sem dado nesta base.")]);
  if (!playerEntryLicensed(row)) alerts.push(["warn","Edição de uso interno: aparece no site, mas fica fora do material para clubes."]);
  if (history) {
    const short = history.filter(item=>Number.isFinite(item.minutes) && item.minutes < 450 && !item.current);
    if (short.length) alerts.push(["warn",short.map(item=>item.season).join(", ") + (short.length === 1 ? ": temporada" : ": temporadas") + " com menos de 450 minutos."]);
  }
  $("detail-alerts").innerHTML = alerts.map(([tone,text])=>'<p' + (tone ? ' class="' + tone + '"' : "") + '>' + h(text) + '</p>').join("");
}

function playerHistoryItems(row) {
  const items = (typeof globalByPlayer !== "undefined" && globalByPlayer.get(row.player.id)) || [];
  const currentEdition = row._edition ?? library.get(activeBaseId) ?? {};
  const list = items.map(item=>({season:item.entry.season,competition:item.entry.competition,club:item.row.team?.name,
    minutes:item.row.minutesPlayed,goals:item.row.goals,starts:item.row.matchesStarted,licensed:typeof triageLicensed === "function" ? triageLicensed(item.entry) : true,
    current:item.entry.competition === currentEdition.competition && item.entry.season === currentEdition.season}));
  if (!list.some(item=>item.current)) {
    list.push({season:currentEdition.season ?? base.season,competition:currentEdition.competition ?? base.competition,club:row.team.name,
      minutes:row.minutesPlayed,goals:row.goals,starts:row.matchesStarted,licensed:playerEntryLicensed(row),current:true});
  }
  return list.sort((a,b)=>String(b.season).localeCompare(String(a.season),"pt-BR",{numeric:true}));
}

function renderPlayerTimeline(row,items) {
  const max = Math.max(1,...items.map(item=>item.minutes ?? 0));
  const cbf = Number(row.player.id) >= 3e15;
  const brazil = String((row._edition ?? library.get(activeBaseId))?.country ?? "").toLowerCase() === "br";
  $("detail-timeline").innerHTML = '<ol class="timeline-list">' + items.map(item=>{
    const width = Number.isFinite(item.minutes) ? (100 * item.minutes / max).toFixed(1) : 0;
    const facts = [item.club,item.competition,Number.isFinite(item.minutes) ? number.format(item.minutes) + " min" : "sem minutos",
      Number.isFinite(item.goals) ? number.format(item.goals) + (item.goals === 1 ? " gol" : " gols") : ""].filter(Boolean).join(" · ");
    return '<li' + (item.current ? ' class="current"' : '') + '><b>' + h(item.season) + '</b><span class="bar' + (item.licensed ? '' : ' internal') +
      '" aria-hidden="true"><i style="width:' + width + '%"></i></span><span>' + h(facts) + '</span></li>';
  }).join("") + '</ol>';
  const change = items.length > 1 && items[0].current && Number.isFinite(items[0].minutes) && Number.isFinite(items[1].minutes) ?
    items[0].minutes - items[1].minutes : null;
  $("detail-trend").hidden = change === null || Math.abs(change) < 300;
  if (change !== null) $("detail-trend").textContent = (change > 0 ? "Ganhou minutos: +" : "Perdeu espaço: ") + number.format(change) + " sobre " + items[1].season;
  $("detail-timeline-note").textContent = items.length > 1 ? "Mesmo registro em todas as bases carregadas. Barra mais clara: edição de uso interno." :
    brazil && !cbf ? "Só esta temporada aparece com este registro. O histórico CBF (2017–2025) usa outro identificador e ainda não está ligado a esta base." :
    "Só esta temporada aparece com este registro nas bases carregadas.";
}

async function loadPlayerTimeline(row) {
  const request = ++playerTimelineRequest;
  renderPlayerTimeline(row,playerHistoryItems(row));
  $("detail-timeline-status").textContent = typeof refreshGlobalIndexes === "function" ? "Buscando as outras temporadas…" : "";
  if (typeof refreshGlobalIndexes !== "function") return;
  // Os índices de todas as bases carregam uma vez por visita; até lá a página mostra só a temporada atual.
  try { await refreshGlobalIndexes(); } catch { /* segue só com a temporada atual */ }
  if (request !== playerTimelineRequest || activePlayer !== row) return;
  const items = playerHistoryItems(row);
  renderPlayerTimeline(row,items);
  renderPlayerAlerts(row,items);
  $("detail-timeline-status").textContent = "";
}

// Semelhantes rápidos na mesma edição e posição, pela distância entre percentis das métricas da ficha.
function playerSimilars(row,limit = 4) {
  const position = rankingPositionOf(row);
  const cohort = detailCohort(row,position).rows;
  const keys = detailMetrics.filter(item=>Number.isFinite(item.pct)).map(item=>item.key);
  if (keys.length < 3 || cohort.length < 10) return [];
  const sorted = new Map(keys.map(key=>[key,cohort.map(item=>measurement(item,key,"rate")).filter(Number.isFinite).sort((a,b)=>a-b)]));
  const pct = (item,key)=>{
    const value = measurement(item,key,"rate");
    const rank = typeof screeningRank === "function" ? screeningRank(sorted.get(key),value) : null;
    return rank === null ? null : metricDirection(key) < 0 ? 100 - rank : rank;
  };
  const reference = new Map(keys.map(key=>[key,pct(row,key)]));
  return cohort.filter(item=>item.player.id !== row.player.id && (item.minutesPlayed ?? 0) >= 900).map(item=>{
    const pairs = keys.map(key=>[reference.get(key),pct(item,key)]).filter(([a,b])=>a !== null && b !== null);
    if (pairs.length < Math.ceil(keys.length * .75)) return null;
    const distance = Math.sqrt(pairs.reduce((total,[a,b])=>total + (a-b) ** 2,0) / pairs.length);
    return {row:item,score:Math.max(0,Math.round(100 - distance))};
  }).filter(Boolean).sort((a,b)=>b.score-a.score).slice(0,limit);
}

function renderPlayerSimilars(row) {
  const list = playerSimilars(row);
  $("detail-similars").innerHTML = list.length ? list.map(({row:item,score})=>{
    const age = seasonAge(item);
    return '<li><button type="button" class="similar-card" data-player="' + h(playerKey(item)) + '"><span class="top"><strong>' + h(item.player.name) +
      '</strong><span class="score" title="Semelhança de 0 a 100">' + score + '</span></span><span class="sub">' +
      h([item.team.name,age != null ? age + " anos" : "",number.format(item.minutesPlayed ?? 0) + " min"].filter(Boolean).join(" · ")) + '</span></button></li>';
  }).join("") : '<li class="hint">Sem dados suficientes para comparar nesta posição.</li>';
}

function renderPlayerPage(row) {
  renderPlayerChips(row);
  renderPlayerReading(row);
  renderPlayerAlerts(row);
  renderPlayerSimilars(row);
  const inReport = reportState.base === activeBaseId && reportState.keys.includes(playerKey(row));
  $("detail-report").textContent = inReport ? "No relatório" : "Adicionar ao relatório";
  $("detail-report").setAttribute("aria-pressed",String(inReport));
  $("player-back").textContent = "← " + ({screening:"Triagem",ranking:"Ranking completo",shortlist:"Observação",report:"Relatório",
    "global-search":"Todas as ligas",explore:"Explorar",compare:"Comparador",similar:"Semelhantes",sources:"Fontes e cobertura"}[previousView] ?? "Voltar");
  loadPlayerTimeline(row);
}

function openPlayerPage(row) {
  if (view !== "player") setView("player");
  renderPlayerPage(row);
  document.querySelector("#player h1")?.focus({preventScroll:true});
  window.scrollTo?.(0,0);
}

if (typeof document !== "undefined" && document.getElementById("player")) {
  $("player-back").addEventListener("click",()=>setView(previousView === "player" ? "screening" : previousView));
  $("detail-report").addEventListener("click",()=>{
    if (!activePlayer) return;
    const key = playerKey(activePlayer);
    if (reportState.base === activeBaseId && reportState.keys.includes(key)) {
      setView("report");
      $("report-title").focus();
      return;
    }
    if (reportState.base === activeBaseId && reportState.keys.length >= triageMaxPlayers) {
      notice("O relatório comporta até seis jogadores. Tire um nome antes de adicionar outro.");
      return;
    }
    addToReport([activePlayer]);
    notice("Jogador adicionado ao relatório.");
    renderPlayerPage(activePlayer);
  });
}

// Busca rápida no topo: nome ou clube da base ativa, abre a página do jogador.
let quickSearchSource = null;
function refreshQuickSearch() {
  if (quickSearchSource === base.results) return;
  quickSearchSource = base.results;
  const seen = new Set();
  $("quick-search-list").innerHTML = [...base.results].sort((a,b)=>(b.minutesPlayed ?? 0)-(a.minutesPlayed ?? 0)).slice(0,4000).map(row=>{
    const label = row.player.name + " · " + row.team.name + (row._edition ? " · " + row._edition.competition + " " + row._edition.season : "");
    if (seen.has(label)) return "";
    seen.add(label);
    return '<option value="' + h(label) + '"></option>';
  }).join("");
}
function quickSearchMatch(text) {
  const wanted = normalized(text.trim());
  if (!wanted) return null;
  const label = row=>normalized(row.player.name + " · " + row.team.name + (row._edition ? " · " + row._edition.competition + " " + row._edition.season : ""));
  const exact = base.results.find(row=>label(row) === wanted || String(row.player.id) === wanted);
  if (exact) return exact;
  return base.results.filter(row=>label(row).includes(wanted)).sort((a,b)=>(b.minutesPlayed ?? 0)-(a.minutesPlayed ?? 0))[0] ?? null;
}
if (typeof document !== "undefined" && document.getElementById("quick-search")) {
  $("quick-search").addEventListener("focus",refreshQuickSearch);
  $("quick-search-form").addEventListener("submit",event=>{
    event.preventDefault();
    const row = quickSearchMatch($("quick-search").value);
    if (!row) { notice("Nenhum jogador com esse nome nesta base."); return; }
    $("quick-search").value = "";
    fillDetail(row);
  });
  $("quick-search").addEventListener("change",event=>{
    const value = event.target.value;
    const row = base.results.find(item=>(item.player.name + " · " + item.team.name + (item._edition ? " · " + item._edition.competition + " " + item._edition.season : "")) === value);
    if (row) { event.target.value = ""; fillDetail(row); }
  });
}
