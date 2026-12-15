import {sampleCounts,mixCounts,countedPrefix,binomial} from './sampling.mjs';
import {ELECTORS_2026,TURNOUT_2026,TURNOUT_PRESIDENT_2025} from './data.mjs';
import {areas,validArea,kinds,titleFor,makeCandidates,partiesOf} from './elections.mjs';
export const groups = [
  { id: 'food', name: '생활·복지', icon: 'heart', color: '#a48ae9', tint: '#f1ebfc' },
  { id: 'study', name: '경제·일자리', icon: 'briefcase', color: '#a8d777', tint: '#eef6e5' },
  { id: 'event', name: '환경·교통', icon: 'leaf', color: '#7dbce2', tint: '#e8f3fa' }
];
export const colors = [
  { ink: '#8968de', tint: '#eee8fb', deep: '#6545aa' },
  { ink: '#adda7a', tint: '#e9f3dc', deep: '#4a712d' },
  { ink: '#83bfe5', tint: '#e3f0f9', deep: '#326b94' },
  { ink: '#efa983', tint: '#faede6', deep: '#854c30' },
  { ink: '#d69fc8', tint: '#f7e8f1', deep: '#854d74' },
  { ink: '#75bfb3', tint: '#e2f4ef', deep: '#336b61' },
  { ink: '#e3c76c', tint: '#f7f1d9', deep: '#796527' },
  { ink: '#939edb', tint: '#e8eafa', deep: '#58629b' }
];
export const groupOf = id => fields.find(g => g.id === id) || fields[0];
export const uid = () => globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const tally = (arr, fn) => arr.reduce((sum, value) => sum + fn(value), 0);
export const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
export const COUNT_MS = 13500;
export function initialState(kind='president',area='seoul',office='head') {
  if(!Object.hasOwn(kinds,kind))kind='president';
  const region=kind==='president'?'all':validArea(area)?area:'seoul';
  return {version:3,settings:{title:titleFor(kind,region,office),kind,region,office,type:kinds[kind],voters:kind==='president'?1600:500,budget:400,weeks:kind==='president'?60:48},
    weights:[45,35,20],areaWeights:{},vote:null,partyVote:null,pledgeVote:null,voteRegion:null,community:[],count:null,plan:null,nextNo:4,
    candidates:makeCandidates(kind,region,office),phase:'practice'};
}
export const fields = [...groups.slice(0,1),{...groups[1],name:'경제·일자리'},groups[2],
  {id:'rules',name:'교육·문화',icon:'flag',color:'#d9add3',tint:'#f8edf6'},
  {id:'facility',name:'지역 인프라',icon:'school',color:'#8bc8bc',tint:'#e8f5f0'}];
