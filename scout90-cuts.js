"use strict";

const savedCutsKey = "scout90.ranking-cuts.v1";
const cutInputIds = ["search","team","position","minutes","budget",...personalInputs];

function readRankingCuts() {
  const cuts = readLocal(savedCutsKey,[]);
  return Array.isArray(cuts) ? cuts.filter(cut=>cut?.version === 1 && typeof cut.name === "string" &&
    typeof cut.id === "string" && typeof cut.baseId === "string") : [];
}

function captureRankingCut(name) {
  return {version:1,id:crypto.randomUUID(),name,baseId:activeBaseId,competition:base.competition,season:base.season,
    profile:rankingProfile,unit,order:{...order},
    inputs:Object.fromEntries(cutInputIds.map(id=>[id,$(id).value])),
    columnFilters:[...rankingFilters],columns:custom.get(rankingProfile)?.slice() ?? null,
    showFilters:showRankingFilters,marked:[...pickedPlayers]};
}

function restoreCutWorkspace(cut, withMarked) {
  rankingProfile = rankingProfileKeys.includes(cut.profile) ? cut.profile : "overview";
  profile = rankingProfile;
  unit = ["rate","count","percent"].includes(cut.unit) ? cut.unit : "rate";
  order = {key:Object.hasOwn(fields,cut.order?.key) ? cut.order.key : "min",asc:cut.order?.asc === true};
  if (Array.isArray(cut.columns)) custom.set(profile,[...new Set(cut.columns.filter(key=>key !== "min" && Object.hasOwn(fields,key)))]);
  else custom.delete(profile);
  rankingFilters.clear();
  if (Array.isArray(cut.columnFilters)) for (const pair of cut.columnFilters) {
    if (Array.isArray(pair) && typeof pair[0] === "string" && typeof pair[1] === "string") rankingFilters.set(...pair.slice(0,2));
  }
  showRankingFilters = cut.showFilters === true;
  const warnings = [];
  for (const id of cutInputIds) {
    const value = cut.inputs?.[id];
    const input = $(id);
    input.value = typeof value === "string" ? value : id === "minutes" ? "900" : "";
    if (typeof value === "string" && value && input.value !== value) {
      input.value = "";
      warnings.push(input.labels?.[0]?.childNodes[0]?.textContent?.trim() || id);
    }
  }
  if (cut.inputs?.budget && !base.results.some(row=>financial(row).salary != null)) warnings.push("Teto salarial");
  pickedPlayers.clear();
  pickAnchor = null;
  const marked = withMarked && Array.isArray(cut.marked) ? new Set(cut.marked) : new Set();
  for (const key of marked) {
    const row = rows.get(key);
    if (row && !hiddenPlayers.has(row.player.id)) pickedPlayers.add(key);
  }
  const skipped = marked.size - pickedPlayers.size;
  if (skipped) warnings.push(number.format(skipped) + " registro(s) marcado(s) estão ocultos ou já não estão na base");
  renderControls();
  setView("ranking");
  return warnings;
}

function renderCutPicker(selectId) {
  const select = $("saved-ranking-cuts");
  select.replaceChildren(new Option("Escolha um recorte…",""));
  for (const cut of readRankingCuts().sort((a,b)=>a.name.localeCompare(b.name,"pt-BR"))) {
    const option = new Option([cut.name,cut.competition,cut.season].filter(Boolean).join(" · "),cut.id);
    select.add(option);
  }
  select.value = selectId || "";
  updateCutActions();
}

function updateCutActions() {
  const cut = readRankingCuts().find(item=>item.id === $("saved-ranking-cuts").value);
  $("open-ranking-cut").disabled = !cut;
  $("rerun-ranking-cut").disabled = !cut;
  $("delete-ranking-cut").disabled = !cut;
  $("ranking-cut-meta").textContent = cut ? number.format(Array.isArray(cut.marked) ? cut.marked.length : 0) + " registro(s) marcado(s)." : "";
  $("delete-ranking-cut").textContent = "Excluir";
  $("delete-ranking-cut").dataset.confirm = "";
  return cut;
}

