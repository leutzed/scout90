"use strict";

const rankPinKey = "scout90.ranking-reference.v1";
const rankColumnsPinKey = "scout90.ranking-columns-pinned.v1";
const rankColumnPinLimit = 3;
let rankReference = readLocal(rankPinKey,null);
const savedRankingPins = readLocal(rankColumnsPinKey,[]);
let rankColumnPins = Array.isArray(savedRankingPins) ? [...new Set(savedRankingPins.filter(key=>Object.hasOwn(fields,key)))].slice(0,rankColumnPinLimit) : [];

function orderRankingPins(columns,pins) {
  const shown = pins.filter(key=>columns.includes(key));
  return [...shown,...columns.filter(key=>!shown.includes(key))];
}

function rankingReferenceRecord(pin,baseId,byKey,results) {
  if (!pin?.row?.player || !pin.row.team) return null;
  const current = pin.baseId === baseId ? byKey.get(pin.key) : null;
  const row = current || pin.row;
  const index = current ? results.indexOf(current) : -1;
  return {row,current:Boolean(current),index};
}

function reportRecordsWithRankingReference(players,entry,pin,byKey) {
  const records = players.map(row=>({row,entry:row._edition ?? entry}));
  const reference = rankingReferenceRecord(pin,entry.id,byKey,players);
  if (!reference) return records;
  if (reference.index >= 0) records.splice(reference.index,1);
  return [{row:reference.row,entry:reference.current ? reference.row._edition ?? entry : {
    id:pin.baseId,competition:pin.competition,season:pin.season
  },bio:reference.current ? undefined : pin.athlete ?? {},pinned:true,usesSnapshot:!reference.current},...records];
}

function rankingPinIcon() {
  return '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 4 5 5-3 1-4 4v3l-6-6h3l4-4zM10 14l-6 6"/></svg>';
}

function rankingPinControl(kind,key,label,pressed) {
  return '<button type="button" class="ranking-pin-control" data-pin-' + kind + '="' + h(key) + '" aria-label="' +
    h(label) + '" title="' + h(label) + '" aria-pressed="' + pressed + '">' + rankingPinIcon() + '</button>';
}

function toggleRankingReference(key) {
  if (key === "clear" || (rankReference?.baseId === activeBaseId && rankReference.key === key)) {
    rankReference = null;
  } else {
    const row = rows.get(key);
    if (!row) return;
    const source = row._edition ?? base;
    rankReference = {key,baseId:activeBaseId,competition:source.competition,season:source.season,row,athlete:athlete(row)};
  }
  persist(rankPinKey,rankReference);
  renderRanking();
  const buttons = $("ranking-table").querySelectorAll("[data-pin-reference]");
  ([...buttons].find(button=>button.dataset.pinReference === (rankReference ? "clear" : key)) ||
    $("ranking-scroll")).focus({preventScroll:true});
}

function toggleRankingColumn(key) {
  if (!rankingColumns().includes(key)) return;
  if (rankColumnPins.includes(key)) rankColumnPins = rankColumnPins.filter(item=>item !== key);
  else if (rankColumnPins.length < rankColumnPinLimit) rankColumnPins = [...rankColumnPins,key];
  else { notice("Você pode fixar até três colunas de métricas. Desfixe uma para trocar."); return; }
  persist(rankColumnsPinKey,rankColumnPins);
  $("ranking-scroll").scrollLeft = 0;
  renderRanking();
  $("ranking-table").querySelector('[data-pin-column="' + key + '"]')?.focus({preventScroll:true});
}

function rankingPinOffsets(widths,identityWidth,viewportWidth) {
  let left = identityWidth;
  const offsets = [];
  // Preserve room to scroll the remaining metrics even on a narrow screen.
  for (const width of widths) {
    if (left + width > viewportWidth - 60) break;
    offsets.push(left);
    left += width;
  }
  return offsets;
}

function layoutRankingPins() {
  const table = $("ranking-table"), scroll = $("ranking-scroll");
  if (!scroll.clientWidth || !table.tHead) return;
  const head = table.tHead.rows[0];
  const pinned = [...head.querySelectorAll("[data-pinned-index]")];
  const offsets = rankingPinOffsets(pinned.map(cell=>cell.getBoundingClientRect().width),
    head.cells[0].getBoundingClientRect().width,scroll.clientWidth);
  table.style.setProperty("--reference-top",table.tHead.getBoundingClientRect().height + "px");
  for (const index of [0,1,2]) {
    if (index < offsets.length) table.style.setProperty("--rank-pin-" + index,offsets[index] + "px");
    else table.style.removeProperty("--rank-pin-" + index);
  }
  const hint = $("ranking-pin-hint");
  hint.hidden = offsets.length === pinned.length;
}

const rankingPinResize = new ResizeObserver(layoutRankingPins);
rankingPinResize.observe($("ranking-scroll"));
rankingPinResize.observe($("ranking-table"));
