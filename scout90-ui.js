"use strict";

function rebuild() {
  pickedPlayers.clear();
  pickAnchor = null;
  snapshot = base.combined ? "" : datasetKey(base);
  refreshProfileFilters();
  rows = new Map(base.results.map(row => [playerKey(row), row]));
  selection = selection.filter(key => rows.has(key) && !hiddenPlayers.has(rows.get(key).player.id));
  const clubs = new Map(base.results.map(row => [String(row.team.id), row.team.name]));
  const priorClub = $("team").value;
  $("team").innerHTML = '<option value="">Todos os clubes</option>' +
    [...clubs.entries()].sort((a,b) => a[1].localeCompare(b[1],"pt-BR")).map(([id,name]) =>
      '<option value="' + h(id) + '">' + h(name) + '</option>').join("");
  $("team").value = clubs.has(priorClub) ? priorClub : "";
  renderControls();
  $("source").textContent = base.combined ? "Todas as ligas · "+base.editions+" edições" :
    activeBaseId ? (base.original ? "Base original" : "Base importada") : "Nenhuma base ativa";
  $("kpis").innerHTML = [
    [new Set(base.results.map(row => row.player.id)).size,"jogadores"],
    [clubs.size,"clubes"],
    [base.results.filter(row => row.minutesPlayed >= 900).length,"registros com ≥ 900 min"]
  ].map(([value,label]) => "<div><strong>" + number.format(value) + "</strong><span>" + h(label) + "</span></div>").join("");
  renderLeagueBadge();
  render();
}

function xgCoverage() {
  if (!base.results.length) return "";
  const defined = base.results.filter(row=>Number.isFinite(row.expectedGoals)).length;
  return defined ? "xG disponível em " + number.format(defined) + " de " + number.format(base.results.length) + " registros da base." :
    "Esta base veio sem xG.";
}

// Em bases com cobertura parcial, o xG somado fica bem abaixo dos gols. O xA vem das mesmas partidas.
function expectedCoverageNote() {
  if (base.combined) return "";
  const covered = base.results.filter(row=>Number.isFinite(row.expectedGoals) && Number.isFinite(row.goals));
  const total = key=>covered.reduce((amount,row)=>amount + row[key],0);
  const share = ratio(total("expectedGoals"),total("goals"),100);
  return share === null || share >= 85 ? "" :
    "O xG desta base soma só " + number.format(share) + "% dos gols, sinal de cobertura parcial na fonte. Leia xG, xA e índices derivados com cautela.";
}

function estimatedAttemptsNote() {
  const kinds = [["cruzamentos","accurateCrosses","totalCross"],["bolas longas","accurateLongBalls","totalLongBalls"],
    ["dribles","successfulDribbles","totalContest"],["duelos","totalDuelsWon","duelLost"]]
    .filter(([,won,total])=>base.results.some(row=>row[won] > 0 && row[total] == null)).map(([label])=>label);
  return kinds.length ? "Tentativas estimadas pela taxa quando a fonte não informa o total: " + kinds.join(", ") + "." : "";
}

function renderControls() {
  $("profiles").innerHTML = rankingProfileKeys.map(key =>
    '<button type="button" data-profile="' + key + '" aria-pressed="' + (key === rankingProfile) + '">' + h(profiles[key].label) + '</button>').join("");
  $("ranking-position-filter").hidden = rankingProfile === "goalkeeper";
  $("unit").innerHTML = Object.entries({rate:"Por 90",count:"Totais",percent:"Só %"}).map(([key,value]) =>
    '<button type="button" data-unit="' + key + '" aria-pressed="' + (key === unit) + '">' + value + '</button>').join("");
  const coverage = unit !== "percent" && profiles[profile].cols.includes("xg") ? xgCoverage() : "";
  const rateNote = unit === "percent" ? "O traço indica dado ausente ou nenhuma tentativa. Desarmes precisam de acertos e tentativas explícitos." : "";
  const empty = base.results.length ? emptyProfileColumns().map(key=>fields[key][0]) : [];
  const emptyNote = !empty.length ? "" : "Sem dado nesta base: " + empty.slice(0,6).join(", ") +
    (empty.length > 6 ? " e mais " + (empty.length-6) : "") + ".";
  $("profile-note").textContent = [profiles[profile].note,coverage,profiles[profile].cols.includes("xg") ? expectedCoverageNote() : "",
    profiles[profile].cols.includes("crossesAttempted") ? estimatedAttemptsNote() : "",emptyNote,rateNote].filter(Boolean).join(" ");
  renderColumnMode();
}

const rankingFilters = new Map();
let showRankingFilters = false;

function rankingFilterId(key, bound) {
  const mode = key !== "identity" && fields[key][1] === "rate" ? unit : "fixed";
  return [mode,key,bound].join(":");
}

function rankingFilterValue(key, bound) {
  return rankingFilters.get(rankingFilterId(key,bound)) || "";
}

function rankingFilterInput(key,bound,type,label,placeholder) {
  return '<input type="' + type + '" data-ranking-filter="' + key + '" data-bound="' + bound +
    '" aria-label="' + h(label) + '" title="' + h(label) + '" placeholder="' + placeholder +
    '" value="' + h(rankingFilterValue(key,bound)) + '"' + (type === "number" ? ' step="any" inputmode="decimal"' : '') + '>';
}

function rankingBound(key,bound,type,label) {
  const minimum = bound === "min";
  const input = rankingFilterInput(key,bound,type,(minimum ? "Mínimo: " : "Máximo: ") + label,minimum ? "Mín." : "Máx.");
  if (type === "date") return input;
  const strict = rankingFilterValue(key,bound + "-op") === "strict";
  return '<div class="ranking-bound"><select data-ranking-filter="' + key + '" data-bound="' + bound +
    '-op" aria-label="Operador ' + (minimum ? "mínimo: " : "máximo: ") + h(label) + '">' +
    '<option value="">' + (minimum ? "≥" : "≤") + '</option><option value="strict"' + (strict ? " selected" : "") + '>' +
    (minimum ? "&gt;" : "&lt;") + '</option></select>' + input + '</div>';
}

