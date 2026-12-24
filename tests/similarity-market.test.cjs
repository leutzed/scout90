const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const src=fs.readFileSync(new URL("../scout90-similarity.js",require("node:url").pathToFileURL(__filename)),"utf8").split("function similarityLeagueRegions")[1].split("function similarityMarket(records)")[0];
const {similarityLeagueRegions,similarityCompetitionRegion,similarityMarketMatch}=vm.runInNewContext("function similarityLeagueRegions"+src+"\n({similarityLeagueRegions,similarityCompetitionRegion,similarityMarketMatch})",{
 leagueContinents:{europe:{countries:["pt","gb-eng"]},"south-america":{countries:["br","ar"]}},
 profileCountry:value=>value||null,baseLabelKey:value=>value.toLowerCase()
});
test("Brazilian nationality and European competition are independent and combine",()=>{
 const regions=similarityLeagueRegions();
 const counts=new Map([["segunda liga","pt"]]);
 const market=(nationality,entry)=>({nationality,region:similarityCompetitionRegion(entry,counts,regions)});
 assert(similarityMarketMatch(market("br",{competition:"Segunda Liga"}),"br","europe"));
 assert(!similarityMarketMatch(market("pt",{country:"pt"}),"br","europe"));
 assert(!similarityMarketMatch(market("br",{country:"br"}),"br","europe"));
 assert(similarityMarketMatch(market("br",{country:"mx"}),"br","north-america"));
 assert(similarityMarketMatch(market("br",{country:"gb"}),"br","europe"));
 assert(!similarityMarketMatch(market("br",{competition:"Sem país"}),"br","europe"));
 assert(similarityMarketMatch(market("br",{competition:"Sem país"}),"br",""));
 assert(similarityMarketMatch(market("unknown",{country:"br"}),"unknown","south-america"));
});
