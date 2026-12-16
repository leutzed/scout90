"use strict";

const historyMetricGroups = {
  G:["saves","saveRate","passPct"], D:["clearances","intercept","aerialPct"],
  fullback:["tackles","cross","passPct"], M:["key","finalThird","passPct"],
  F:["goals","shotsOn","aerialPct"], winger:["dribbles","key","cross"],
  overview:["goals","key","tackles"]
};

function historyMetricKeys(position) {
  const {group,roles,manual} = position;
  if (manual === "Lateral" || (group === "D" && roles.some(role=>["DL","DR","LB","RB","LWB","RWB"].includes(role)) &&
      !roles.some(role=>["CB","DC"].includes(role)))) return ["min",...historyMetricGroups.fullback];
  if (manual === "Ponta" || (group === "F" && roles.some(role=>["LW","RW","LM","RM"].includes(role)) &&
      !roles.some(role=>["CF","ST"].includes(role)))) return ["min",...historyMetricGroups.winger];
  return ["min",...(Object.hasOwn(historyMetricGroups,group) ? historyMetricGroups[group] : historyMetricGroups.overview)];
}

function historyValues(items,keys) {
  return items.map(({record,row})=>{
    const values = Object.fromEntries(keys.map(key=>{
      const value = row ? measurement(row,key,"rate") : key === "min" ? record.row.minutesPlayed : null;
      return [key,Number.isFinite(value) ? value : null];
    }));
    return {record,values,available:!!row,small:Number.isFinite(values.min) && values.min < 900};
  });
}

function historyMetricMarkup(items,key,selectedKey) {
  const label = metricLabel(key,"rate");
  const max = fields[key][1] === "percent" ? 100 : Math.max(0,...items.map(item=>item.values[key] ?? 0));
  const bars = items.map(({record,values,small,available})=>{
    const selected = record.key === selectedKey;
    const value = values[key];
    const missing = value === null;
    const scale = !missing && max > 0 ? Math.max(0,Math.min(100,100*value/max)) : 0;
    const valueLabel = missing ? (available ? "Sem dado" : "Base indisponível") : formatted(value,key,"rate");
    const tags = (selected ? '<b class="history-current">Recorte atual</b>' : "") +
      (small ? '<span class="history-low">Amostra curta</span>' : "");
    const bar = missing ? "" : '<span aria-hidden="true" class="history-meter"><span style="width:' +
      scale.toFixed(1) + '%"></span></span>';
    return '<li class="history-row' + (selected ? ' is-current' : '') + '"><div class="history-line">' +
      '<div><strong>' + h(record.row.team.name) + '</strong><span class="sub">' + h(globalEntryLabel(record.entry)) +
      '</span>' + tags + '</div><strong class="history-number">' + h(valueLabel) + '</strong></div>' + bar + '</li>';
  }).join("");
  return '<section class="history-metric"><h4>' + h(label) + '</h4><ul>' + bars + '</ul></section>';
}

const historyRecordCache = new WeakMap();
let historyChartRequest = 0;

function historyLoadRecord(record) {
  if (!historyRecordCache.has(record)) {
    const request = Promise.resolve().then(()=>loadGlobalRecord(record)).then(row=>{
      if (!row) historyRecordCache.delete(record);
      return row;
    },()=>{
      historyRecordCache.delete(record);
      return null;
    });
    historyRecordCache.set(record,request);
  }
  return historyRecordCache.get(record);
}

async function renderGlobalHistoryChart(reference) {
  const container = $("global-history-chart");
  if (!container) return;
  const request = ++historyChartRequest;
  const dialog = $("global-detail-dialog");
  const id = reference.row.player.id;
  const records = globalByPlayer.get(id) || [reference];
  container.hidden = false;
  const heading = '<h3>Histórico visual por clube e temporada</h3>';
  container.innerHTML = heading + '<p class="hint" role="status">Carregando os recortes do jogador…</p>';
  const items = await Promise.all(records.map(async record=>({record,row:await historyLoadRecord(record)})));
  if (request !== historyChartRequest || globalDetailKey !== reference.key || !dialog.open) return;
  const keys = historyMetricKeys(globalPosition(reference,globalBiography(reference)));
  const data = historyValues(items,keys);
  const context = 'Cada barra representa um clube, competição e temporada. Compare dentro da mesma métrica: percentuais de 0 a 100; outras barras relativas ao maior valor exibido. Sem ajuste de força de liga.';
  const shortSamples = data.some(item=>item.small) ? ' Amostra curta: menos de 900 minutos.' : '';
  const warnings = data.some(item=>!item.available) ? ' Em base indisponível, a minutagem vem do índice, quando existe.' : '';
  const indexes = globalFailed.length ? ' Alguns índices não carregaram, então o histórico pode estar incompleto.' : '';
  container.innerHTML = heading + '<p class="hint">' + h(context + shortSamples + warnings + indexes) +
    '</p><div class="history-grid">' + keys.map(key=>historyMetricMarkup(data,key,reference.key)).join("") + '</div>';
}