function rankingRange(key) {
  if (!showRankingFilters) return "";
  const type = fields[key][1];
  const label = metricLabel(key);
  if (type === "text") return '<div class="ranking-range">' +
    rankingFilterInput(key,"text","search","Filtrar " + label,"Contém") + '</div>';
  const inputType = type === "date" ? "date" : "number";
  const currencies = type === "valuation" ? [...new Set(["BRL", ...base.results.map(row=>measurement(row,key)?.currency).filter(Boolean)])].sort() : [];
  const selected = rankingFilterValue(key,"currency") || "BRL";
  if (currencies.length && !currencies.includes(selected)) currencies.push(selected);
  const currencyPicker = currencies.length ? '<select data-ranking-filter="' + key +
    '" data-bound="currency" aria-label="Moeda: ' + h(label) + '">' +
    currencies.map(code=>'<option value="' + h(code) + '"' + (code === selected ? ' selected' : '') + '>' +
      h(code) + '</option>').join("") + '</select>' : "";
  return '<div class="ranking-range">' + currencyPicker +
    rankingBound(key,"min",inputType,label) + rankingBound(key,"max",inputType,label) + '</div>';
}

function rankingColumnSteps(columns) {
  const who = normalized(rankingFilterValue("identity","text").trim());
  const stages = who ? [{label:"Jogador ou clube contém “" + who + "”",
    evaluate:row=>normalized(row.player.name + " " + row.team.name).includes(who) ? "pass" : "fail"}] : [];
  for (const key of columns) {
    const type = fields[key][1];
    if (type === "text") {
      const text = normalized(rankingFilterValue(key,"text").trim());
      if (text) stages.push({key,private:financeColumns.includes(key),label:metricLabel(key) + " contém “" + text + "”",evaluate:row=>{
        const value = measurement(row,key);
        return value == null ? "missing" : normalized(value).includes(text) ? "pass" : "fail";
      }});
      continue;
    }
    const parse = bound => {
      const value = rankingFilterValue(key,bound);
      return !value ? null : type === "date" ? value : Number(value);
    };
    const min = parse("min"), max = parse("max");
    if (min === null && max === null) continue;
    const currency = rankingFilterValue(key,"currency") || "BRL";
    const strictMin = type !== "date" && rankingFilterValue(key,"min-op") === "strict";
    const strictMax = type !== "date" && rankingFilterValue(key,"max-op") === "strict";
    const fmt = value=>typeof value === "number" ? String(value).replace(".",",") + (type === "percent" ? "%" : "") : value;
    const limit = [min === null ? "" : (strictMin ? "> " : "≥ ") + fmt(min),
      max === null ? "" : (strictMax ? "< " : "≤ ") + fmt(max)].filter(Boolean).join(" e ");
    stages.push({key,private:financeColumns.includes(key),label:metricLabel(key) + " " + limit + (type === "valuation" ? " · " + currency : ""),evaluate:row=>{
      const metric = measurement(row,key);
      if (type === "valuation" && metric && metric.currency !== currency) return "fail";
      const value = type === "valuation" ? metric?.value : metric;
      if (type === "date" ? !value : !Number.isFinite(value)) return "missing";
      const passes = (min === null || (strictMin ? value > min : value >= min)) &&
        (max === null || (strictMax ? value < max : value <= max));
      return passes ? "pass" : "fail";
    }});
  }
  return stages;
}

function rankingColumnPredicates(columns) {
  return rankingColumnSteps(columns).map(stage=>row=>stage.evaluate(row) === "pass");
}

function rankingScopeSteps() {
  const stages = [];
  const add = (label, passes, missing = ()=>false, privateFilter = false) => stages.push({label,private:privateFilter,evaluate:row=>
    passes(row) ? "pass" : missing(row) ? "missing" : "fail"});
  const keeper = profile === "goalkeeper";
  const position = keeper ? "" : $("position").value;
  const missingPosition = row=>!rankingPositionKnown(row);
  if (!(profile==="overview" && base.combined)) {
    add(keeper ? "Apenas goleiros" : "Apenas jogadores de linha",row=>positionMatches(row,"Goleiro") === keeper,
      keeper ? missingPosition : undefined);
  }
  const minutes = Math.max(0, Number($("minutes").value) || 0);
  if (minutes) add("Minutos jogados ≥ " + number.format(minutes),row=>row.minutesPlayed >= minutes,row=>!Number.isFinite(row.minutesPlayed));
  const club = $("team").value;
  if (club) add("Clube: " + ($("team").selectedOptions[0]?.textContent || club),row=>String(row.team.id) === club);
  if (position) add("Posição ou função: " + position,row=>positionMatches(row,position),missingPosition);
  stages.push(...rankingProfileSteps());
  const budget = $("budget").valueAsNumber;
  if (Number.isFinite(budget)) add("Teto salarial mensal ≤ " + currency.format(budget),
    row=>financial(row).salary != null && financial(row).salary <= budget,row=>financial(row).salary == null,true);
  return stages;
}

function rankingResultSteps(columns) {
  const query = normalized($("search").value.trim());
  const stages = rankingColumnSteps(columns);
  if (query) stages.unshift({label:"Busca de jogador: “" + query + "”",evaluate:row=>
    normalized(row.player.name).includes(query) || String(row.player.id).includes(query) ? "pass" : "fail"});
  return stages;
}

function rankingFilterSteps(columns) {
  return [...rankingScopeSteps(),...rankingResultSteps(columns)];
}

