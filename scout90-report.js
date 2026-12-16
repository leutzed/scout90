"use strict";

const scoutReport = (() => {
  const core = ["min","appearances","goals","assists","key","xg","passPct","tackles","tacklePct",
    "intercept","aerial","aerialPct","saves","saveRate"];
  const highlightable = new Set(["goals","assists","xg","key","chances","passPct","cross","crossPct","dribbles",
    "dribblePct","intercept","aerial","aerialPct","tacklePct","saves","saveRate","inBoxSavePct","cleanRate"]);
  const extra = new Set(["starts","shots","shotAccuracy","chances","cross","crossPct","dribbles","dribblePct",
    "clearances","blocks","cleanRate","inBoxSavePct","longPct"]);
  const foot = {left:"Esquerdo",right:"Direito",both:"Ambos"};
  const role = {G:"Goleiro",D:"Defesa",M:"Meio-campo",F:"Ataque"};
  const fmtDate = new Intl.DateTimeFormat("pt-BR",{dateStyle:"short"});
  const displayNumber = new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0});
  const int = n => Number.isSafeInteger(n) && n >= 0;

  function sample(row,key) {
    if (key === "aerialPct") {
      const volume = aerialAttempts(row);
      if (int(volume) && volume > 0) return displayNumber.format(row.aerialDuelsWon) + "/" +
        displayNumber.format(volume) + " · total estimado" + (volume < 10 ? " · amostra baixa" : "");
      return int(row.aerialDuelsWon) ? displayNumber.format(row.aerialDuelsWon) + " ganho(s) · total não confirmado" : "";
    }
    if (key === "tacklePct" && int(row.tacklesWon) && int(row.tacklesAttempted) &&
        row.tacklesAttempted > 0 && row.tacklesWon <= row.tacklesAttempted) {
      return displayNumber.format(row.tacklesWon) + "/" + displayNumber.format(row.tacklesAttempted) +
        (row.tacklesAttempted < 10 ? " · amostra baixa" : "");
    }
    return "";
  }

  function build(records,{profileKey="overview",origin="Comparador",requested=records.length,now=new Date(),
    columns,mode="rate",viewLabel="",withTotals=false}={}) {
    if (!records.length) throw new Error("Selecione pelo menos um jogador.");
    const explicitView = Array.isArray(columns);
    const selection = explicitView ? columns : [...core,...(profiles[profileKey]?.cols || []).filter(key=>extra.has(key))];
    const metricKeys = [...new Set(selection)].filter(key=>Object.hasOwn(fields,key) && !financeColumns.includes(key));
    const omittedFinance = selection.some(key=>financeColumns.includes(key));
    const entries = records.map(({row,entry,bio,pinned,usesSnapshot})=>{
      // Deliberately omit local scouting notes and financial fields.
      const p = bio ?? athlete(row);
      const league = String(entry?.competition || "Competição não informada");
      const season = String(entry?.season || "Temporada não informada");
      const goalkeeper = ["G","GK"].includes(String(p.position ?? "").toUpperCase()) ||
        p.positionsDetailed?.includes("GK") || (!p.position && row.saves > 0);
      const descriptors = [role[String(p.position ?? "").toUpperCase()] || (goalkeeper ? "Goleiro" : ""),
        ...(p.positionsDetailed ?? []),foot[p.preferredFoot] && "Pé " + foot[p.preferredFoot].toLowerCase()];
      const values = new Map(metricKeys.map(key=>{
        const value = measurement(row,key,mode,bio);
        const total = withTotals && mode === "rate" && fields[key][1] === "rate" && raw(row,key) !== null ?
          cell(row,key,"count") + " total" : "";
        return [key,{value,text:cell(row,key,mode,bio),sample:sample(row,key),total}];
      }));
      return {name:String(row.player.name),club:String(row.team.name),league,season,goalkeeper,descriptors:descriptors.filter(Boolean),
        minutes:row.minutesPlayed,values,pinned,usesSnapshot};
    });
    const activeKeys = explicitView ? metricKeys : metricKeys.filter(key=>key === "min" || key === "aerialPct" || key === "tacklePct" ||
      entries.some(p=>Number.isFinite(p.values.get(key).value)));
    const across = new Set(entries.map(p=>JSON.stringify([p.league,p.season]))).size > 1;
    const mixed = new Set(entries.map(p=>p.goalkeeper)).size > 1;
    const metricPriority = (explicitView ? activeKeys : [...new Set([...(profiles[profileKey]?.cols || []),...activeKeys])])
      .filter(key=>activeKeys.includes(key) && highlightable.has(key));
    function highlights(p) {
      if (across || mixed || entries.length < 2 || !(p.minutes >= 900)) return [];
      return metricPriority.filter(key=>{
        const mine=p.values.get(key);
        if (!Number.isFinite(mine.value) || mine.value <= 0) return false;
        if (key === "aerialPct" && !/^\d[\d.]*\/[\d.]+ · total estimado$/.test(mine.sample)) return false;
        if (key === "tacklePct" && (!mine.sample || mine.sample.includes("amostra baixa"))) return false;
        return entries.every(other=>{
          if (other === p) return true;
          const theirs=other.values.get(key);
          return other.minutes >= 900 && Number.isFinite(theirs.value) && mine.text !== theirs.text && mine.value > theirs.value &&
            (key !== "aerialPct" || /^\d[\d.]*\/[\d.]+ · total estimado$/.test(theirs.sample)) &&
            (key !== "tacklePct" || (!!theirs.sample && !theirs.sample.includes("amostra baixa")));
        });
      }).slice(0,3);
    }
    const details = entries.map(p=>{
      const standout = highlights(p);
      const visible = activeKeys.filter(key=>p.values.get(key).text !== "—");
      const fallback = metricPriority.filter(key=>visible.includes(key)).slice(0,3);
      const quick = standout.length ? standout : fallback;
      const unavailable = activeKeys.filter(key=>!visible.includes(key)).length;
      return '<article><h3>'+h(p.name)+'</h3><p class="meta">'+h([p.club,p.league,p.season].join(" · "))+'</p>'+
        (p.pinned ? '<p><strong>Referência fixada</strong>'+(p.usesSnapshot ? ' · dados do recorte salvo' : '')+'</p>' : '')+
        '<p>'+h(p.descriptors.join(" · ") || "Posição e pé não informados")+'</p>'+
        (quick.length ? '<p><strong>'+ (standout.length ? "Maiores valores nesta seleção" : "Valores para observar")+
          ':</strong> '+quick.map(key=>h(metricLabel(key,mode)+": "+p.values.get(key).text)).join(" · ")+'</p>' : "")+
        '<p class="meta">'+h(visible.length+"/"+activeKeys.length+" métricas disponíveis"+
          (unavailable ? " · "+unavailable+" sem valor exibido" : "")+
          (p.minutes >= 900 ? "" : " · Minutagem abaixo de 900 min ou não informada"))+'</p></article>';
    }).join("");
    const tables = [];
    for (let i=0;i<entries.length;i+=4) {
      const group=entries.slice(i,i+4);
      tables.push('<div class="table"><table><thead><tr><th scope="col">Métrica</th>'+group.map(p=>
        '<th scope="col">'+h(p.name)+'<small>'+h([p.pinned ? "Referência fixada" : "",p.club,p.league,p.season].filter(Boolean).join(" · "))+'</small></th>').join("")+
        '</tr></thead><tbody>'+activeKeys.map(key=>'<tr><th scope="row">'+h(metricLabel(key,mode))+'</th>'+group.map(p=>{
          const {text,sample,total}=p.values.get(key);
          return '<td>'+h(text)+(total ? '<small>'+h(total)+'</small>' : "")+(sample ? '<small>'+h(sample)+'</small>' : "")+'</td>';
        }).join("")+'</tr>').join("")+'</tbody></table></div>');
    }
    const caveats = ["Traço significa que o painel não exibe o valor: pode faltar dado, denominador ou amostra suficiente. Não significa zero."];
    if (activeKeys.some(key=>fields[key][1] === "rate") && mode === "rate") {
      caveats.push("As métricas com /90 são normalizadas por 90 minutos.");
    }
    if (activeKeys.includes("aerialPct")) caveats.push(
      "A taxa de vitória aérea usa duelos ganhos sobre tentativas, não a minutagem. O total é estimado quando a taxa arredondada permite recuperar um único valor.");
    if (omittedFinance) caveats.push("Colunas financeiras ficam fora do relatório compartilhável.");
    if (across) caveats.push("A seleção mistura ligas ou temporadas. Os números não são ajustados pelo nível da competição.");
    if (mixed) caveats.push("Goleiros e jogadores de linha têm funções diferentes; seus números não devem definir um ranking único.");
    if (requested > entries.length) caveats.push((requested-entries.length)+" registro(s) selecionado(s) não carregaram e ficaram fora deste arquivo.");
    return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
      '<title>Relatório de scouting · Scout90</title><style>'+
      'body{font:16px/1.5 system-ui,sans-serif;color:#192534;background:#f4f7fa;margin:0}main{max-width:1050px;margin:auto;padding:24px}' +
      'h1,h2,h3{line-height:1.2;margin:0 0 .6rem}h2{margin-top:1.5rem}.meta,small{color:#42576d}p{margin:.45rem 0}small{display:block}' +
      'header,article,aside,.table{background:#fff;border:1px solid #d7e2ee;border-radius:12px;padding:16px;margin:12px 0}' +
      '.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px}.cards article{margin:0}' +
      'button{font:inherit;border:0;background:#185446;color:#fff;border-radius:8px;padding:.55rem .8rem;margin-top:.6rem}' +
      '.table{overflow-x:auto;padding:0;margin-bottom:1rem}table{width:100%;border-collapse:collapse;font-size:.94rem}' +
      'td,th{text-align:left;vertical-align:top;border-bottom:1px solid #d7e2ee;padding:.55rem;overflow-wrap:anywhere}thead{background:#eaf4f1}' +
      '@media print{body{background:#fff;color:#000;font-size:10pt}main{padding:0}button{display:none}article,tr{break-inside:avoid}' +
      'thead{display:table-header-group}.table{overflow:visible}table{table-layout:fixed;font-size:9pt}}' +
      '</style></head><body><main><header><p class="meta">SCOUT90 · RELATÓRIO DE SCOUTING</p><h1>Jogadores selecionados</h1>'+
      '<p>'+h(entries.length+" registro(s) · "+origin+" · "+fmtDate.format(now))+'</p>'+
      (explicitView ? '<p class="meta">'+h(['Visualização',viewLabel,({rate:'Por 90',count:'Totais',percent:'Só %'})[mode]].filter(Boolean).join(' · '))+'</p>' : '')+
      '<button type="button" onclick="window.print()">Imprimir / salvar em PDF</button></header>'+
      '<section><h2>Resumo por jogador</h2><div class="cards">'+details+'</div></section>'+
      '<section><h2>Comparação lado a lado</h2>'+tables.join("")+'</section>'+
      '<aside><h2>Como interpretar</h2><ul>'+caveats.map(x=>'<li>'+h(x)+'</li>').join("")+
      '</ul><p>Use o relatório para triagem e observação em vídeo, não como recomendação de contratação.</p></aside></main></body></html>';
  }

  function download(records,options) {
    if (!records.length) return false;
    const blob = new Blob([build(records,options)],{type:"text/html;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"),{href:url,download:"scout90-relatorio-"+new Date().toISOString().slice(0,10)+".html"});
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
    return true;
  }
  return {build,download};
})();
