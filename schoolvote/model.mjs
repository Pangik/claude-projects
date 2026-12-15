import {sampleCounts,mixCounts,countedPrefix,binomial} from './sampling.mjs';
import {ELECTORS_2026,TURNOUT_2026,TURNOUT_PRESIDENT_2025,POPULATION_2026,POPULATION_TOTAL} from './data.mjs';
import {areas,validArea,kinds,titleFor,makeCandidates,partiesOf} from './elections.mjs';
export const groups = [
  { id: 'food', name: '생활·복지', icon: 'heart', color: '#a48ae9', tint: '#f1ebfc', deep:'#8562bf' },
  { id: 'study', name: '경제·일자리', icon: 'briefcase', color: '#a8d777', tint: '#eef6e5', deep:'#68964a' },
  { id: 'event', name: '환경·교통', icon: 'leaf', color: '#7dbce2', tint: '#e8f3fa', deep:'#578eaf' },
  { id: 'rules', name: '교육·문화', icon: 'flag', color: '#d9add3', tint: '#f8edf6', deep:'#9a5d90' },
  { id: 'facility', name: '지역 인프라', icon: 'school', color: '#8bc8bc', tint: '#e8f5f0', deep:'#3f8478' }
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
    weights:[...defaultIssues],areaWeights:{},vote:null,partyVote:null,pledgeVote:null,voteRegion:null,community:[],count:null,plan:null,nextNo:4,
    candidates:makeCandidates(kind,region,office),phase:'practice'};
}
export const fields = groups;
// 관심 분야와 공약 분야가 같을 때만 '관심 일치'로 봅니다.
const affinityFor = (g,field) => groups[g]?.id===field?1:0;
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
// ---- 가상 유권자(AI 시민) 분포: 모두 수업용 기본값이며 실제 여론조사 결과가 아닙니다 ----
export const defaultIssues=[30,25,20,15,10];
const defaultPolicy=[30,40,30];
const defaultIdeology=[15,20,30,20,15];
const defaultDecision=[35,30,20,15];
export const decisionTypes=[
  {id:'policy',name:'공약·정책 중심',short:'공약형',theory:'합리적 선택 모형(쟁점 투표)',desc:'자기 관심 분야의 공약이 있는지, 예산·기간 안에서 실현 가능한지를 가장 중요하게 봅니다.'},
  {id:'party',name:'정당·이념 중심',short:'이념형',theory:'사회심리학적 모형(정당 일체감)',desc:'후보가 공약보다 자신과 정치 성향·정책 기조가 가까운지를 가장 중요하게 봅니다.'},
  {id:'image',name:'후보 호감·여론 중심',short:'호감형',theory:'후보자 요인·여론 반응',desc:'다른 시민의 공감과 응원 댓글이 많은, 인기 있는 후보와 공약에 끌립니다.'},
  {id:'swing',name:'부동층(여러 기준 고루)',short:'부동층',theory:'지지 정당이 뚜렷하지 않은 유권자',desc:'한 가지 기준에 치우치지 않고 모든 기준을 같은 비중으로 따집니다.'}
];
// 판단 경로별 기준 가중치: 관심 일치, 실현 가능성, 정책 기조, 정치 성향, 호감·여론
export const criteria=[['interest','관심 분야 일치'],['feasible','실현 가능성'],['policy','정책 기조 일치'],['ideology','정치 성향 근접'],['popular','호감·여론']];
export const decisionWeights={policy:[.45,.25,.2,.1,0],party:[.1,0,.2,.6,.1],image:[.15,.15,0,.15,.55],swing:[.2,.2,.2,.2,.2]};
export const CHOICE_SPREAD=.12;
export function electorateSettings(s,region='all'){
  const local=s.settings.kind==='president' && region!=='all';
  const override=local?s.electorate?.regions?.[region]:null;
  return {
    issues:(local && s.areaWeights?.[region]) || s.weights,
    policy:override?.policy || s.electorate?.policy || defaultPolicy,
    ideology:override?.ideology || s.electorate?.ideology || defaultIdeology,
    decision:override?.decision || s.electorate?.decision || defaultDecision
  };
}
export function districts(s){
  const national=s.settings.kind==='president';
  const ids=national?areas.map(a=>a[0]):[s.settings.region];
  const b=s.electorate?.basis;
  const basis=b==='equal'?ids.map(()=>1):b==='population'?ids.map(id=>POPULATION_2026[id]||1):ids.map(id=>ELECTORS_2026[id]||1);
  const custom=national&&b==='custom'&&s.electorate?.sizes?.length===ids.length&&tally(s.electorate.sizes,n=>n)===s.settings.voters;
  const sizes=custom?[...s.electorate.sizes]:largestRemainder((national && s.electorate?.sizes) || basis,s.settings.voters);
  return ids.map((id,i)=>{
    const mix=electorateSettings(s,id);
    return {id,n:sizes[i],turnout:turnoutFor(s,id),weights:mix.issues,policy:mix.policy,ideology:mix.ideology,decision:mix.decision};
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
    // 시·도 인원은 서로 독립적으로 정하고, 전국 인원은 그 합계가 됩니다.
    const sizes=districts(s).map(x=>x.id===region?changes.population:x.n);
    s.electorate.basis='custom';s.electorate.sizes=sizes;s.settings.voters=tally(sizes,n=>n);
  }
  if(changes.issues){
    if(regional){s.areaWeights??={};s.areaWeights[region]=[...changes.issues]}
    else{s.weights=[...changes.issues];s.areaWeights={}}
  }
  for(const dim of ['policy','ideology','decision']){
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
// ---- AI 시민의 선택 경로 ----
// 1) 시민 한 명은 [관심 분야 × 정책 기조 × 정치 성향 × 판단 경로] 조합 하나에 속합니다.
// 2) 각 후보(또는 공약)를 다섯 기준으로 0~1점 평가하고, 판단 경로별 가중치로 합산합니다.
// 3) 점수가 높을수록 고를 확률이 커지도록(소프트맥스) 바꾼 뒤 확률에 따라 한 표를 뽑습니다.
const popularity=ps=>tally(ps,p=>(p.likes||0)+2*(p.comments?.length||0));
function manifestoRatio(ps){return ps.length?tally(ps,p=>manifestoScore(p).score)/(ps.length*4):0}
export function candidateFeatures(s){
  const pop=s.candidates.map(c=>popularity(c.pledges)),maxPop=Math.max(0,...pop);
  return s.candidates.map((c,i)=>({
    fieldCount:groups.map(g=>c.pledges.filter(p=>p.group===g.id).length),
    feasible:c.pledges.length?fitRatio(requirements(c.pledges),s.settings.budget,s.settings.weeks)*(.5+.5*manifestoRatio(c.pledges)):0,
    policy:c.policy??1,ideology:c.ideology??2,popular:maxPop?pop[i]/maxPop:.5
  }));
}
function pledgeFeatures(s){
  const list=allPledges(s),pop=list.map(({p})=>popularity([p])),maxPop=Math.max(0,...pop);
  return list.map(({p,c},i)=>({id:p.id,group:p.group,
    feasible:Math.min(1,s.settings.budget/Math.max(1,p.cost),s.settings.weeks/Math.max(1,p.weeks))*(.5+.5*manifestoScore(p).score/4),
    policy:c?c.policy??1:null,ideology:c?c.ideology??2:null,popular:maxPop?pop[i]/maxPop:.5}));
}
// 한 시민(관심 i, 정책 p, 성향 k)이 한 대상을 보는 다섯 기준 점수
export function criterionScores(f,i,p,k){
  const interest=f.fieldCount?1-Math.pow(.5,f.fieldCount[i]):(f.group===groups[i].id?1:0);
  return [interest,f.feasible,f.policy==null?.5:1-Math.abs(p-f.policy)/2,f.ideology==null?.5:1-Math.abs(k-f.ideology)/4,f.popular];
}
export function choiceChances(scores){
  const top=Math.max(...scores),ex=scores.map(v=>Math.exp((v-top)/CHOICE_SPREAD)),sum=tally(ex,n=>n);
  return ex.map(n=>n/sum);
}
function profileTable(features){
  return groups.map((g,i)=>[0,1,2].map(p=>[0,1,2,3,4].map(k=>decisionTypes.map(t=>{
    const w=decisionWeights[t.id];
    return choiceChances(features.map(f=>criterionScores(f,i,p,k).reduce((sum,x,j)=>sum+x*w[j],0)));
  }))));
}
// 한 지역 시민을 조합별 인원으로 나누어 cb(조합, 인원)를 부릅니다.
function eachSegment(d,n,random,cb){
  mixCounts(n,d.weights,random).forEach((a,i)=>mixCounts(a,d.policy,random).forEach((b,p)=>
    mixCounts(b,d.ideology,random).forEach((c,k)=>mixCounts(c,d.decision,random).forEach((m,t)=>{if(m)cb(i,p,k,t,m)}))));
}
export function forecast(s,area='all') {
  const expected=s.candidates.map(()=>0);
  if(!s.candidates.length)return expected;
  const profiles=profileTable(candidateFeatures(s));
  for(const d of districts(s)){
    if(area!=='all'&&d.id!==area)continue;
    d.weights.forEach((a,i)=>d.policy.forEach((b,p)=>d.ideology.forEach((c,k)=>d.decision.forEach((m,t)=>{
      const n=d.n*(d.turnout/100)*a*b*c*m/1e8;
      profiles[i][p][k][t].forEach((chance,j)=>{expected[j]+=n*chance});
    }))));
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
  const ids=s.settings.kind==='assembly'?partiesOf(s):[],candidates=s.candidates,pledges=pledgeFeatures(s);
  if(!candidates.length&&!ids.length&&!pledges.length)return [];
  const profiles=candidates.length?profileTable(candidateFeatures(s)):null,pledgeProfiles=pledges.length?profileTable(pledges):null;
  const partyIndex=new Map(ids.map((id,i)=>[id,i]));
  const affiliations=candidates.map(c=>partyIndex.get(c.party)),represented=new Set(affiliations.filter(i=>i!==undefined));
  function partyWeights(chances){
    const weights=ids.map(()=>0);
    chances.forEach((p,i)=>{if(affiliations[i]!==undefined)weights[affiliations[i]]+=p});
    const average=represented.size?tally(weights,n=>n)/represented.size:1;
    return weights.map((p,i)=>represented.has(i)?p:average);
  }
  return districts(s).map(d=>{
    const totals=candidates.map(()=>0),partyTotals=ids.map(()=>0),pledgeTotals=pledges.map(()=>0),byType=decisionTypes.map(()=>candidates.map(()=>0));
    const voters=d.turnout>=100?d.n:binomial(d.n,d.turnout/100,random);
    eachSegment(d,voters,random,(i,p,k,t,m)=>{
      if(profiles){
        sampleCounts(m,profiles[i][p][k][t],random).forEach((v,j)=>{totals[j]+=v;byType[t][j]+=v});
        if(ids.length)sampleCounts(m,partyWeights(profiles[i][p][k][t]),random).forEach((v,j)=>{partyTotals[j]+=v});
      }else if(ids.length)sampleCounts(m,ids.map(()=>1),random).forEach((v,j)=>{partyTotals[j]+=v});
      if(pledgeProfiles)sampleCounts(m,pledgeProfiles[i][p][k][t],random).forEach((v,j)=>{pledgeTotals[j]+=v});
    });
    return {id:d.id,n:voters,electors:d.n,totals,partyTotals,pledgeIds:pledges.map(x=>x.id),pledgeTotals,byType};
  });
}
// 시민 한 명을 무작위로 뽑아 선택 과정을 단계별로 보여 주기 위한 함수
export function sampleCitizen(s,random=Math.random){
  const d=districts(s).filter(x=>x.n>0);if(!d.length)return null;
  const pick=(ws)=>{let r=random()*tally(ws,n=>n);for(let i=0;i<ws.length;i++){r-=ws[i];if(r<0)return i}return ws.length-1};
  const di=pick(d.map(x=>x.n)),dist=d[di];
  const c={region:dist.id,turnout:dist.turnout,votes:random()*100<dist.turnout,interest:pick(dist.weights),policy:pick(dist.policy),ideology:pick(dist.ideology),decision:pick(dist.decision)};
  const w=decisionWeights[decisionTypes[c.decision].id];
  const rows=(features,names)=>{
    const scored=features.map((f,j)=>{const parts=criterionScores(f,c.interest,c.policy,c.ideology);return {name:names[j],parts,score:parts.reduce((sum,x,q)=>sum+x*w[q],0)}});
    const ch=choiceChances(scored.map(x=>x.score));scored.forEach((x,j)=>x.chance=ch[j]);
    const pickIndex=pick(ch);return {rows:scored,choice:pickIndex};
  };
  c.weights=w;
  if(s.candidates.length)c.candidates=rows(candidateFeatures(s),s.candidates.map(x=>x.name));
  const pl=allPledges(s);if(pl.length)c.pledges=rows(pledgeFeatures(s),pl.map(({p})=>p.title));
  return c;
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
    const n=virtualDone[i],candidates=countedPrefix(d.totals,n),parties=countedPrefix(d.partyTotals,n),pledges=d.pledgeTotals?countedPrefix(d.pledgeTotals,n):[];
    for(const bucket of [sum,regions[d.id]]){
      bucket.done+=n;bucket.virtualN+=n;
      candidates.forEach((v,j)=>{const id=s.candidates[j].id;bucket.totals[id]+=v;bucket.candidateN+=v;bucket.virtualCandidates[id]=(bucket.virtualCandidates[id]||0)+v});
      parties.forEach((v,j)=>{const id=partyIds[j];bucket.partyTotals[id]+=v;bucket.partyN+=v;bucket.virtualParties[id]=(bucket.virtualParties[id]||0)+v});
      pledges.forEach((v,j)=>{const id=d.pledgeIds[j];if(Object.hasOwn(bucket.pledgeTotals,id)){bucket.pledgeTotals[id]+=v;bucket.policyN+=v}});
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

// 판단 경로별 AI 시민 후보 득표(개표 완료 기준 전체 합계)
export function votesByDecision(count){
  const v=count?.virtual||[];if(!v.length||!v[0].byType)return null;
  return decisionTypes.map((t,ti)=>v[0].byType[ti].map((_,j)=>tally(v,d=>d.byType[ti][j])));
}
export const NATIONAL_POPULATION=POPULATION_TOTAL;