function filtered(columns) {
  const scope = rankingScopeSteps(), resultSteps = rankingResultSteps(columns);
  benchmark = base.results.filter(row=>!hiddenPlayers.has(row.player.id) && scope.every(stage=>stage.evaluate(row) === "pass"));
  return benchmark.filter(row=>resultSteps.every(stage=>stage.evaluate(row) === "pass"))
    .sort((first, second) => {
      const a = measurement(first, order.key);
      const b = measurement(second, order.key);
      if (a === null && b !== null) return 1;
      if (a !== null && b === null) return -1;
      if (a !== null && fields[order.key][1] === "valuation" && a.currency !== b.currency) {
        return a.currency.localeCompare(b.currency);
      }
      const diff = a === null ? 0 : fields[order.key][1] === "valuation" ? a.value - b.value :
        typeof a === "string" ? a.localeCompare(b,"pt-BR") : a - b;
      return (order.asc ? diff : -diff) || second.minutesPlayed - first.minutesPlayed ||
        first.player.name.localeCompare(second.player.name,"pt-BR") || first.player.id - second.player.id;
    });
}

function playerButton(row) {
  return flag(athlete(row).nationality) + '<button class="player" type="button" data-player="' + playerKey(row) + '">' + h(row.player.name) + '</button>';
}

function toggleButton(row, action) {
  const key = playerKey(row);
  const saved = action === "watch";
  const pressed = saved ? Boolean(info.shortlist[row.player.id]) : selection.includes(key);
  const label = (pressed ? "Remover da " : "Adicionar à ") + (saved ? "observação" : "comparação") + ": " + row.player.name;
  const icon = saved ? (pressed ? "★" : "☆") : (pressed ? "✓" : "+");
  return '<button type="button" class="icon-btn" aria-pressed="' + pressed + '" title="' + h(label) +
    '" aria-label="' + h(label) + '" data-' + action + '="' + key + '">' + icon + '</button>';
}

function sortHead(key,pinnedIndex) {
  const active = order.key === key;
  const direction = active ? (order.asc ? "ascending" : "descending") : "";
  const pinned = pinnedIndex >= 0;
  return '<th scope="col" class="num"' + (pinned ? ' data-pinned-index="' + pinnedIndex + '"' : '') +
    (active ? ' aria-sort="' + direction + '"' : "") +
    '><div class="ranking-heading"><button type="button" data-sort="' + key + '" title="' + metricDirectionLabel(key) + '">' +
    h(metricLabel(key)) + (active ? (order.asc ? " ↑" : " ↓") : "") + '</button>' +
    rankingPinControl("column",key,(pinned ? "Desfixar coluna: " : "Fixar coluna: ") + metricLabel(key),pinned) +
    '</div>' + rankingRange(key) + '</th>';
}

let rankingHeatCache;
// Sem filtro de posição, cada jogador é colorido contra a própria posição (quando o grupo tem tamanho suficiente).
function heatByPosition() {
  return profile !== "goalkeeper" && !$("position").value;
}

function heatScales(columns, mode = unit) {
  if (!$("heat-toggle").checked) return new Map();
  const grouped = heatByPosition();
  const signature = mode+"|"+grouped+"|"+columns.join(",");
  if (base.combined && rankingHeatCache?.profiles===activeProfiles && rankingHeatCache.signature===signature &&
      benchmark.length===rankingHeatCache.rows.length && benchmark.every((row,i)=>row===rankingHeatCache.rows[i])) {
    return rankingHeatCache.scales;
  }
  const keys = columns.filter(key=>metricDirection(key));
  const groups = new Map();
  const groupOf = row=>{
    if (!groups.has(row)) groups.set(row,heatGroupOf(row));
    return groups.get(row);
  };
  const ranges = groupedHeatRanges(benchmark,keys,(row,key)=>measurement(row,key,mode),grouped ? groupOf : ()=>null);
  const scales = ranges.all;
  scales.byGroup = ranges.byGroup;
  scales.groupOf = grouped ? groupOf : null;
  rankingHeatCache = base.combined ? {profiles:activeProfiles,signature,rows:benchmark,scales} : null;
  return scales;
}

function statAttributes(row,key,scales,classes,mode = unit) {
  const scale = (scales.groupOf && scales.byGroup?.get(scales.groupOf(row))?.get(key)) || scales.get(key);
  const value = measurement(row,key,mode);
  if (!scale || !Number.isFinite(value)) return ' class="' + classes.trim() + '"';
  const hue = scoutingHeatHue(key,Math.min(1,Math.max(0,(value-scale.low)/(scale.high-scale.low))));
  return ' class="' + (classes + " heat").trim() + '" style="--heat:' + hue + '"';
}

function statCell(row,key,scales,pinnedIndex = -1,value = cell(row,key)) {
  return "<td" + (pinnedIndex >= 0 ? ' data-pinned-index="' + pinnedIndex + '"' : '') +
    statAttributes(row,key,scales,order.key === key ? "num highlight" : "num") + ">" + h(value) + "</td>";
}

function rankingSnapshotValue(row,key) {
  if (financeColumns.includes(key)) return "—";
  return cell(row,key,unit,rankReference.athlete ?? {});
}

function rankingColumns() {
  return [...new Set(["min", ...(hasAges() ? ["age"] : []), ...activeColumns()])];
}

