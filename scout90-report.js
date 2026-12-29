"use strict";

// Relatório do botão Exportar relatório: fichas por posição com as métricas principais e, no fim,
// a tabela completa. Todo valor bruto aparece ao lado do percentil dentro da posição, na mesma
// competição e temporada. O cálculo e a leitura vêm do relatório de triagem (scout90-triage-report.js).
const scoutReport = (() => {
  const cardLimit = 10;
  const cardMinimum = 8;
  const cohortMinimum = 5;
  // Nota proprietária e dados que já estão na ficha do jogador não entram na tabela.
  const outsideTable = new Set(["rating","age","nationality","birthDate","preferredFoot","heightCm"]);
  // Tempo de jogo dá contexto, não desempenho: aparece sem percentil.
  const playingTimeKeys = new Set(["min","appearances","starts","minutesPerGame","startsPct","equivalentGames"]);
  const categories = [
    ["Tempo de jogo",[...playingTimeKeys]],
    ["Goleiro",["saves","goalsPrevented","inside","outside","clean","claims","punches","notClaimed","runs","successRuns","runsPct","concededInside","concededOutside",
      "faced","savedPen","savesPct","inBoxSavePct","outBoxSavePct","savesPerGame","goalsConceded","concededPerGame","facedPerConceded",
      "minutesPerConceded","shotsFaced","saveRate","cleanRate"]],
    ["Finalização",["goals","nonPen","xg","npxg","goalsOverXg","nonPenaltyOverXg","shots","shotsOn","shotAccuracy","offTarget","blocks","goalPct","ivo","gpi","goalAttempts","inBoxShots","outBoxShots","outBoxGoalPct","nonPenaltyGoalShare",
      "nonPenaltyShotPct","bigMiss","woodwork","insideGoals","outsideGoals","headerGoals","leftGoals","rightGoals","freeKickGoals","setShots",
      "setPct","penaltyGoals","penaltyAttempts","penaltyPct","missedPenalties","offsides","wonPenalty","contributions","nonPenaltyContributions",
      "contributionsPerGame","minutesPerGoal","minutesPerContribution","minutesPerShot","minutesPerShotOn","shotsPerGoal","shotsOnPerGoal",
      "xgPerGame","goalsPerGame","xgPerShot","npxgPerShot"]],
    ["Criação",["assists","xa","xgXa","xaPerKey","assistsOverXa","key","chances","creation","minutesPerDanger","keyPerAssist","keyToAssistPct","assistShare","preAssist","cross","crossesAttempted","crossPct","assistsPerGame","minutesPerKey","minutesPerChance"]],
    ["Posse e passe",["passes","accurate","wrongPasses","passPct","finalThird","ownHalf","oppHalf","finalThirdShare","ownHalfShare","oppHalfShare",
      "longBalls","longBallsAttempted","longPct","passBalance","wrongPassPct","passesPerWrong","wastedPossession","touches","possessionBalance","minutesPerWrongPass","dribbles","dribblesAttempted","dribblePct",
      "possessionLost","minutesPerPossessionLoss","dispossessed","fouled"]],
    ["Defesa e duelos",["tackles","tacklesWon","tacklePct","recoveries","attThirdWins","intercept","clearances","outfielderBlocks","ballsCut","dribbledPast","ground","groundPct","duels",
      "duelsPct","allDuelAttempts","allDuelLosses","aerial","aerialPct","aerialIndex","airAttempts","airLosses","fouls","yellows","reds","totalCards",
      "penaltyConceded","ownGoals","errorsGoal","errorsShot","foulsPerCard","defensiveErrors"]]
  ];
  const categoryOf = new Map(categories.flatMap(([label,keys])=>keys.map(key=>[key,label])));
  const categoryNames = [...categories.map(([label])=>label),"Outras"];
  const positionProfile = {Goleiro:"goalkeeper",Zagueiro:"centerback",Lateral:"fullback",Volante:"holding",
    "Box-to-Box":"boxToBox",Armador:"playmaker",Avançado:"forward"};
  const wingerCore = ["nonPen","assists","shots","key","chances","cross","dribbles","dribblePct","possessionLost"];
  const footLabel = {left:"pé esquerdo",right:"pé direito",both:"ambos os pés"};
  const fmtDate = new Intl.DateTimeFormat("pt-BR",{dateStyle:"short"});
  const int = n => Number.isSafeInteger(n) && n >= 0;
  const capital = text => text.charAt(0).toUpperCase() + text.slice(1);

  function sample(row,key) {
    if (key === "aerialPct") {
      const volume = aerialAttempts(row);
      if (int(volume) && volume > 0) return number.format(row.aerialDuelsWon) + "/" +
        number.format(volume) + (int(row.aerialLost) ? "" : " · total estimado") + (volume < 10 ? " · amostra baixa" : "");
      return int(row.aerialDuelsWon) ? number.format(row.aerialDuelsWon) + " ganho(s) · total não confirmado" : "";
    }
    if (key === "tacklePct" && tackleAttempts(row) > 0) {
      return number.format(row.tacklesWon) + "/" + number.format(tackleAttempts(row)) +
        (tackleAttempts(row) < 10 ? " · amostra baixa" : "");
    }
    return "";
  }

  // Mesma ordem de busca do ranking: posição manual, depois os códigos da ficha.
  function positionOf(row,bio) {
    const manual = row.player.id == null ? null : scout(row).position;
    if (manual) return manual;
    const main = String(bio.position ?? "").toUpperCase();
    const roles = (bio.positionsDetailed ?? []).map(role=>String(role).toUpperCase());
    for (const position of positions) {
      const codes = positionCodes[position];
      if (codes.includes(main) && (position !== "Avançado" || !roles.length)) return position;
      if (codes.some(code=>roles.includes(code))) return position;
    }
    return !main && !roles.length && row.saves > 0 ? "Goleiro" : null;
  }

  const editionKey = entry => entry?.id ? "id:" + entry.id : JSON.stringify([entry?.competition ?? "",entry?.season ?? ""]);

  // Grupo de referência de cada posição em cada edição, com os valores ordenados por métrica em cache.
  function cohorts(population) {
    const editions = new Map();
    for (const {row,entry,bio} of population) {
      if (!(row.minutesPlayed >= triageCohortMinutes)) continue;
      const key = editionKey(entry);
      if (!editions.has(key)) editions.set(key,[]);
      editions.get(key).push({row,position:positionOf(row,bio ?? {})});
    }
    const cache = new Map();
    return (entry,position) => {
      const key = editionKey(entry) + "|" + position;
      if (cache.has(key)) return cache.get(key);
      const all = editions.get(editionKey(entry)) ?? [];
      const same = position ? all.filter(item=>item.position === position) : [];
      const positional = same.length >= cohortMinimum;
      // Sem posição na base, ou com poucos na posição, compara com todos os jogadores de linha.
      const members = positional || position === "Goleiro" ? same : all.filter(item=>item.position !== "Goleiro");
      const label = positional || position === "Goleiro" ? triagePositionLabels[position][0] : "jogadores de linha";
      const sorted = new Map();
      const values = (metric,mode) => {
        const id = metric + "|" + mode;
        if (!sorted.has(id)) sorted.set(id,members.map(item=>measurement(item.row,metric,mode)).filter(Number.isFinite).sort((a,b)=>a-b));
        return sorted.get(id);
      };
      const cohort = {label,positional,size:members.length,usable:members.length >= cohortMinimum,values};
      cache.set(key,cohort);
      return cohort;
    };
  }

  function percentileOf(cohort,row,key,mode,bio) {
    if (playingTimeKeys.has(key) || !triageNumericTypes.has(fields[key][1])) return null;
    const values = cohort.values(key,mode);
    if (values.length < cohortMinimum || values[0] === values.at(-1)) return null;
    const rank = triageRank(values,measurement(row,key,mode,bio));
    return rank === null ? null : Math.round(100 * (metricDirection(key) < 0 ? 1-rank : rank));
  }

  function cardKeys(position,members) {
    const profile = profiles[positionProfile[position] ?? "overview"];
    const core = position === "Ponta" ? wingerCore : position === "Avançado" ? ["goals",...profile.core] : profile.core;
    const covered = key => !playingTimeKeys.has(key) && !outsideTable.has(key) && !financeColumns.includes(key) &&
      members.some(p=>measurement(p.row,key,"rate",p.bio) !== null);
    const keys = [...new Set(core)].filter(covered);
    // Base com cobertura parcial: completa com outras métricas do perfil que tenham direção de desempenho.
    for (const key of profile.cols) {
      if (keys.length >= cardMinimum) break;
      if (!keys.includes(key) && ["rate","percent"].includes(fields[key]?.[1]) && metricDirection(key) !== 0 && covered(key)) keys.push(key);
    }
    return byCategory(keys.slice(0,cardLimit));
  }

  function byCategory(keys) {
    return categoryNames.map(label=>[label,keys.filter(key=>(categoryOf.get(key) ?? "Outras") === label)]).filter(([,list])=>list.length);
  }

  function build(records,{origin="Comparador",requested=records.length,now=new Date(),columns,mode="rate",withTotals=false,
    population=[],criteria=[],notes=[]}={}) {
    if (!records.length) throw new Error("Selecione pelo menos um jogador.");
    const cohortFor = cohorts(population);
    const people = records.map(({row,entry,bio,pinned,usesSnapshot})=>{
      // As anotações privadas e os campos financeiros ficam fora de propósito.
      const p = bio ?? athlete(row);
      const position = positionOf(row,p);
      return {row,bio:p,entry:entry ?? {},position,cohort:cohortFor(entry,position),pinned,usesSnapshot,
        name:triageName(row.player.name),club:String(row.team.name),
        league:String(entry?.competition || "Competição não informada"),season:String(entry?.season || "Temporada não informada")};
    });
    const internal = people.some(p=>!triageLicensed(p.entry));
    const groups = [...positions,null].map(position=>({position,members:people.filter(p=>p.position === position)})).filter(g=>g.members.length);
    const ordered = groups.flatMap(g=>g.members);

    const card = (p,keyGroups) => {
      const metrics = keyGroups.flatMap(([,keys])=>keys).map(key=>({key,label:metricLabel(key,"rate"),text:cell(p.row,key,"rate",p.bio),
        pct:percentileOf(p.cohort,p.row,key,"rate",p.bio),direction:metricDirection(key)}));
      const byKey = new Map(metrics.map(m=>[m.key,m]));
      const reading = triageReading({metrics,minutes:p.row.minutesPlayed,row:p.row});
      // A leitura da triagem ignora métricas de volume; aqui um volume muito baixo também é avisado.
      const low = metrics.filter(m=>m.direction === 0 && m.pct !== null && m.pct <= 15).sort((a,b)=>a.pct-b.pct)[0];
      const alert = !low ? reading.alert : (reading.alert.startsWith("nenhum") ? "" : reading.alert + "; ") +
        "pouco volume em " + low.label + " (P" + low.pct + ")";
      const video = triageVideoLines({reading,goalLine:triageGoalLine(triageGoalEvents(p.row))});
      const age = triageAge(p.bio.birthDate,p.season);
      const roles = (p.bio.positionsDetailed ?? []).join("/");
      const facts = [age === null ? "" : age + " anos",p.bio.heightCm ? number.format(p.bio.heightCm) + " cm" : "",footLabel[p.bio.preferredFoot],
        (p.position ?? "Posição não informada") + (roles ? " (" + roles + ")" : ""),
        p.bio.nationality ? countryName(p.bio.nationality) : ""].filter(Boolean);
      const played = [int(p.row.minutesPlayed) ? number.format(p.row.minutesPlayed) + " min" : "Minutos não informados",
        int(p.row.appearances) ? number.format(p.row.appearances) + " jogos" : "",
        int(p.row.matchesStarted) ? number.format(p.row.matchesStarted) + " como titular" : ""].filter(Boolean);
      return '<article><h4>'+h(p.name)+'</h4><p class="meta">'+h([p.club,p.league,p.season].join(" · "))+'</p>'+
        (p.pinned ? '<p><strong>Referência fixada</strong>'+(p.usesSnapshot ? ' · dados do recorte salvo' : '')+'</p>' : '')+
        '<p class="facts">'+h(facts.join(" · "))+'</p><p class="facts">'+h(played.join(" · "))+'</p>'+
        '<table class="key"><tbody>'+keyGroups.map(([label,keys])=>'<tr class="cat"><th colspan="3" scope="colgroup">'+h(label)+'</th></tr>'+keys.map(key=>{
          const m = byKey.get(key);
          return '<tr><th scope="row">'+h(m.label)+'</th><td class="num">'+h(m.text)+'</td><td class="rank">'+(m.pct === null ? '<span class="none">sem percentil</span>' :
            '<span class="meter'+(m.direction === 0 ? ' neutral' : '')+'"><i style="width:'+m.pct+'%"></i></span><b>P'+m.pct+'</b>')+'</td></tr>';
        }).join("")).join("")+'</tbody></table>'+
        '<p class="meta">'+h(p.cohort.usable ? "Percentil entre " + p.cohort.label + " · " + p.league + " " + p.season + " · " +
          number.format(p.cohort.size) + " jogadores com " + triageCohortMinutes + " min ou mais" :
          "Sem grupo de referência suficiente para calcular percentil.")+'</p>'+
        '<ul class="reading"><li><b>Ponto forte:</b> '+h(p.cohort.usable ? reading.strength : "sem percentil para avaliar")+'.</li><li><b>Alerta:</b> '+h(alert)+
        '.</li><li><b>Ver em vídeo:</b> '+h(p.cohort.usable ? video.join(" ") : "seguir o foco geral da posição.")+'</li></ul></article>';
    };
    const sections = groups.map(({position,members})=>{
      const keyGroups = cardKeys(position,members);
      const role = triageVideoRole(members[0].bio,triagePositionGroup(members[0].bio,members[0].row),position);
      return '<section><h3>'+h(position ? capital(triagePositionLabels[position][0]) : "Posição não informada na fonte")+'</h3><p class="meta">'+
        h("Foco geral em vídeo: " + triageVideoBase(role))+'</p><div class="cards">'+members.map(p=>card(p,keyGroups)).join("")+'</div></section>';
    }).join("");

    const requestedKeys = [...new Set(columns ?? profiles.overview.cols)].filter(key=>Object.hasOwn(fields,key));
    const omittedFinance = requestedKeys.some(key=>financeColumns.includes(key));
    const tableKeys = requestedKeys.filter(key=>!financeColumns.includes(key) && !outsideTable.has(key));
    const hasValue = key => ordered.some(p=>cell(p.row,key,mode,p.bio) !== "—" || (key === "aerialPct" && sample(p.row,key)));
    const shown = tableKeys.filter(hasValue);
    const empty = tableKeys.filter(key=>!hasValue(key));
    const tables = [];
    for (let i=0;shown.length && i<ordered.length;i+=4) {
      const group = ordered.slice(i,i+4);
      tables.push('<div class="table"><table class="full"><thead><tr><th scope="col">Métrica</th>'+group.map(p=>
        '<th scope="col">'+h(p.name)+'<small>'+h([p.pinned ? "Referência fixada" : "",p.position ?? "",p.club,p.league,p.season].filter(Boolean).join(" · "))+'</small></th>').join("")+
        '</tr></thead><tbody>'+byCategory(shown).map(([label,keys])=>'<tr class="cat"><th colspan="'+(group.length+1)+'" scope="colgroup">'+h(label)+'</th></tr>'+
          keys.map(key=>'<tr><th scope="row">'+h(metricLabel(key,mode))+(metricDirection(key) < 0 ? '<small>menor é melhor</small>' : '')+'</th>'+group.map(p=>{
            const pct = percentileOf(p.cohort,p.row,key,mode,p.bio);
            const total = withTotals && mode === "rate" && fields[key][1] === "rate" && raw(p.row,key) !== null ? cell(p.row,key,"count") + " total" : "";
            const note = sample(p.row,key);
            return '<td>'+h(cell(p.row,key,mode,p.bio))+(pct === null ? "" : ' <b class="p">P'+pct+'</b>')+
              (total ? '<small>'+h(total)+'</small>' : "")+(note ? '<small>'+h(note)+'</small>' : "")+'</td>';
          }).join("")+'</tr>').join("")).join("")+'</tbody></table></div>');
    }

    const editions = new Set(people.map(p=>editionKey(p.entry)));
    const caveats = ["O percentil compara o jogador com os da mesma posição, na mesma competição e temporada, com pelo menos " + triageCohortMinutes +
        " minutos. P85 quer dizer à frente de 85% do grupo. Em métricas em que menor é melhor, ele já vem invertido."];
    if (people.some(p=>p.cohort.usable && !p.cohort.positional && p.position !== "Goleiro"))
      caveats.push("Quando a base não informa posição, ou tem poucos jogadores nela, a comparação é com todos os jogadores de linha.");
    if (people.some(p=>!p.cohort.usable)) caveats.push("Sem percentil: a base de referência não carregou ou tem poucos jogadores na posição.");
    caveats.push("Barras cinza são volume: mais não quer dizer melhor.");
    if (mode === "count") caveats.push("Na tabela completa, os percentis comparam totais e favorecem quem jogou mais.");
    caveats.push("Traço significa que falta dado, denominador ou amostra. Não significa zero.");
    if (empty.length) caveats.push("Sem dado para estes jogadores: " + empty.map(key=>metricLabel(key,mode)).join(", ") + ".");
    if (shown.includes("aerialPct")) caveats.push(
      "A taxa de vitória aérea usa duelos ganhos sobre tentativas. O total é estimado quando a taxa arredondada permite recuperar um único valor.");
    if (omittedFinance) caveats.push("Colunas financeiras ficam fora do relatório compartilhável.");
    if (editions.size > 1) caveats.push("A seleção mistura ligas ou temporadas. Os números não são ajustados pelo nível da competição.");
    if (groups.length > 1) caveats.push("Há mais de uma posição na seleção. Cada percentil usa a posição do próprio jogador, então não serve para montar um ranking único.");
    if (requested > people.length) caveats.push((requested-people.length)+" registro(s) selecionado(s) não carregaram e ficaram fora deste arquivo.");
    caveats.push(...notes,"Use o relatório para triagem e observação em vídeo, não como recomendação de contratação.");
    const seen = new Set();
    const sources = people.filter(p=>!seen.has(editionKey(p.entry)) && seen.add(editionKey(p.entry))).map(p=>{
      const line = triageSourceLine(p.entry);
      return '<li>'+h(line ? line.label + ": " + line.text + " · corte: " + (triageDate(line.cut) || "não declarado") :
        p.league + " " + p.season + ": sem fonte licenciada declarada, só para uso interno")+'</li>';
    }).join("");

    return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
      '<title>Relatório de scouting · Scout90</title><style>'+
      ':root{color-scheme:light}*{box-sizing:border-box}body{font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#172438;background:#edf2f6;margin:0}'+
      'main{max-width:1050px;margin:auto;padding:24px;position:relative}h1,h2,h3,h4,p,ul{margin:0}h1{font-size:26px;line-height:1.2}'+
      'h2{font-size:18px;margin:24px 0 6px}h3{font-size:16px;color:#0f4f54;margin:18px 0 2px}h4{font-size:17px}.meta,small{color:#4a5f74}small{display:block;font-weight:400}'+
      '.eyebrow{font-weight:700;letter-spacing:.08em;color:#145e64;font-size:12px}'+
      'header,article,aside,.table{background:#fff;border:1px solid #d3dde6;border-radius:10px;padding:16px}aside{margin-top:20px}aside h2{margin-top:0}aside h2+ul{margin-bottom:14px}'+
      '.question{font-size:17px;margin:8px 0;padding:6px 8px;border:1px dashed #9db1c2;border-radius:6px}.question:empty::before{content:attr(data-placeholder);color:#4a5f74}'+
      '.warn{background:#fdf0e6;color:#86400f;font-weight:700;border-radius:6px;padding:8px 10px;margin:8px 0}'+
      '.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,400px),1fr));gap:12px;margin-top:8px}.facts{margin-top:3px}'+
      '.reading,aside ul,.criteria{padding-left:18px}.reading{margin-top:8px}.reading li,aside li{margin:3px 0}'+
      'button{font:inherit;border:0;background:#145e64;color:#fff;border-radius:8px;padding:8px 13px;margin-top:10px;cursor:pointer}'+
      'table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}td,th{text-align:left;vertical-align:top;border-bottom:1px solid #d3dde6;padding:6px 8px;overflow-wrap:anywhere}'+
      'tbody th{font-weight:400}.cat th{background:#eef4f6;color:#0f4f54;font-weight:700;font-size:.88em}.key{margin:10px 0 6px;table-layout:fixed}.key th,.key td{padding:4px 5px}'+
      '.key .num{width:21%;text-align:right;font-weight:700;overflow-wrap:normal}.key .rank{width:32%;white-space:nowrap}'+
      '.rank b{font-size:.92em;color:#0f4f54}.meter{display:inline-block;width:calc(100% - 38px);height:7px;background:#e3eaf0;border-radius:4px;overflow:hidden;margin-right:6px}'+
      '.meter i{display:block;height:100%;background:#145e64}.meter.neutral i{background:#8fa1b1}.none{color:#4a5f74;font-size:.88em}.p{color:#0f4f54;font-size:.88em;margin-left:4px}'+
      '.table{overflow-x:auto;padding:0;margin:10px 0}.full{min-width:560px;table-layout:fixed}.full thead{background:#e8f1f4}'+
      (internal ? '.stamp{position:fixed;top:45%;left:50%;transform:translate(-50%,-50%) rotate(-28deg);font:700 44px/1 system-ui,sans-serif;color:#c0602a;opacity:.13;white-space:nowrap;pointer-events:none;z-index:1}' : '')+
      '@page{size:A4 portrait;margin:11mm}@media print{body{background:#fff;font-size:9pt;print-color-adjust:exact;-webkit-print-color-adjust:exact}main{padding:0;max-width:none}'+
      'button{display:none}.question{border:0;padding:0}.question:empty{display:none}.cards{grid-template-columns:repeat(2,minmax(0,1fr))}article{padding:3mm}article,tr{break-inside:avoid}'+
      'h2,h3,.cat{break-after:avoid}.annex{break-before:page}thead{display:table-header-group}.table{overflow:visible}.full{min-width:0;font-size:8.5pt}.full td,.full th{padding:1mm 1.5mm}}'+
      '</style></head><body>'+(internal ? '<div class="stamp" aria-hidden="true">USO INTERNO · NÃO ENVIAR</div>' : '')+
      '<main><header><p class="eyebrow">SCOUT90 · RELATÓRIO DE SCOUTING</p><h1>'+h(ordered.length === 1 ? ordered[0].name : ordered.length + " jogadores selecionados")+'</h1>'+
      '<p class="question" contenteditable="plaintext-only" role="textbox" aria-label="Pergunta do clube" data-placeholder="Clique e escreva o que o clube busca. O texto sai no PDF."></p>'+
      (criteria.length ? '<p><strong>Critérios da busca</strong></p><ul class="criteria">'+criteria.map(x=>'<li>'+h(x)+'</li>').join("")+'</ul>' : '')+
      '<p class="meta">'+h(origin+" · "+fmtDate.format(now))+'</p>'+
      (internal ? '<p class="warn">Uso interno: há edição sem fonte licenciada declarada. Não envie a clubes.</p>' : '')+
      '<button type="button" onclick="window.print()">Imprimir / salvar em PDF</button></header>'+
      '<h2>Jogadores por posição</h2>'+sections+
      (tables.length ? '<section class="annex"><h2>Anexo: todas as métricas</h2><p class="meta">Valor bruto e, ao lado, o percentil na posição de cada jogador.</p>'+tables.join("")+'</section>' : '')+
      '<aside><h2>Fontes e licenças</h2><ul>'+sources+'</ul><h2>Como interpretar</h2><ul>'+caveats.map(x=>'<li>'+h(x)+'</li>').join("")+'</ul></aside></main></body></html>';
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

// ---- Integração com a página ----

// As linhas do ranking combinado não trazem a fonte; ela está no catálogo.
function scoutReportEntry(entry) {
  const listed = entry?.id ? library.get(entry.id) : null;
  const {results,...details} = {...listed,...entry};
  return {...details,source:entry?.source ?? listed?.source};
}

function scoutReportBio(row) {
  return {...normalizePlayerProfile(row.player,row.player.id),...normalizePlayerProfile(row.player.profile,row.player.id),
    ...storedProfiles.get(row.player.id)};
}

// O grupo de referência é a edição inteira do jogador. A que está aberta já está na memória;
// as outras (comparação entre ligas, referência fixada) são baixadas.
async function scoutReportPopulation(records) {
  const population = base.results.filter(row=>!hiddenPlayers.has(row.player.id))
    .map(row=>({row,entry:scoutReportEntry(triageEntryFor(row)),bio:athlete(row)}));
  const loaded = new Set(population.map(item=>item.entry.id));
  const wanted = [...new Set(records.map(record=>record.entry.id))].filter(id=>id && !loaded.has(id));
  let failed = 0;
  await Promise.all(wanted.map(async id=>{
    const listed = library.get(id);
    try {
      const results = listed.results ?? (await (globalFullCache.get(listed) ?? downloadPublished(listed))).results;
      const entry = scoutReportEntry(listed);
      for (const row of results) population.push({row,entry,bio:scoutReportBio(row)});
    } catch { failed++; }
  }));
  return {population,failed};
}

async function exportScoutReport(records,options) {
  if (!records.length) return;
  try {
    const active = record=>!record.usesSnapshot && rows.get(playerKey(record.row)) === record.row;
    const list = records.map(record=>({...record,entry:scoutReportEntry(active(record) ? triageEntryFor(record.row) : record.entry)}));
    const {population,failed} = await scoutReportPopulation(list);
    const notes = [...(options.notes ?? [])];
    if (failed) notes.push("A base de referência de " + failed + " edição(ões) não carregou.");
    if (scoutReport.download(list,{...options,population,notes})) {
      notice("Relatório exportado. Abra o HTML para escrever a pergunta do clube e salvar em PDF.");
    }
  } catch { notice("Não foi possível gerar o relatório. Tente novamente."); }
}
