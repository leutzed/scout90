"use strict";

const similarityRadarShortLabels = {
  nonPen:"Gols sem pênalti",assists:"Assistências",key:"Passes-chave",dribbles:"Dribles certos",
  finalThird:"Passes certos no terço final",tackles:"Desarmes",intercept:"Interceptações",duelsPct:"Duelos ganhos (%)",
  xg:"xG",shots:"Finalizações",shotAccuracy:"Chutes no alvo (%)",bigMiss:"Chances perdidas",
  chances:"Grandes chances criadas",oppHalf:"Passes certos no campo rival",passPct:"Acerto no passe (%)",
  cross:"Cruzamentos certos",crossPct:"Acerto no cruzamento (%)",clearances:"Alívios",outfielderBlocks:"Bloqueios de linha",
  aerial:"Duelos aéreos ganhos",aerialPct:"Duelos aéreos ganhos (%)",ground:"Duelos no chão ganhos",
  saves:"Defesas",inside:"Defesas na área",saveRate:"Defesas (%)",claims:"Bolas aéreas agarradas",punches:"Socos",
  longBalls:"Bolas longas certas",cleanRate:"Jogos sem sofrer gol (%)"
};

function similarityRadarPoint(index,count,value,radius=118) {
  const angle = index * 2 * Math.PI / count - Math.PI/2;
  const scale = radius * Math.max(0,Math.min(1,value));
  return [+(240 + scale * Math.cos(angle)).toFixed(2),+(177 + scale * Math.sin(angle)).toFixed(2)];
}

function similarityRadarSeries(values) {
  const points = values.map((value,i)=>Number.isFinite(value) ? similarityRadarPoint(i,values.length,value) : null);
  const polygon = points.every(Boolean) ? points.map(p=>p.join(",")).join(" ") : "";
  const segments = polygon ? [] : points.flatMap((p,i)=>{
    const next = points[(i+1)%points.length];
    return p && next ? [[p,next]] : [];
  });
  return {points,polygon,segments};
}

function similarityRadarMarkup(metrics,showAll) {
  const visible = showAll ? metrics : metrics.slice(0,6);
  const count = visible.length;
  const heading = "Radar de percentis";
  const rings = [0.25,0.5,0.75,1].map(value=>{
    const points = visible.map((_,i)=>similarityRadarPoint(i,count,value).join(",")).join(" ");
    return '<polygon class="radar-grid" points="' + points + '"/>';
  }).join("");
  const spokes = visible.map((_,i)=>{
    const [x,y] = similarityRadarPoint(i,count,1);
    return '<line class="radar-spoke" x1="240" y1="177" x2="' + x + '" y2="' + y + '"/>';
  }).join("");
  const labels = visible.map(({key,label},i)=>{
    const [x,y] = similarityRadarPoint(i,count,1,143);
    const anchor = x < 198 ? "end" : x > 282 ? "start" : "middle";
    const words = (similarityRadarShortLabels[key] || label).split(" ");
    const lines = words.reduce((out,w)=>{
      if (out.length && (out.at(-1)+" "+w).length <= 14) out[out.length-1] += " "+w;
      else out.push(w);
      return out;
    },[]);
    return '<text class="radar-label" text-anchor="' + anchor + '" x="' + x + '" y="' + (y - (lines.length-1)*7 + 4) + '">' +
      lines.map((line,j)=>'<tspan x="' + x + '" dy="' + (j ? 14 : 0) + '">' + h(line) + '</tspan>').join("") + '</text>';
  }).join("");
  const series = ["reference","candidate"].map(name=>{
    const {points,polygon,segments} = similarityRadarSeries(visible.map(metric=>metric[name]));
    return '<g class="radar-series ' + name + '">' +
      (polygon ? '<polygon class="radar-area" points="' + polygon + '"/>' : segments.map(([p,q])=>
        '<polyline class="radar-open" points="' + p.join(",") + " " + q.join(",") + '"/>').join("")) +
      points.map((p,i)=>p ? (name === "candidate"
        ? '<rect class="radar-dot" x="' + (p[0]-3) + '" y="' + (p[1]-3) + '" width="6" height="6" transform="rotate(45 ' + p.join(" ") + ')">'
        : '<circle class="radar-dot" cx="' + p[0] + '" cy="' + p[1] + '" r="3.4">') +
        '<title>' + h(visible[i].label) + ' · P' + Math.round(visible[i][name]*100) + '</title>' +
        (name === "candidate" ? '</rect>' : '</circle>') : "").join("") + '</g>';
  }).join("");
  const missing = visible.some(metric=>metric.candidate === null);
  const scale = [25,50,75,100].map(p=>'<text class="radar-tick" x="246" y="' +
    (177-1.18*p+12) + '">P' + p + '</text>').join("");
  return '<figure class="similar-radar"><figcaption><strong>' + heading + '</strong>' +
    '<span class="hint">' + count + ' de ' + metrics.length + ' métricas do cálculo</span></figcaption>' +
    '<svg viewBox="0 0 480 354" role="img" aria-label="Radar de percentis da referência e do candidato. Valores exatos nos detalhes abaixo.">' +
    rings + spokes + series + scale + labels + '</svg>' +
    '<p class="hint">As áreas mostram o perfil, não quem é melhor. P100 é o maior valor no grupo comparado, não necessariamente o melhor.' +
    (missing ? ' Sem dado: o traçado do candidato fica aberto, sem marcar zero.' : "") + '</p></figure>';
}