let rankingPage = 0;
const rankingPageSize = 100;
$("ranking-prev").addEventListener("click",()=>renderRanking({page:rankingPage-1}));
$("ranking-next").addEventListener("click",()=>renderRanking({page:rankingPage+1}));
function renderRanking({keepHeader = false,page = rankingPage} = {}) {
  renderColumnMode();
  const columns = rankingColumns();
  if (!columns.includes(order.key)) order = fallbackOrder(columns);
  const previous = lastResults, previousPage = rankingPage;
  lastResults = filtered(columns);
  const total = lastResults.length;
  const paged = base.combined && total>rankingPageSize;
  const changed = previous.length!==total || previous.some((row,i)=>row!==lastResults[i]);
  rankingPage = !paged || changed ? 0 : Math.max(0,Math.min(page,Math.ceil(total/rankingPageSize)-1));
  const first = rankingPage*rankingPageSize;
  const end = paged ? Math.min(total,first+rankingPageSize) : total;
  $("ranking-pages").hidden = !paged;
  $("ranking-prev").disabled = first===0;
  $("ranking-next").disabled = end===total;
  $("ranking-range").textContent = number.format(first+1)+"–"+number.format(end)+" de "+number.format(total);
  if (changed || page!==previousPage) $("ranking-scroll").scrollTop = 0;
  const scales = heatScales(columns);
  const scaleContext = document.querySelector(".scale-context");
  if (scaleContext) scaleContext.textContent = scales.groupOf ? " · na mesma posição" : " · no grupo de comparação";
  const shownColumns = orderRankingPins(columns,rankColumnPins);
  const pinned = rankColumnPins.filter(key=>columns.includes(key));
  const reference = rankingReferenceRecord(rankReference,activeBaseId,rows,lastResults);
  const header = '<thead><tr><th scope="col" class="identity"><div class="bulk-header"><input type="checkbox" class="pick-player" id="pick-all" aria-label="Selecionar todos os jogadores do filtro" title="Selecionar todos os jogadores do filtro">Jogador e ações</div>' +
    (showRankingFilters ? '<div class="ranking-range">' + rankingFilterInput("identity","text","search","Filtrar jogador ou clube","Jogador ou clube") + '</div>' : '') + '</th>' +
    shownColumns.map(key=>sortHead(key,pinned.indexOf(key))).join("") + '</tr></thead>';
  const blankScales = new Map();
  const renderRow = (row,index,isReference = false) => {
    const position = scout(row).position;
    const label = "Ocultar " + row.player.name;
    const inResults = index >= 0;
    const name = !isReference || reference.current ? playerButton(row) : '<strong>' + h(row.player.name) + '</strong>';
    const source = row._edition ? globalEntryLabel(row._edition) :
      isReference ? [rankReference.competition,rankReference.season].filter(Boolean).join(" · ") : "";
    const refStatus = !isReference ? "" : reference.current ? (inResults ? "Referência" : "Referência · fora do filtro") :
      "Referência · " + (rankReference.baseId === activeBaseId ? "registro salvo" : "outra base");
    const playerPin = rankingPinControl("reference",isReference ? "clear" : playerKey(row),
      (isReference ? "Desfixar referência: " : "Fixar como referência: ") + row.player.name,isReference);
    const selectionBox = inResults ? '<input type="checkbox" class="pick-player" data-pick-player="' +
      row.player.id + '" data-pick-row="' + playerKey(row) + '" aria-label="Selecionar ' + h(row.player.name + " · " + row.team.name) + '"' +
      (pickedPlayers.has(playerKey(row)) ? " checked" : "") + '>' : '<span aria-hidden="true"></span>';
    const actions = inResults ? toggleButton(row,"compare") + toggleButton(row,"watch") +
      '<button type="button" class="icon-btn" data-hide-player="' + row.player.id + '" title="' + h(label) +
      '" aria-label="' + h(label) + '">×</button>' : "";
    return '<tr' + (isReference ? ' class="ranking-reference"' : '') + '><td class="identity"><div class="identity-line">' +
      selectionBox + '<div class="ranking-identity-main">' +
      (isReference ? '<span class="ranking-reference-label">' + h(refStatus) + '</span>' : '') +
      '<div class="identity-name">' + (inResults ? '<span class="rank">' + (index + 1) + '</span>' : '') + name +
      '</div><span class="sub">' + h([row.team.name,position].filter(Boolean).join(" · ")) +
      (source ? '</span><span class="sub" title="'+h(source)+'">'+h(source) : '') +
      '</span></div><div class="actions">' + playerPin + actions + '</div></div></td>' +
      shownColumns.map(key=>isReference && !reference.current ?
        statCell(row,key,blankScales,pinned.indexOf(key),rankingSnapshotValue(row,key)) :
        statCell(row,key,isReference && !inResults ? blankScales : scales,pinned.indexOf(key))).join("") + '</tr>';
  };
  const referenceRow = reference ? renderRow(reference.row,reference.index,true) : "";
  const content = lastResults.slice(first,end).map((row,i)=>first+i === reference?.index ? "" : renderRow(row,first+i)).join("");
  const positional = profile === "goalkeeper" || $("position").value;
  const empty = positional ? "Nenhum jogador nesta posição para os filtros atuais. As posições vêm das fichas importadas ou da classificação manual." :
    "Nenhum jogador para estes filtros.";
  const body = referenceRow + (total ? content : '<tr><td class="empty" colspan="' + (columns.length + 1) + '">' + h(empty) + '</td></tr>');
  const table = $("ranking-table");
  if (keepHeader && table.tBodies.length) table.tBodies[0].innerHTML = body;
  else table.innerHTML = header + "<tbody>" + body + "</tbody>";
  layoutRankingPins();
  const activeFilters = !!rankingColumnPredicates(columns).length;
  $("toggle-ranking-filters").setAttribute("aria-expanded",String(showRankingFilters));
  $("toggle-ranking-filters").textContent = "Filtros por coluna" + (activeFilters ? " · ativos" : "");
  $("result-count").textContent = number.format(total) + (total === 1 ? " resultado" : " resultados");
  $("export-ranking").disabled = !total;
  renderPicked();
  if ($("ranking-cut-map-panel").open) renderCutMap();
  if ($("ranking-cut-funnel-panel").open) renderCutFunnel();
  drawRankingCoverage(columns);
}

function drawRankingCoverage(columns = rankingColumns()) {
  const cohort = base.results.filter(row=>!hiddenPlayers.has(row.player.id));
  renderRankingCoverage(cutFunnelModel(cohort,rankingFilterSteps(columns)));
}

