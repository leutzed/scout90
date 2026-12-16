"use strict";

function rankingPositionKnown(row) {
  const bio = athlete(row);
  return !!(scout(row).position || bio.position || bio.positionsDetailed?.length || row.saves > 0);
}

function coverageValuePresent(value) {
  return typeof value === "number" ? Number.isFinite(value) :
    typeof value === "string" && value.trim().length > 0;
}

function coverageRows(cohort,fields) {
  return fields.map(({label,read})=>{
    let present=0;
    for (const row of cohort) if (coverageValuePresent(read(row))) present++;
    return {label,total:cohort.length,present,missing:cohort.length-present};
  });
}

function coverageFilterLoss(model) {
  return model.transitions.filter(step=>step.missing>0).sort((a,b)=>b.missing-a.missing);
}

function coverageText(model) {
  const losses=coverageFilterLoss(model);
  if (!losses.length) return "";
  const lost=losses.reduce((total,step)=>total+step.missing,0);
  const most=losses[0];
  const soleReason=!model.kept && most.missing===most.entering;
  return (soleReason
    ? number.format(most.missing) + " de " + number.format(most.entering) + " registros chegaram a “" + most.label + "” sem dado para esse filtro. A etapa zerou o recorte."
    : number.format(lost) + " registros ficaram de fora por falta de dado, não por falhar no valor exigido. Maior perda: “" +
      most.label + "” (" + number.format(most.missing) + ").");
}

function coverageRankingFields() {
  const explicit=[
    {label:"Posição identificada (inclui grupo e inferência de goleiro)",read:row=>rankingPositionKnown(row) ? 1 : null},
    {label:"Função detalhada (ficha ou classificação manual)",read:row=>
      scout(row).position || (athlete(row).positionsDetailed?.length ? 1 : null)},
    {label:"Nacionalidade",read:row=>athlete(row).nationality},
    {label:"Pé preferido",read:row=>athlete(row).preferredFoot},
    {label:"Altura",read:row=>athlete(row).heightCm},
    {label:"Data de nascimento",read:row=>athlete(row).birthDate},
    {label:"Minutos jogados",read:row=>row.minutesPlayed},
    {label:"xG informado",read:row=>row.expectedGoals}
  ];
  const metrics=["key","chances","aerialPct","tacklePct","minutesPerContribution","shotsPerGoal"]
    .filter(key=>Object.hasOwn(fields,key))
    .map(key=>({label:metricLabel(key,"rate"),read:row=>measurement(row,key,"rate")}));
  return [...explicit,...metrics];
}

function renderRankingCoverage(model) {
  const alert=$("ranking-coverage-alert");
  const warning=coverageText(model);
  if (alert.textContent!==warning) alert.textContent=warning;
  $("ranking-coverage-notice").hidden=!warning;
  if (!$("ranking-coverage-panel").open) return;
  const target=$("ranking-coverage");
  const all=base.results;
  if (!all.length) {
    target.textContent="Não há registros disponíveis nesta base.";
    return;
  }
  const fields=coverageRows(all,coverageRankingFields());
  const losses=coverageFilterLoss(model);
  const scope=h([$("competition-select").selectedOptions[0]?.textContent,$("dataset").selectedOptions[0]?.textContent].filter(Boolean).join(" · ") || "Base ativa");
  const fmt=value=>number.format(value);
  const rows=fields.map(({label,total,present,missing})=>{
    const pct=100*present/total;
    const shown=(present&&pct<1 ? "<1" : missing&&pct>99 ? ">99" : fmt(Math.round(pct)))+"%";
    return '<li class="coverage-row"><div><strong>' + h(label) + '</strong><b>' + h(shown) +
      '</b></div><div class="coverage-meter" aria-hidden="true"><span style="width:' + pct.toFixed(3) +
      '%"></span></div><small>' + fmt(present) + ' com dado · ' + fmt(missing) + ' sem valor utilizável</small></li>';
  }).join("");
  const affected=losses.length ? '<h4>Dados ausentes nos filtros atuais</h4><ul class="coverage-losses">' +
    losses.map(step=>'<li><strong>'+h(step.label)+'</strong><span>'+fmt(step.missing)+' de '+fmt(step.entering)+
    ' sem dado ao chegar neste filtro</span></li>').join("")+'</ul>' : "";
  target.innerHTML='<p class="hint"><strong>'+scope+' · '+fmt(all.length)+' registros</strong><br>Visão da base carregada, antes dos filtros e incluindo ocultos. Um registro representa um jogador por clube. Perfis importados neste navegador podem alterar os totais.</p>'+
    affected+'<h4>Cobertura da base por campo</h4><ul class="coverage-grid">'+rows+
    '</ul><p class="hint">Zero informado conta como dado. Uma taxa que não pode ser calculada, por exemplo por falta de tentativas ou por denominador zero, aparece como sem valor utilizável.</p>';
}
