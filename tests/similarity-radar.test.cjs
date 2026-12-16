const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const read=name=>fs.readFileSync(path.resolve(__dirname,"..",name),"utf8");
const radar=read("scout90-similar-radar.js");
const similar=read("scout90-similarity.js");
const source=radar+similar.slice(similar.indexOf("function searchBound"),similar.indexOf("function similarityRanking"))+
  similar.slice(similar.indexOf("function similarityComparisonMetrics"),similar.indexOf("function renderSimilarityBreakdown"));
const {similarityRadarMarkup,similarityRadarSeries,similarityRadarPoint,similarityComparisonMetrics}=vm.runInNewContext(
 source+"\n({similarityRadarMarkup,similarityRadarSeries,similarityRadarPoint,similarityComparisonMetrics})",{
 h:s=>s.replaceAll("<","&lt;").replaceAll(">","&gt;"),measurement:(r,key,mode)=>{assert.equal(mode,"rate");return r[key];},
 metricLabel:key=>key
});
test("radar uses the exact percentiles of the current candidate pool, including ties and true zero",()=>{
 const axes=[{key:"tackles",values:[0,1,1,2,3],target:.375},{key:"blocks",values:[0,1,2],target:1}];
 const out=similarityComparisonMetrics({tackles:1,blocks:2},{tackles:0},axes);
 assert.equal(out[0].candidate,0);
 assert.equal(out[0].reference,.375);
 assert.equal(out[0].candidateValue,0);
 assert.equal(out[1].candidate,null);
 assert.equal(similarityComparisonMetrics({tackles:1},{tackles:1},axes)[0].candidate,.375);
});
test("missing value leaves a visible gap, unlike a real percentile zero",()=>{
 const complete=similarityRadarSeries([1,.8,0,.25,.6,.9]);
 assert.ok(complete.polygon);
 assert.deepEqual(Array.from(complete.points[2]),[240,177]);
 const missing=similarityRadarSeries([1,.8,null,.25,.6,.9]);
 assert.equal(missing.polygon,"");
 assert.equal(missing.points[2],null);
 assert.equal(missing.segments.length,4);
 assert.deepEqual(Array.from(similarityRadarPoint(0,6,1)),[240,59]);
});
test("six defaults and all axes are available without including omitted labels",()=>{
 const rows=Array.from({length:8},(_,i)=>({key:"m"+i,label:i===7?"<teste>":"Metric"+i,reference:.4,candidate:i===0?null:.7}));
 assert.match(similarityRadarMarkup(rows,false),/6 de 8/);
 assert.doesNotMatch(similarityRadarMarkup(rows,false),/&lt;teste&gt;/);
 const all=similarityRadarMarkup(rows,true);
 assert.match(all,/8 de 8/);
 assert.match(all,/&lt;teste&gt;/);
 assert.match(all,/traçado do candidato fica aberto/);
 assert.equal((all.match(/radar-area/g)||[]).length,1);
});