function renderPicked() {
  const visible = new Set(lastResults.map(playerKey));
  const visiblePicked = [...visible].filter(id => pickedPlayers.has(id)).length;
  const total = pickedPlayers.size;
  const outside = total - visiblePicked;
  const all = $("pick-all");
  all.disabled = !visible.size;
  all.checked = visible.size > 0 && visiblePicked === visible.size;
  all.indeterminate = visiblePicked > 0 && !all.checked;
  $("batch-count").textContent = number.format(total) + (total === 1 ? " selecionado" : " selecionados") +
    (outside ? " · " + number.format(outside) + " fora do filtro atual" : "");
  $("hide-picked").disabled = !total;
  $("explore-picked").hidden = !total;
  const canReport = !!total || (rankReference?.row?.player && $("report-reference").checked);
  $("report-reference-option").hidden = !rankReference?.row?.player;
  $("export-picked-report").hidden = !canReport;
  $("export-picked-report").disabled = !canReport;
  $("visual-picked-report").hidden = !canReport;
  $("triage-picked-report").hidden = !canReport;
  $("clear-picked").hidden = !total;
}

function hidePlayers(ids) {
  for (const id of ids) {
    hiddenPlayers.add(id);
  }
  for (const key of pickedPlayers) {
    if (hiddenPlayers.has(rows.get(key)?.player.id)) pickedPlayers.delete(key);
  }
  selection = selection.filter(key => !hiddenPlayers.has(rows.get(key)?.player.id));
  if (persist(hiddenKey,[...hiddenPlayers])) {
    notice(ids.length === 1 ? "Jogador ocultado." : number.format(ids.length) + " jogadores ocultados.");
  }
  render();
  $("open-hidden").focus();
}

function activeHidden() {
  return [...new Map(base.results.filter(row => hiddenPlayers.has(row.player.id)).map(row => [row.player.id,row])).values()]
    .sort((a,b) => a.player.name.localeCompare(b.player.name,"pt-BR"));
}

function renderHidden() {
  const hidden = activeHidden();
  $("open-hidden").textContent = "Ocultos (" + hidden.length + ")";
  if (!$("hidden-dialog").open) return;
  $("hidden-list").innerHTML = hidden.map(row => '<li><span>' + h(row.player.name) + ' <span class="muted">· ' +
    h(row.team.name) + '</span></span><button type="button" class="btn" data-unhide-player="' +
    row.player.id + '" aria-label="Restaurar ' + h(row.player.name) + '">Restaurar</button></li>').join("") ||
    '<li class="muted">Nenhum jogador oculto nesta base.</li>';
  $("restore-hidden").disabled = !hidden.length;
}

function compareMetric(row, key) {
  const value = measurement(row, key);
  if (value === null || ["money","date","text","valuation"].includes(fields[key][1]) || !benchmark.includes(row)) return null;
  const values = benchmark.map(item => measurement(item, key)).filter(item => item !== null);
  if (values.length < 2) return null;
  const below = values.filter(item => item < value).length;
  const equal = values.filter(item => item === value).length;
  return {p:Math.round((below + (equal - 1) / 2) / (values.length - 1) * 100), n:values.length};
}

function compareColumns() {
  return [...new Set(unit === "percent" ? rankingColumns() : ["min","appearances",...activeColumns(),"rating"])];
}

function renderCompare() {
  const players = selection.map(key => rows.get(key)).filter(Boolean);
  const sorted = base.results.filter(row => !hiddenPlayers.has(row.player.id)).sort((a,b) => a.player.name.localeCompare(b.player.name,"pt-BR"));
  $("compare-select").innerHTML = Array.from({length:4}, (_, index) => {
    const chosen = selection[index];
    return '<label>Jogador ' + (index + 1) + '<select data-compare-slot="' + index + '"><option value="">Selecionar</option>' +
      sorted.map(row => {
        const key = playerKey(row);
        const text = exploreRowLabel(row) + " (" + row.player.id + ")";
        return '<option value="' + key + '"' + (key === chosen ? " selected" : "") + '>' + h(text) + '</option>';
      }).join("") + '</select></label>';
  }).join("");
  $("clear-compare").disabled = !players.length;
  $("export-compare-report").disabled = !players.length;
  $("visual-compare-report").disabled = !players.length;
  $("compare-card").hidden = !players.length;
  $("compare-note").textContent = "Referência dos percentis: " + profiles[profile].label + " · " +
    benchmark.length + " registros que atendem aos filtros do ranking. Cada métrica indica seu n válido.";
  renderCharts(players);
  if (!players.length) return;
  const columns = compareColumns();
  const scales = heatScales(columns);
  const header = "<thead><tr><th scope='col'>Métrica</th>" + players.map(row => '<th scope="col"><div class="compare-player">' + portrait(row) + '<div>' + playerButton(row) +
    '<span class="sub">' + h(row.team.name + (row._edition ? " · "+globalEntryLabel(row._edition) : "")) + '</span><button type="button" class="btn compare-similar" data-similar-reference="' +
    playerKey(row) + '" aria-label="Encontrar semelhantes a ' + h(row.player.name) +
    '">Semelhantes</button></div></div></th>').join("") + "</tr></thead>";
  const content = columns.map(key => "<tr><th scope='row'>" + h(metricLabel(key)) + "</th>" + players.map(row => {
    const both = unit === "rate" && fields[key][1] === "rate" && raw(row, key) !== null ? " · " + h(cell(row, key, "count")) + " total" : "";
    const pct = key === "min" ? null : compareMetric(row, key);
    return "<td" + statAttributes(row,key,scales,"") + ">" + h(cell(row, key)) + both + (pct ? '<span class="percentile"><span class="bar" aria-hidden="true"><i style="width:' +
      pct.p + '%"></i></span>P' + pct.p + ' · n=' + pct.n + '</span>' : "") + "</td>";
  }).join("") + "</tr>").join("");
  $("compare-table").innerHTML = header + "<tbody>" + content + "</tbody>";
}

function watchEntries() {
  return Object.entries(info.shortlist).sort((a,b) => a[1].name.localeCompare(b[1].name,"pt-BR"));
}

