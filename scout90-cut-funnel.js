"use strict";

function cutFunnelModel(cohort, steps) {
  const total = cohort.length;
  let remaining = cohort;
  const transitions = [];
  for (const step of steps) {
    const pass = [];
    let fail = 0;
    let missing = 0;
    for (const row of remaining) {
      const result = step.evaluate(row);
      if (result === "pass") pass.push(row);
      else if (result === "missing") missing++;
      else fail++;
    }
    transitions.push({label:step.label, entering:remaining.length, kept:pass.length, fail, missing});
    remaining = pass;
  }
  return {total, kept:remaining.length, transitions};
}

function renderCutFunnel(steps, cohort) {
  const target = $("ranking-cut-funnel");
  if (!target || $("ranking-cut-funnel-panel")?.open === false) return;
  steps ??= rankingFilterSteps(rankingColumns());
  cohort ??= base.results.filter(row=>!hiddenPlayers.has(row.player.id));
  const model = cutFunnelModel(cohort,steps);
  const fmt = value=>number.format(value);
  if (!model.total) {
    target.textContent = "Nenhum registro disponível na base ativa após excluir os ocultos.";
    return;
  }

  const bar = (name,count)=>count ?
    '<span class="cut-funnel-' + name + '" style="width:' + (100 * count / model.total).toFixed(4) + '%"></span>' : "";
  const row = ({label,kept,fail,missing}, opening=false)=>{
    const reasons = [];
    if (fail) reasons.push(fmt(fail) + " fora do critério");
    if (missing) reasons.push(fmt(missing) + " sem dado");
    return '<li class="cut-funnel-step"><div class="cut-funnel-heading"><span>' + h(label) +
      '</span><strong>' + fmt(kept) + '</strong></div><div aria-hidden="true" class="cut-funnel-bar">' +
      bar("kept",kept) + bar("failed",fail) + bar("missing",missing) +
      '</div><div class="cut-funnel-caption">' + (opening ? "Exclui os registros ocultos." :
        reasons.length ? reasons.join(" · ") : "Nenhuma eliminação nesta etapa.") + '</div></li>';
  };
  target.innerHTML = '<p class="cut-funnel-final"><strong>' + fmt(model.kept) + ' de ' + fmt(model.total) +
    '</strong> registros passaram</p><p class="hint">Cada registro é um jogador por clube no recorte da base. As etapas seguem a ordem exibida; ' +
    'cada eliminação aparece apenas no primeiro critério em que ocorreu. Todas as barras usam a mesma escala, com base no total inicial.</p>' +
    '<ol class="cut-funnel-list">' + row({label:"Base de partida",kept:model.total,fail:0,missing:0},true) +
    model.transitions.map(step=>row(step)).join("") + '</ol>';
}