$("show-ranking-cuts").addEventListener("click",()=>{
  $("save-ranking-cut-form").hidden = !activeBaseId || libraryBusy;
  $("ranking-cut-name").value = "";
  $("ranking-cut-message").textContent = "";
  renderCutPicker();
  $("ranking-cuts-dialog").showModal();
});
$("saved-ranking-cuts").addEventListener("change",()=>{
  $("ranking-cut-message").textContent = "";
  updateCutActions();
});
$("save-ranking-cut-form").addEventListener("submit",event=>{
  event.preventDefault();
  if (!activeBaseId || libraryBusy) return;
  const name = $("ranking-cut-name").value.trim();
  if (!name) {
    $("ranking-cut-message").textContent = "Dê um nome para o recorte.";
    return;
  }
  const cuts = readRankingCuts();
  if (cuts.some(cut=>normalized(cut.name) === normalized(name))) {
    $("ranking-cut-message").textContent = "Já existe um recorte com esse nome. Use outro nome.";
    return;
  }
  const cut = captureRankingCut(name);
  if (!persist(savedCutsKey,[...cuts,cut])) {
    $("ranking-cut-message").textContent = "Não foi possível salvar no navegador. O recorte não foi gravado.";
    return;
  }
  $("ranking-cut-name").value = "";
  renderCutPicker(cut.id);
  $("ranking-cut-message").textContent = "Recorte salvo neste navegador.";
});
$("delete-ranking-cut").addEventListener("click",()=>{
  const button = $("delete-ranking-cut");
  const id = $("saved-ranking-cuts").value;
  if (!id) return;
  if (button.dataset.confirm !== id) {
    button.dataset.confirm = id;
    button.textContent = "Confirmar exclusão";
    $("ranking-cut-message").textContent = "Confirme para excluir o recorte salvo. A base de jogadores não muda.";
    return;
  }
  if (persist(savedCutsKey,readRankingCuts().filter(cut=>cut.id !== id))) {
    renderCutPicker();
    $("ranking-cut-message").textContent = "Recorte excluído.";
  } else $("ranking-cut-message").textContent = "Não foi possível excluir o recorte.";
});

async function loadRankingCut(withMarked) {
  const cut = updateCutActions();
  if (!cut) return;
  const message = $("ranking-cut-message");
  if (!library.has(cut.baseId) && !combinedSeasons().some(e=>e.id===cut.baseId)) {
    message.textContent = "A competição e temporada deste recorte não estão disponíveis.";
    return;
  }
  const dialog = $("ranking-cuts-dialog");
  const controls = [...dialog.querySelectorAll("button,input,select")].map(control=>[control,control.disabled]);
  for (const [control] of controls) control.disabled = true;
  const keepOpen = event=>event.preventDefault();
  dialog.addEventListener("cancel",keepOpen);
  message.textContent = "Carregando a base do recorte…";
  try {
    if (activeBaseId !== cut.baseId) await selectBase(cut.baseId);
    if (activeBaseId !== cut.baseId) {
      message.textContent = "Não consegui carregar a base. Tente novamente sem alterar o recorte salvo.";
      return;
    }
    const warnings = restoreCutWorkspace(cut,withMarked);
    const summary = withMarked ? "Recorte reaberto: " + cut.name + "." : "Só os filtros foram reaplicados. Os marcados originais continuam no recorte salvo.";
    $("ranking-cut-result").textContent = warnings.length ? summary + " Não restaurado: " + warnings.join("; ") + "." : summary;
    dialog.close();
    $("show-ranking-cuts").focus();
  } catch {
    message.textContent = "Não foi possível reabrir o recorte.";
  } finally {
    dialog.removeEventListener("cancel",keepOpen);
    for (const [control,disabled] of controls) control.disabled = disabled;
  }
}

$("open-ranking-cut").addEventListener("click",()=>loadRankingCut(true));
$("rerun-ranking-cut").addEventListener("click",()=>loadRankingCut(false));
$("new-ranking-cut").addEventListener("click",()=>{
  restoreCutWorkspace({},false);
  $("ranking-cuts-dialog").close();
  $("ranking-cut-result").textContent = "Nova análise na mesma base. Os recortes salvos e os jogadores ocultos foram mantidos.";
  $("show-ranking-cuts").focus();
});