function renderShortlist() {
  const entries = watchEntries();
  $("export-shortlist").disabled = !entries.length;
  $("shortlist-body").innerHTML = entries.map(([id, entry]) => {
    const row = rows.get(entry.key) || base.results.find(item => String(item.player.id) === id);
    const name = row ? playerButton(row) : h(entry.name);
    const subtitle = row ? row.team.name + " · " + number.format(row.minutesPlayed) + " min" : entry.team + " · Fora da base ativa";
    return '<article class="panel"><h3>' + name + '</h3><p class="sub">' + h(subtitle) + '</p>' +
      '<label>Anotações<textarea data-watch-note="' + h(id) + '" maxlength="4000">' + h(info.scouts[id]?.note) +
      '</textarea></label><div class="actions"><button type="button" class="btn" data-remove-watch="' + h(id) +
      '">Remover da lista</button>' + (row && !hiddenPlayers.has(row.player.id) ? toggleButton(row, "compare") : "") + '</div></article>';
  }).join("") || '<p class="hint">Use a estrela no ranking para adicionar jogadores.</p>';
}

function render() {
  $("compare-counter").textContent = selection.length || "";
  $("shortlist-counter").textContent = Object.keys(info.shortlist).length || "";
  renderHidden();
  $("open-charts").hidden = !selection.length;
  if (view === "ranking" || view === "compare") {
    $("budget-filter").hidden = !base.results.some(row=>financial(row).salary != null);
    if ($("budget-filter").hidden) $("budget").value = "";
    renderRanking();
  }
  if (view === "compare") renderCompare();
  if (view === "shortlist") renderShortlist();
  if (view === "similar") renderSimilarity();
  if (view === "explore") renderExplore();
  if (view === "global-search") renderGlobalSearch();
  if (view === "sources") renderSourcesCatalog();
  if (view === "screening") renderScreening();
  if (view === "report") renderReport();
  if (view === "player") {
    if (!activePlayer || !rows.has(playerKey(activePlayer))) { setView(previousView === "player" ? "screening" : previousView); return; }
    detailActions();
  }
  syncRoute();
}

const workspaceViews = ["screening","shortlist","report","ranking","global-search","explore","compare","similar","sources","about","player"];

function setView(next) {
  if (!workspaceViews.includes(next)) next = "screening";
  if (next === "player" && view !== "player") previousView = view;
  view = next;
  for (const id of workspaceViews) {
    const section = $(id);
    if (section) section.hidden = id !== view;
  }
  document.querySelectorAll("[data-view]").forEach(button => {
    if (button.dataset.view === view) button.setAttribute("aria-current","page");
    else button.removeAttribute("aria-current");
  });
  if (next === "ranking" && profile !== rankingProfile) selectProfile(rankingProfile);
  else render();
}

function selectProfile(key) {
  profile = key;
  order = defaultOrder(key);
  renderControls();
  render();
}

function fillDetail(row) {
  activePlayer = row;
  const personal = scout(row);
  const money = financial(row);
  $("detail-name").textContent = row.player.name;
  profileDetail(row);
  $("detail-team").textContent = row.team.name + (row._edition ? " · "+globalEntryLabel(row._edition) : "") +
    " · ID " + row.player.id + " · " + (Number.isFinite(row.minutesPlayed) ? number.format(row.minutesPlayed) : "—") + " min";
  $("detail-position").value = personal.position || "";
  $("detail-note").value = personal.note || "";
  $("detail-salary").value = money.salary ?? "";
  $("detail-value").value = money.value ?? "";
  $("detail-contract").value = money.contract ?? "";
  $("detail-period-cost").value = periodCost(row) ?? "";
  detailActions();
  renderDetailSummary(row);
  renderDetailPerformance(row);
  $("detail-history-status").textContent = "";
  openPlayerPage(row);
  syncRoute();
}

function detailActions() {
  if (!activePlayer) return;
  $("detail-save").textContent = info.shortlist[activePlayer.player.id] ? "Remover da observação" : "Adicionar à observação";
  $("detail-compare").disabled = hiddenPlayers.has(activePlayer.player.id);
  $("detail-similar").disabled = hiddenPlayers.has(activePlayer.player.id);
  $("detail-compare").textContent = selection.includes(playerKey(activePlayer)) ? "Remover da comparação" : "Adicionar à comparação";
}

function toggleWatch(row) {
  const id = row.player.id;
  const watching = Boolean(info.shortlist[id]);
  if (watching) delete info.shortlist[id];
  else info.shortlist[id] = {name:row.player.name,team:row.team.name,key:playerKey(row)};
  if (persist(metaKey, info)) notice(watching ? "Jogador removido da lista." : "Jogador adicionado à observação.");
  detailActions();
  render();
}

function toggleCompare(key) {
  if (hiddenPlayers.has(rows.get(key)?.player.id)) return;
  if (selection.includes(key)) selection = selection.filter(item => item !== key);
  else if (selection.length < 4) selection.push(key);
  else { notice("A comparação comporta até quatro jogadores."); return; }
  detailActions();
  render();
}

function renderColumns() {
  $("pinned-column-summary").hidden = $("clear-ranking-pins").hidden = !rankColumnPins.length;
  $("pinned-column-summary").textContent = "Fixadas: " + rankColumnPins.map(key=>fields[key][0]).join(", ");
  const available = new Set(availableFinanceColumns());
  const selected = new Set(activeColumns(true));
  $("column-options").innerHTML = Object.entries(fields).filter(([key]) => key !== "min" && (!financeColumns.includes(key) || available.has(key)))
    .map(([key,value]) => '<label><input type="checkbox" data-column="' + key + '"' + (selected.has(key) ? " checked" : "") +
    '>' + h(value[0]) + '</label>').join("");
}

function csvValue(value) {
  let plain = value == null ? "" : String(value);
  if (typeof value === "string" && /^\s*[=+\-@\t\r\n]/.test(plain)) plain = "'" + plain;
  return '"' + plain.replaceAll('"','""') + '"';
}