const affinity = [[1,0,0,.6,.45],[0,1,0,.2,.85],[0,0,1,.5,.15]];
const affinityFor = (g,field) => affinity[g][fields.findIndex(f=>f.id===field)]||0;
export const allPledges = s => [...s.community.map(p=>({p,c:null})),...s.candidates.flatMap(c=>c.pledges.map(p=>({p,c})))];
export function largestRemainder(values, total) {
  const sum = tally(values, x=>x);
  if (!values.length) return [];
  if(sum>0&&total>2**40&&values.every(Number.isSafeInteger)){
    const weights=values.map(n=>BigInt(n)),denom=weights.reduce((a,b)=>a+b,0n);
    const scaled=weights.map(n=>n*BigInt(total)),counts=scaled.map(n=>Number(n/denom));
    const order=scaled.map((n,i)=>({i,rem:n%denom})).sort((a,b)=>a.rem===b.rem?a.i-b.i:a.rem>b.rem?-1:1);
    const rest=total-tally(counts,n=>n);
    for(let i=0;i<rest;i++)counts[order[i].i]++;
    return counts;
  }
  const exact=values.map(v => sum>0 ? v*total/sum : total/values.length);
  const counts=exact.map(Math.floor);
  const order=exact.map((v,i)=>({i,rem:v-counts[i]})).sort((a,b)=>b.rem-a.rem || a.i-b.i);
  for(let n=total-tally(counts,x=>x),i=0;i<n;i++) counts[order[i].i]++;
  return counts;
}
export function setWeight(weights,index,value) {
  const remaining=weights.map((v,i)=>({v,i})).filter(it=>it.i!==index);
  const next=weights.slice();
  next[index]=clamp(Math.round(value),0,100);
  const rest=largestRemainder(remaining.map(x=>x.v),100-next[index]);
  remaining.forEach((x,i)=>next[x.i]=rest[i]);
  return next;
}
export function requirements(pledges) {
  return {cost:tally(pledges,p=>p.cost),weeks:tally(pledges,p=>p.weeks)};
}
export function fitRatio(need,budget,weeks) {
  return Math.min(1,budget/Math.max(1,need.cost),weeks/Math.max(1,need.weeks));
}
export function groupPreferences(s) {
  return groups.map((g,gi)=>{
    const scores=s.candidates.map(c=>{
      const n=tally(c.pledges,p=>affinityFor(gi,p.group)*(1+Math.min(.3,(p.likes+p.comments.length*2)/200)));
      const fit=fitRatio(requirements(c.pledges),s.settings.budget,s.settings.weeks);
      return (0.45+2.8*Math.log2(1+n))*fit;
    });
    const total=tally(scores,v=>v);
    return scores.map(v=>total ? v/total : 1/s.candidates.length);
  });
}
const defaultMix=[30,40,30];
export function electorateSettings(s,region='all'){
  const local=s.settings.kind==='president' && region!=='all';
  const override=local?s.electorate?.regions?.[region]:null;
  return {
    issues:(local && s.areaWeights?.[region]) || s.weights,
    policy:override?.policy || s.electorate?.policy || defaultMix,
    ideology:override?.ideology || s.electorate?.ideology || defaultMix
  };
}
export function districts(s){
  const national=s.settings.kind==='president';
  const ids=national?areas.map(a=>a[0]):[s.settings.region];
  const basis=s.electorate?.basis==='equal'?ids.map(()=>1):ids.map(id=>ELECTORS_2026[id]||1);
  const sizes=largestRemainder((national && s.electorate?.sizes) || basis,s.settings.voters);
  return ids.map((id,i)=>{
    const mix=electorateSettings(s,id);
    return {id,n:sizes[i],turnout:turnoutFor(s,id),weights:mix.issues,policy:mix.policy,ideology:mix.ideology};
  });
}
// 투표율: all=가상 유권자 전원 투표, real=2026 지방선거 시·도별 실제 투표율, custom=교사가 정한 전국 일괄 투표율
export const turnoutModes=[['all','전원 투표 (투표율 100%)'],['real','2026 지방선거 시·도별 실제 투표율'],['president','제21대 대선 전국 투표율 79.4%'],['custom','직접 입력 (전국 같은 비율)']];
export function turnoutFor(s,id){
  const t=s.turnout||{};
  if(t.mode==='real')return TURNOUT_2026[id]??100;
  if(t.mode==='president')return TURNOUT_PRESIDENT_2025;
  if(t.mode==='custom')return clamp(Number(t.rate)||0,1,100);
  return 100;
}
export function applyElectorate(s,region,changes){
  const regional=s.settings.kind==='president' && region!=='all';
  s.electorate??={};
  if(Object.hasOwn(changes,'population')){
    const d=districts(s),remaining=d.filter(x=>x.id!==region);
    const rest=largestRemainder(remaining.map(x=>x.n),s.settings.voters-changes.population);
    let i=0;
    s.electorate.sizes=d.map(x=>x.id===region?changes.population:rest[i++]);
  }
  if(changes.issues){
    if(regional){s.areaWeights??={};s.areaWeights[region]=[...changes.issues]}
    else{s.weights=[...changes.issues];s.areaWeights={}}
  }
  for(const dim of ['policy','ideology']){
    if(!changes[dim])continue;
    if(regional){
      s.electorate.regions??={};
      s.electorate.regions[region]??={};
      s.electorate.regions[region][dim]=[...changes[dim]];
    }else{
      s.electorate[dim]=[...changes[dim]];
      for(const override of Object.values(s.electorate.regions||{}))delete override[dim];
    }
  }
}
export function weightsFor(s,area){
  if(s.settings.kind!=='president')return s.weights;
  if(area&&area!=='all')return s.areaWeights?.[area]||s.weights;
  const d=districts(s);
  return largestRemainder(groups.map((g,i)=>tally(d,x=>x.n*x.weights[i])),100);
}
export const regionPopulation=(s,area)=>!area||area==='all'?s.settings.voters:districts(s).find(x=>x.id===area)?.n||0;
export const preferenceMultipliers={policy:[1.5,1,0.75],ideology:[1.3,1,0.85]};
function profileTable(s){
  return groupPreferences(s).map(issueScores=>
    [0,1,2].map(policy=>[0,1,2].map(ideology=>{
      const scores=s.candidates.map((c,i)=>issueScores[i]
        *preferenceMultipliers.policy[Math.abs(policy-(c.policy??1))]
        *preferenceMultipliers.ideology[Math.abs(ideology-(c.ideology??1))]);
      const sum=tally(scores,n=>n);
      return scores.map(n=>n/sum);
    }))
  );
}
export function forecast(s,area='all') {
  const profiles=profileTable(s),expected=s.candidates.map(()=>0);
  for(const d of districts(s)){
    if(area!=='all'&&d.id!==area)continue;
    d.weights.forEach((issue,t)=>d.policy.forEach((policy,p)=>d.ideology.forEach((ideology,k)=>{
      const n=d.n*(d.turnout/100)*issue*policy*ideology/1e6;
      profiles[t][p][k].forEach((chance,i)=>{expected[i]+=n*chance});
    })));
  }
  if(s.vote&&!s.room&&(area==='all'||s.voteRegion===area)){
    const i=s.candidates.findIndex(c=>c.id===s.vote);if(i>=0)expected[i]++;
  }
  return expected.some(n=>n>0)?largestRemainder(expected,1000).map(n=>n/10):expected;
}
export function displayForecast(s,area=s.focus||'all'){
  return s.count?.forecasts?.[area] || (area==='all' && s.frozenForecast) || forecast(s,area);
}
export function virtualTally(s,random=Math.random){
  const ids=s.settings.kind==='assembly'?partiesOf(s):[],candidates=s.candidates;
  if(!candidates.length&&!ids.length)return [];
  const profiles=profileTable(s),partyIndex=new Map(ids.map((id,i)=>[id,i]));
  const affiliations=candidates.map(c=>partyIndex.get(c.party)),represented=new Set(affiliations.filter(i=>i!==undefined));
  function partyWeights(chances){
    const weights=ids.map(()=>0);
    chances.forEach((p,i)=>{if(affiliations[i]!==undefined)weights[affiliations[i]]+=p});
    const average=represented.size?tally(weights,n=>n)/represented.size:1;
    return weights.map((p,i)=>represented.has(i)?p:average);
  }
  const partyProfiles=ids.length?profiles.map(byIssue=>byIssue.map(byPolicy=>byPolicy.map(partyWeights))):null;
  return districts(s).map(d=>{
    const totals=candidates.map(()=>0),partyTotals=ids.map(()=>0);
    const voters=d.turnout>=100?d.n:binomial(d.n,d.turnout/100,random);
    mixCounts(voters,d.weights,random).forEach((n,i)=>mixCounts(n,d.policy,random).forEach((m,p)=>
      mixCounts(m,d.ideology,random).forEach((k,t)=>{
        if(!k)return;
        sampleCounts(k,profiles[i][p][t],random).forEach((v,j)=>{totals[j]+=v});
        if(partyProfiles)sampleCounts(k,partyProfiles[i][p][t],random).forEach((v,j)=>{partyTotals[j]+=v});
      })
    ));
    return {id:d.id,n:voters,electors:d.n,totals,partyTotals};
  });
}
export const countSize=count=>count.total??count.ballots.length+tally(count.virtual||[],d=>d.n);
export function elapsedMs(count,now=Date.now()){
  return clamp(count.elapsed+(count.running ? (now-count.since)*count.speed : 0),0,COUNT_MS);
}
export function countView(s,now=Date.now()){
  const e=s.count;
  if(!e) return null;
  if(e.snapshot) return e.snapshot;
  const total=countSize(e),done=e.finished?total:Math.floor((elapsedMs(e,now)/COUNT_MS)*total);
  const virtual=e.virtual||[],partyIds=partiesOf(s);
  const blank=()=>({done:0,candidateN:0,policyN:0,partyN:0,totals:Object.fromEntries(s.candidates.map(c=>[c.id,0])),
    pledgeTotals:Object.fromEntries(allPledges(s).map(({p})=>[p.id,0])),partyTotals:Object.fromEntries(partyIds.map(p=>[p,0])),
    ...(virtual.length?{virtualN:0,virtualCandidates:Object.create(null),virtualParties:Object.create(null)}:{})});
  const sum=blank(),regions=Object.fromEntries(districts(s).map(d=>[d.id,blank()]));
  const [directDone,...virtualDone]=countedPrefix([e.ballots.length,...virtual.map(d=>d.n)],done);
  for(let i=0;i<directDone;i++){
    const ballot=e.ballots[i];
    for(const bucket of [sum,regions[ballot.region]].filter(Boolean)){
      bucket.done++;
      for(const [key,map,n] of [['vote','totals','candidateN'],['pledgeVote','pledgeTotals','policyN'],['partyVote','partyTotals','partyN']]){
        if(ballot[key]&&Object.hasOwn(bucket[map],ballot[key])){bucket[map][ballot[key]]++;bucket[n]++}
      }
    }
  }
  virtual.forEach((d,i)=>{
    const n=virtualDone[i],candidates=countedPrefix(d.totals,n),parties=countedPrefix(d.partyTotals,n);
    for(const bucket of [sum,regions[d.id]]){
      bucket.done+=n;bucket.virtualN+=n;
      candidates.forEach((v,j)=>{const id=s.candidates[j].id;bucket.totals[id]+=v;bucket.candidateN+=v;bucket.virtualCandidates[id]=(bucket.virtualCandidates[id]||0)+v});
      parties.forEach((v,j)=>{const id=partyIds[j];bucket.partyTotals[id]+=v;bucket.partyN+=v;bucket.virtualParties[id]=(bucket.virtualParties[id]||0)+v});
    }
  });
  const best=Math.max(0,...Object.values(sum.totals));
  const leaders=sum.candidateN?s.candidates.filter(c=>sum.totals[c.id]===best).map(c=>c.id):[];
  return {...sum,leaders,regions,ratio:total?done/total*100:0};
}
export function newPlan(c,s) {
  return { ids:c.pledges.map(p=>p.id),budget:s.settings.budget,weeks:s.settings.weeks,condition:'normal',result:null };
}
export function implement(s,c,plan) {
  let money=plan.budget,time=plan.weeks;
  const selected=plan.ids.map(id=>c.pledges.find(p=>p.id===id)).filter(Boolean);
  const costFactor=plan.condition==='cost'?1.2:1,weekFactor=plan.condition==='delay'?1.3:1;
  const work=selected.map(p=>{
    const targetCost=Math.ceil(p.cost*costFactor),targetWeeks=Math.ceil(p.weeks*weekFactor);
    const share=clamp(Math.min(targetCost ? money/targetCost : 1,time/targetWeeks),0,1);
    const spent=targetCost*share,duration=targetWeeks*share;
    money=Math.max(0,money-spent);time=Math.max(0,time-duration);
    return {id:p.id,share,cost:spent,weeks:duration};
  });
  const completed=Object.fromEntries(work.map(x=>[x.id,x.share]));
  const composition=weightsFor(s,s.settings.region);
  const appeal=groups.map((g,i)=>{
    const same=c.pledges;
    const done=tally(same,p=>(completed[p.id]||0)*affinityFor(i,p.group));
    return (composition[i]/100)*(1-Math.pow(0.38,done));
  });
  const totalProgress=tally(work,p=>p.share)/Math.max(1,c.pledges.length);
  const need={cost:tally(selected,p=>Math.ceil(p.cost*costFactor)),weeks:tally(selected,p=>Math.ceil(p.weeks*weekFactor))};
  return {work,spent:plan.budget-money,usedWeeks:plan.weeks-time,
    satisfaction:Math.round(clamp(35+45*tally(appeal,n=>n)+20*totalProgress,0,100)),
    burn:Math.round((plan.budget-money)/Math.max(1,plan.budget)*100),
    feasibility:selected.length ? Math.floor(fitRatio(need,plan.budget,plan.weeks)*100) : 0,
    finished:work.filter(x=>x.share>=0.999999).length};
}

// 사표: 당선인 외의 후보에게 간 유효표
export function wastedVotes(s,v,winner){
  if(!v||!v.candidateN||!winner)return null;
  const won=v.totals[winner]||0;
  return {wasted:v.candidateN-won,rate:(v.candidateN-won)/v.candidateN*100,winnerShare:won/v.candidateN*100,majority:won*2>v.candidateN};
}
export const electorsOf=count=>tally(count?.virtual||[],d=>d.electors??d.n);
// 공직선거법 제66조 선거공약서 항목
export const fundingTypes=[['reallocate','기존 예산 조정(지출 구조조정)'],['revenue','세입 확대(세금·수입 증가)'],['bond','국채·지방채 발행'],['private','민간 협력·투자 유치'],['grant','국비·도비 등 상급 정부 지원'],['other','기타']];
export function manifestoScore(p){
  const items=[['목표',!!p.goal],['이행 방법',!!p.description],['이행 기간',!!p.weeks],['재원',!!p.funding]];
  return {items,score:items.filter(x=>x[1]).length};
}