function writeCsv(name, headers, lines) {
  const text = [headers, ...lines].map(line => line.map(csvValue).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", text], {type:"text/csv;charset=utf-8"}));
  const link = Object.assign(document.createElement("a"), {href:url,download:name});
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvMetric(row, key) {
  const value = measurement(row, key);
  if (value === null) return "";
  if (fields[key][1] === "valuation") return value.currency + " " + String(value.value).replace(".",",");
  return typeof value === "number" ? String(Math.round(value * 10000) / 10000).replace(".",",") : value;
}

function exportRanking() {
  const columns = orderRankingPins(rankingColumns(),rankColumnPins);
  writeCsv("scout90-ranking.csv", ["ID jogador","Jogador","ID clube","Clube",...(base.combined?["Competição","Temporada"]:[]),"Posição", ...columns.map(key => metricLabel(key))],
    lastResults.map(row => [row.player.id,row.player.name,row.team.id,row.team.name,...(base.combined?[row._edition.competition,row._edition.season]:[]),scout(row).position,
      ...columns.map(key => csvMetric(row, key))]));
}

function exportWatch() {
  writeCsv("scout90-observacao.csv", ["ID jogador","Jogador","Clube","Posição","Minutos","Salário mensal (R$)","Valor estimado (R$)","Fim de contrato","Anotações"],
    watchEntries().map(([id, entry]) => {
      const row = rows.get(entry.key) || base.results.find(item => String(item.player.id) === id);
      const money = row ? financial(row) : info.finance[entry.key] || {};
      return [id,row?.player.name ?? entry.name,row?.team.name ?? entry.team,info.scouts[id]?.position,row?.minutesPlayed,
        money.salary == null ? "" : String(money.salary).replace(".",","),money.value == null ? "" : String(money.value).replace(".",","),
        money.contract,info.scouts[id]?.note];
    }));
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  const data = button.dataset;
  if (data.view) setView(data.view);
  if (data.profile) {
    rankingProfile = data.profile;
    selectProfile(data.profile);
    $("profiles").querySelector('[aria-pressed="true"]').focus();
  }
  if (data.unit) {
    unit = data.unit;
    renderControls();
    render();
    $("unit").querySelector('[aria-pressed="true"]').focus();
  }
  if (data.sort) {
    order = {key:data.sort,asc:order.key === data.sort ? !order.asc : ["money","date","valuation"].includes(fields[data.sort][1])};
    render();
    $("ranking-table").querySelector('[aria-sort] button').focus();
  }
  if (data.pinReference) toggleRankingReference(data.pinReference);
  if (data.pinColumn) toggleRankingColumn(data.pinColumn);
  if (data.player) fillDetail(rows.get(data.player));
  if (data.similarReference) startSimilarity(rows.get(data.similarReference));
  if (data.watch) {
    toggleWatch(rows.get(data.watch));
    document.querySelector('[data-watch="' + data.watch + '"]')?.focus();
  }
  if (data.compare) {
    toggleCompare(data.compare);
    const section = $(view);
    section.querySelector('[data-compare="' + data.compare + '"]')?.focus();
  }
  if (data.removeWatch) {
    delete info.shortlist[data.removeWatch];
    if (persist(metaKey,info)) notice("Jogador removido da lista.");
    render();
  }
  if (data.hidePlayer) hidePlayers([Number(data.hidePlayer)]);
  if (data.unhidePlayer) {
    hiddenPlayers.delete(Number(data.unhidePlayer));
    persist(hiddenKey,[...hiddenPlayers]);
    render();
    ($("hidden-list").querySelector("button") || $("hidden-dialog").querySelector("[data-close]")).focus();
  }
  if (data.close) $(data.close).close();
});

$("position").innerHTML = positionsOptions("Todas as posições",positions.filter(position=>position !== "Goleiro"));
$("detail-position").innerHTML = positionsOptions("Sem posição cadastrada");
for (const id of ["search","minutes","budget"]) $(id).addEventListener("input", render);
for (const id of ["team","position"]) $(id).addEventListener("change", render);
for (const id of personalInputs) $(id).addEventListener("input",render);

for (const [panel,draw] of [["ranking-cut-map-panel",()=>renderCutMap()],["ranking-cut-funnel-panel",()=>renderCutFunnel()]]) {
  $(panel).addEventListener("toggle",event=>{ if (event.currentTarget.open) draw(); });
}

$("ranking-coverage-panel").addEventListener("toggle",event=>{
  if (event.currentTarget.open) drawRankingCoverage();
});
$("open-ranking-coverage").addEventListener("click",()=>{
  const panel=$("ranking-coverage-panel");
  panel.open=true;
  panel.querySelector("summary").focus({preventScroll:true});
  panel.scrollIntoView({block:"start"});
});

$("toggle-ranking-filters").addEventListener("click", () => {
  showRankingFilters = !showRankingFilters;
  renderRanking();
});

$("ranking-table").addEventListener("input", event => {
  const input = event.target;
  const {rankingFilter, bound} = input.dataset;
  if (!rankingFilter || input.validity.badInput) return;
  const id = rankingFilterId(rankingFilter,bound);
  if (input.value) rankingFilters.set(id,input.value);
  else rankingFilters.delete(id);
  renderRanking({keepHeader:true});
});

$("clear-filters").addEventListener("click", () => {
  for (const id of ["search","team","position","budget",...personalInputs]) $(id).value = "";
  $("minutes").value = base.combined ? 0 : 900;
  rankingFilters.clear();
  render();
});
function applyPicked(records, checked) {
  for (const row of records) {
    if (checked) pickedPlayers.add(playerKey(row));
    else pickedPlayers.delete(playerKey(row));
  }
  for (const input of $("ranking-table").querySelectorAll("[data-pick-player]")) {
    input.checked = pickedPlayers.has(input.dataset.pickRow);
  }
  renderPicked();
}

$("ranking-table").addEventListener("change", event => {
  if (event.target.id !== "pick-all") return;
  pickAnchor = null;
  applyPicked(lastResults,event.target.checked);
});

$("ranking-table").addEventListener("click", event => {
  const key = event.target.dataset.pickRow;
  if (!key) return;
  const index = lastResults.findIndex(row => playerKey(row) === key);
  if (index === -1) return;
  const from = event.shiftKey && pickAnchor
    ? lastResults.findIndex(row => playerKey(row) === pickAnchor.key) : -1;
  if (from === -1) {
    pickAnchor = {key,checked:event.target.checked};
    applyPicked([lastResults[index]],pickAnchor.checked);
    return;
  }
  const start = Math.min(from,index);
  const end = Math.max(from,index);
  applyPicked(lastResults.slice(start,end + 1),pickAnchor.checked);
});

$("hide-picked").addEventListener("click",() => {
  const ids = [...pickedPlayers].map(key=>rows.get(key)?.player.id).filter(id=>id != null);
  if (ids.length) hidePlayers([...new Set(ids)]);
});
$("clear-picked").addEventListener("click",() => {
  pickedPlayers.clear();
  pickAnchor = null;
  renderRanking();
  $("pick-all").focus();
});
$("heat-toggle").addEventListener("change",renderRanking);
$("open-charts").addEventListener("click",() => setView("compare"));
$("explore-picked").addEventListener("click",() => {
  setView("explore");
  $("explore-heatmap-heading").focus();
});
$("open-hidden").addEventListener("click",() => {
  $("hidden-dialog").showModal();
  renderHidden();
});
$("restore-hidden").addEventListener("click",() => {
  for (const row of activeHidden()) hiddenPlayers.delete(row.player.id);
  persist(hiddenKey,[...hiddenPlayers]);
  render();
  $("hidden-dialog").querySelector("[data-close]").focus();
});

function exportLocalScoutReport(players,origin,columns,withTotals=false) {
  void exportScoutReport(players.map(row=>({row,entry:row._edition ?? base})),{origin,columns,mode:unit,withTotals});
}

function pickedRankingReportRecords() {
  const players = [...new Set([...lastResults.map(playerKey),...pickedPlayers])].filter(key=>pickedPlayers.has(key))
    .map(key=>rows.get(key)).filter(row=>row && !hiddenPlayers.has(row.player.id));
  return reportRecordsWithRankingReference(players,base,$("report-reference").checked ? rankReference : null,rows);
}
$("report-reference").addEventListener("change",renderPicked);
$("export-picked-report").addEventListener("click",()=>{
  const columns = rankingColumns();
  const steps = rankingFilterSteps(columns);
  // O anexo traz todas as métricas do perfil, mesmo com a tabela em Essenciais.
  void exportScoutReport(pickedRankingReportRecords(),{origin:"Ranking",columns:activeColumns(false,true),mode:unit,
    criteria:steps.filter(step=>!step.private).map(step=>step.label),
    notes:steps.some(step=>step.private) ? ["Filtros financeiros ficaram fora do relatório."] : []});
});
$("export-compare-report").addEventListener("click",()=>{
  exportLocalScoutReport(selection.map(key=>rows.get(key)).filter(Boolean),"Comparador",
    [...new Set(["min","appearances",...activeColumns(false,true)])],true);
});
$("visual-picked-report").addEventListener("click",()=>{
  openRankingVisualReport([], "Jogadores",rankingColumns(),pickedRankingReportRecords());
});
$("visual-compare-report").addEventListener("click",()=>{
  openRankingVisualReport(selection.map(key=>rows.get(key)).filter(Boolean),"Comparador",compareColumns());
});
$("clear-compare").addEventListener("click", () => { selection = []; render(); });
$("compare-select").addEventListener("change", event => {
  const slot = Number(event.target.dataset.compareSlot);
  const next = event.target.value;
  if (next && selection.includes(next)) {
    notice("Esse registro já está no comparador.");
    renderCompare();
  } else {
    if (next) selection[Math.min(slot,selection.length)] = next;
    else selection.splice(slot,1);
    render();
  }
  $("compare-select").querySelector('[data-compare-slot="' + slot + '"]').focus();
});
$("shortlist-body").addEventListener("input", event => {
  const id = event.target.dataset.watchNote;
  if (!id) return;
  info.scouts[id] = {...info.scouts[id],note:event.target.value};
  persist(metaKey,info);
});
$("detail-save").addEventListener("click", () => toggleWatch(activePlayer));
$("detail-compare").addEventListener("click", () => toggleCompare(playerKey(activePlayer)));
$("detail-similar").addEventListener("click", () => startSimilarity(activePlayer));
$("player-form").addEventListener("submit", event => {
  event.preventDefault();
  const parseInput = id => $(id).value === "" ? null : $(id).valueAsNumber;
  info.scouts[activePlayer.player.id] = {position:$("detail-position").value,note:$("detail-note").value};
  const periodCosts = {...financial(activePlayer).periodCosts};
  const cost = parseInput("detail-period-cost");
  const period = activePlayer._edition?.snapshot ?? snapshot;
  if (cost === null) delete periodCosts[period];
  else periodCosts[period] = cost;
  financeCache = rankingHeatCache = null;
  info.finance[playerClubKey(activePlayer)] = {salary:parseInput("detail-salary"),
    value:parseInput("detail-value"),contract:$("detail-contract").value,periodCosts};
  if (persist(metaKey,info)) notice("Ficha atualizada.");
  render();
});

$("open-columns").addEventListener("click", () => {
  renderColumns();
  $("columns-dialog").showModal();
});
$("clear-ranking-pins").addEventListener("click",()=>{
  rankColumnPins = [];
  persist(rankColumnsPinKey,rankColumnPins);
  renderRanking();
  renderColumns();
  $("restore-columns").focus();
});
$("column-options").addEventListener("change", event => {
  const key = event.target.dataset.column;
  const current = activeColumns(true);
  const columns = event.target.checked ? [...current,key] : current.filter(column => column !== key);
  custom.set(profile, columns);
  saveColumns(profile);
  if (order.key !== "min" && !columns.includes(order.key)) order = {key:"min",asc:false};
  render();
});
$("restore-columns").addEventListener("click", () => {
  custom.delete(profile);
  saveColumns(profile);
  selectProfile(profile);
  renderColumns();
});
$("export-ranking").addEventListener("click", exportRanking);
$("export-shortlist").addEventListener("click", exportWatch);
