import {preferenceExplanation,distanceExplanation,conceptNames} from './teacher.mjs';
import {areaName,officeName,partiesOf,partyName} from './elections.mjs';
import {icon} from './icons.mjs';
import {groups,requirements,allPledges,forecast,countView,largestRemainder,newPlan,tally,wastedVotes,colors} from './model.mjs';
import {sampleCounts} from './sampling.mjs';
import {allocate,exampleParties} from './seats.mjs';
import {legalSchedule} from './schedule.mjs';
import {citizensTab} from './citizens.mjs';
import {sources} from './data.mjs';
import {e,fmt,pct,btn,tag,panelTitle,pageTitle,empty,colorOf} from './views.mjs';
export function planTargets(s){
  const v=countView(s);let choices=s.count?.finished?s.candidates.filter(c=>c.id===s.count.winner):[...s.candidates];
  let ps=[];
  if(s.count?.finished && v.policyN){
    const most=Math.max(...Object.values(v.pledgeTotals));ps=allPledges(s).filter(({p})=>v.pledgeTotals[p.id]===most).map(x=>x.p);
  } else if(!s.count?.finished&&s.community.length)ps=s.community;
  if(ps.length)choices.push({id:'policy-winners',name:s.count?.finished?'최다 득표 공약':'학생 공동 제안',color:3,pledges:ps});
  return choices;
}
export function planPage(s,ui,plan,c) {
  const intro=pageTitle(s,'plan','예산과 기간을 배분하고, 공약 실행 순서에 따라 유권자 만족도가 어떻게 달라지는지 살펴보세요.');
  if(!c)return intro+`<section class="panel">${empty('flag',s.count?.finished?'이행할 당선안이 아직 없어요':'이행할 공약이 아직 없어요',s.count?.finished?'개표 방송에서 당선 요건과 집계 결과를 확인해 주세요.':'학생 공동 제안이나 후보 공약을 먼저 등록해 주세요.',btn(s.count?'개표 방송 보기':'공약 제안하기',s.count?'goto-live':'propose',s.count?'radio':'plus','btn primary'))}</section>`;
  const choices=planTargets(s),res=plan.result,selected=plan.ids.map(id=>c.pledges.find(p=>p.id===id)).filter(Boolean);
  const req=requirements(selected),ordered=[...selected,...c.pledges.filter(p=>!plan.ids.includes(p.id))];
  return intro+((s.settings.kind==='assembly'||s.settings.kind==='local'&&s.settings.office==='council')?'<p class="notice">의원은 법안·조례안 발의와 예산 심의를 담당합니다. 여기서는 의결 후 정부 또는 지방자치단체가 사업을 집행하는 상황을 모의합니다.</p>':'')+`<div class="plan-context"><span class="title-icon">${icon('flag',21)}</span><div><b>${s.count?.finished?'당선 결과로 이행하기':'개표 전 모의 이행'}</b><small>모의 정책 예산 ${fmt(s.settings.budget)}억 원 · 계획 기간 ${s.settings.weeks}개월</small></div><select id="plan-target" aria-label="이행할 공약 선택">${choices.map(x=>`<option value="${e(x.id)}" ${c.id===x.id?'selected':''}>${e(x.name)}</option>`).join('')}</select></div>
    <div class="plan-grid"><section class="panel roomy">${panelTitle('sliders','공약 이행 계획')}
    <div class="two-cols"><label>집행 가능 예산 (억 원)<input type="number" id="plan-budget" min="1" max="${s.settings.budget}" value="${plan.budget}"></label><label>집행 가능 기간 (개월)<input type="number" id="plan-weeks" min="1" max="${s.settings.weeks}" value="${plan.weeks}"></label></div>
    <label>집행 여건<select id="plan-condition">${[['normal','계획대로 진행'],['cost','물가 상승 · 비용 20% 증가'],['delay','일정 지연 · 기간 30% 증가']].map(([v,n])=>`<option value="${v}" ${plan.condition===v?'selected':''}>${n}</option>`).join('')}</select></label>
    <h3 class="subhead">실행 공약과 우선순위</h3><p class="muted compact">선택한 순서대로 집행하며 예산이나 기간을 다 쓰면 멈춥니다.</p>
    ${ordered.map(p=>{const i=plan.ids.indexOf(p.id);return `<div class="plan-row"><label class="check-row"><input type="checkbox" data-plan-check="${e(p.id)}" ${i!==-1?'checked':''}><span><b>${e(p.title)}</b><small>${fmt(p.cost)}억 원 · ${p.weeks}개월${p.funding?' · 재원 제시':''}</small></span></label><div class="move-pair">${btn('','moveUp','up','icon-btn',`aria-label="${e(p.title)} 우선순위 올리기" data-id="${e(p.id)}" ${i<=0?'disabled':''}`)}${btn('','moveDown','down','icon-btn',`aria-label="${e(p.title)} 우선순위 내리기" data-id="${e(p.id)}" ${i<0||i>=selected.length-1?'disabled':''}`)}</div></div>`}).join('')}
    <div class="total-line"><span>선택한 공약의 기본 소요량</span><b>${fmt(req.cost)}억 원 · ${req.weeks}개월</b></div>${btn('이행 시뮬레이션 실행','runPlan','play','btn primary full',selected.length?'':'disabled')}</section>
    <section class="panel roomy plan-results">${panelTitle('chart','이행 결과')}${res?`<div class="result-stats">${[['smile','유권자 만족도',res.satisfaction,'점'],['purse','예산 소진율',res.burn,'%'],['ballotcheck','실현 가능성',res.feasibility,'%']].map(([i,n,v,unit])=>`<div><span>${icon(i,17)} ${n}</span><b>${v}<small>${unit}</small></b></div>`).join('')}</div>
      <div class="total-line"><span>집행 예산</span><b>${fmt(res.spent)} / ${fmt(plan.budget)}억 원</b></div><div class="total-line"><span>소요 기간</span><b>${fmt(res.usedWeeks)} / ${plan.weeks}개월</b></div>
      <h3 class="subhead">공약별 이행률</h3>${c.pledges.map(p=>{const x=res.work.find(x=>x.id===p.id),val=Math.round(100*(x?.share||0));return `<div class="result-row"><div class="result-label"><span>${e(p.title)}</span><b>${plan.ids.includes(p.id)?val+'%':'미선택'}</b></div><div class="track"><i style="width:${val}%;background:var(--violet)"></i></div></div>`}).join('')}
      <details class="explain"><summary>지표 계산 기준</summary><p>만족도는 기본 35점에 관심사 충족도(45점)와 전체 공약 이행률(20점)을 더한 모형값입니다. 같은 분야의 추가 공약은 만족도 증가 폭이 작아집니다. 예산 소진율은 배정한 예산 중 집행한 비율입니다. 실현 가능성은 선택한 전체 계획을 예산과 기간으로 충당할 수 있는 비율입니다.</p></details>`:empty('chart','계획을 실행하면 결과가 나타나요','공약을 선택한 뒤 이행 시뮬레이션을 실행하세요.')}</section></div>`;
}
const conceptTabs=[['system','선거 제도와 정당'],['schedule','선거 일정과 원칙'],['opinion','여론과 참여'],['citizens','AI 시민의 선택'],['poll','여론조사 체험'],['institutions','국가 기관']];

// ---- 비례대표 의석 계산기 ----
export function mmpDefaults(s){
  const v=countView(s);
  if(s.settings.kind==='assembly'&&s.count?.finished&&v?.partyN){
    return {source:'class',parties:partiesOf(s).map(p=>({name:partyName(s,p),votes:v.partyTotals[p]||0,district:0}))};
  }
  return {source:'example',parties:exampleParties()};
}
export function mmpResult(m){
  const r=allocate({parties:m.parties,threshold:m.threshold,others:m.others,total:300,pr:46});
  const dist=m.parties.reduce((n,p)=>n+(Number(p.district)||0),0)+(Number(m.others)||0);
  const warn=dist!==254?`<p class="notice">${icon('info')} 지역구 당선인 합계가 ${fmt(dist)}석입니다. 제22대 국회 지역구 의석은 254석이므로 합계를 254석에 맞추면 실제 구조와 같아집니다.</p>`:'';
  const modeText={residual:`연동배분의석 합계(${r.linkedSum}석)가 비례대표 46석보다 적어, 남은 ${46-r.linkedSum}석을 득표비율로 다시 나눴습니다(잔여배분의석).`,adjust:`연동배분의석 합계(${r.linkedSum}석)가 비례대표 46석보다 많아, 46석을 연동배분의석 비율로 다시 나눴습니다(조정의석).`,exact:'연동배분의석 합계가 정확히 46석입니다.'}[r.mode];
  return `${warn}<div class="table-scroll"><table class="mmp-table"><thead><tr><th>정당</th><th>정당 득표율</th><th>의석 배분 대상</th><th>① 연동 계산값</th><th>② 연동배분</th><th>③ 비례 최종</th><th>지역구</th><th>총 의석</th><th>병립형이면</th></tr></thead><tbody>
  ${r.rows.map(x=>`<tr class="${x.qualified?'':'muted-row'}"><th>${e(x.name)}</th><td>${pct(x.share)}%</td><td>${x.qualified?'예':'아니오'}</td><td>${x.qualified?x.raw.toFixed(2):'–'}</td><td>${x.linked}</td><td><b>${x.pr}</b></td><td>${x.district}</td><td><b>${x.seats}</b> <small>(${pct(x.seatShare)}%)</small></td><td>${x.parallelSeats}</td></tr>`).join('')}
  </tbody></table></div><p class="help">${modeText} 계산 기준값 = 300 − 의석 배분 대상이 아닌 쪽의 지역구 당선인 ${fmt(r.nonQualDistrict)}석 = ${fmt(r.base)}석.</p>`;
}
function mmpPanel(s,ui){
  const m=ui.mmp;
  return `<section class="panel roomy mmp-panel">${panelTitle('landmark','국회의원 비례대표 의석 계산기 (준연동형)')}
  <p>제22대 국회는 지역구 254석과 비례대표 46석, 모두 300석입니다. 비례대표는 정당 득표비율로 “전체 300석 중 받아야 할 몫”을 먼저 구하고, 지역구에서 이미 얻은 의석을 뺀 값의 절반을 연동해 배분합니다(공직선거법 제189조).</p>
  <div class="formula">연동배분의석 = [(300 − 배분 대상 아닌 지역구 당선인) × 득표비율 − 해당 정당 지역구 당선인] ÷ 2<small>소수점 첫째 자리에서 반올림 · 1 미만이면 0</small></div>
  <div class="two-cols"><label>봉쇄조항<select id="mmp-threshold"><option value="law2024" ${m.threshold==='law2024'?'selected':''}>2024 총선 적용: 득표 3% 이상 또는 지역구 5석 이상</option><option value="none" ${m.threshold==='none'?'selected':''}>봉쇄조항 없음 (2026.1.29 헌재 위헌 결정 이후)</option></select></label>
  <label>무소속 등 기타 지역구 당선인<input id="mmp-others" type="number" min="0" max="254" value="${m.others}"></label></div>
  <div class="table-scroll"><table class="mmp-input"><thead><tr><th>정당</th><th>정당 득표(표 또는 %)</th><th>지역구 당선인</th></tr></thead><tbody>${m.parties.map((p,i)=>`<tr><th><input data-mmp="${i}:name" maxlength="20" value="${e(p.name)}" aria-label="정당 이름"></th><td><input data-mmp="${i}:votes" type="number" min="0" value="${p.votes}" aria-label="${e(p.name)} 득표"></td><td><input data-mmp="${i}:district" type="number" min="0" max="254" value="${p.district}" aria-label="${e(p.name)} 지역구 당선인"></td></tr>`).join('')}</tbody></table></div>
  <div class="actions mmp-actions">${btn('정당 추가','mmpAdd','plus','btn small')}${btn('가상 예시로 되돌리기','mmpExample','reset','btn small')}${s.settings.kind==='assembly'&&s.count?.finished&&countView(s)?.partyN?btn('우리 반 정당 득표 불러오기','mmpClass','download','btn small'):''}</div>
  <div id="mmp-result">${mmpResult(m)}</div>
  <details class="explain"><summary>봉쇄조항과 헌법재판소 결정</summary><p>2024년 제22대 총선에서는 전국 정당 득표 3% 이상 또는 지역구 5석 이상을 얻은 정당만 비례대표 의석을 받았습니다(공직선거법 제189조 제1항). 헌법재판소는 2026년 1월 29일 이 조항이 평등선거 원칙에 어긋난다며 위헌으로 결정했습니다(2020헌마956). 이후 새 기준이 입법되었는지는 국가법령정보센터에서 확인하세요.</p><p><a href="${sources.threshold.url}" target="_blank" rel="noopener">${sources.threshold.label}</a> · <a href="${sources.law.url}" target="_blank" rel="noopener">${sources.law.label}</a></p></details>
  <p class="help">기본 숫자는 계산 연습을 위한 가상 예시이며 실제 선거 결과가 아닙니다.</p></section>`;
}

// ---- 여론조사 체험 ----
export function drawPoll(s,n){
  const shares=forecast(s),counts=sampleCounts(n,shares.map(x=>Math.max(0,x)),Math.random);
  return {n,counts,at:Date.now()};
}
function pollPanel(s,ui){
  const p=ui.poll,shares=forecast(s),v=countView(s),actual=s.count?.finished&&v?.candidateN?s.candidates.map(c=>v.totals[c.id]/v.candidateN*100):null;
  const last=p.draws.at(-1);
  const moe=n=>1.96*Math.sqrt(.25/n)*100;
  return `<div class="analysis-grid"><section class="panel roomy">${panelTitle('dice','표본을 뽑아 여론조사 하기')}
  <p>가상 유권자 전체(모집단)에서 일부(표본)만 무작위로 뽑아 지지율을 조사합니다. 표본이 클수록 결과가 모집단에 가까워지는지 확인해 보세요.</p>
  <div class="chips">${[100,400,1000].map(n=>btn(n+'명 조사','pollSize','','chip'+(p.n===n?' selected':''),`data-id="${n}"`)).join('')}</div>
  <div class="actions" style="margin-top:12px">${btn('표본 뽑기','pollDraw','dice','btn primary')}${btn('10번 반복','pollDraw10','reset','btn')}${p.draws.length?btn('기록 지우기','pollClear','trash','btn small'):''}</div>
  ${last?`<h3 class="subhead">이번 조사 결과 (표본 ${fmt(last.n)}명)</h3>${s.candidates.map((c,i)=>{const sh=last.counts[i]/last.n*100;return `<div class="result-row"><div class="result-label"><b>${e(c.name)}</b><span>${pct(sh)}% <small>±${pct(1.96*Math.sqrt(sh/100*(1-sh/100)/last.n)*100)}%p</small></span></div><div class="track"><i style="width:${sh}%;background:${colorOf(c).ink}"></i></div></div>`}).join('')}
  <p class="help">95% 신뢰수준 최대 표본오차 ±${pct(moe(last.n))}%p (단순무작위추출 가정, 1.96×√(0.25÷n)).</p>`:'<p class="muted">표본 크기를 고르고 “표본 뽑기”를 눌러 보세요.</p>'}</section>
  <section class="panel roomy">${panelTitle('chart','조사를 여러 번 하면?')}
  ${p.draws.length?`<div class="table-scroll"><table><thead><tr><th>회차</th><th>표본</th>${s.candidates.map(c=>`<th>${e(c.name)}</th>`).join('')}</tr></thead><tbody>${p.draws.map((d,k)=>`<tr><th>${k+1}</th><td>${fmt(d.n)}</td>${d.counts.map(x=>`<td>${pct(x/d.n*100)}%</td>`).join('')}</tr>`).join('')}
  <tr class="strong-row"><th>모집단 예측</th><td>${fmt(s.settings.voters)}</td>${shares.map(x=>`<td>${pct(x)}%</td>`).join('')}</tr>${actual?`<tr class="strong-row"><th>실제 개표</th><td>${fmt(v.candidateN)}</td>${actual.map(x=>`<td>${pct(x)}%</td>`).join('')}</tr>`:''}</tbody></table></div>`:'<p class="muted">조사를 여러 번 하면 표본마다 결과가 조금씩 달라집니다. 그 차이가 표본오차 범위 안에 있는지 비교해 보세요.</p>'}
  <div class="learning-callout"><small>알아 두기</small><strong>여론조사 공표 금지 기간</strong><span>공직선거법 제108조에 따라 선거일 전 6일부터 선거일 투표 마감 시각까지는 선거에 관한 여론조사 결과를 공표하거나 보도할 수 없습니다.</span></div></section></div>`;
}

export function learnPage(s,ui){
  const v=countView(s),isActual=!!(s.count?.finished&&v?.candidateN),shares=s.frozenForecast||forecast(s);
  const values=s.candidates.map((c,i)=>isActual?v.totals[c.id]:shares[i]);
  const ctab=ui.concept,base=isActual?'최종 후보 득표':'현재 여론 예측';
  let content='';
  if(ctab==='system'){
    const parties=new Map(partiesOf(s).map(id=>[id,0]));
    s.candidates.forEach((c,i)=>{if(c.party)parties.set(c.party,(parties.get(c.party)||0)+values[i])});
    const usingParty=s.settings.kind==='assembly'&&s.count?.finished&&v.partyN>0;
    if(usingParty){for(const p of parties.keys())parties.set(p,v.partyTotals[p]||0)}
    const entries=[...parties],seats=largestRemainder(entries.map(p=>p[1]),ui.seats),total=tally(entries,p=>p[1]);
    const top=Math.max(0,...values),leaders=s.candidates.filter((c,i)=>values[i]===top);
    const sum=tally(values,x=>x),w=isActual&&s.count.winner?wastedVotes(s,v,s.count.winner):null,lead=sum?top/sum*100:0;
    content=`<div class="analysis-grid"><section class="panel roomy">${panelTitle('vote','한 명을 뽑는다면')}<p>상대 다수 대표제에서는 한 선거구에서 가장 많은 표를 얻은 후보가 당선됩니다. 과반 득표가 필요하지는 않습니다.</p><div class="learning-callout"><small>${base} 기준 · 단일 선거구</small><strong>${leaders.length?leaders.map(c=>e(c.name)).join(' · '):'후보 등록 전'}</strong><span>${leaders.length>1?'공동 1위':leaders.length?'최다 지지 후보 · 득표율 '+pct(lead)+'%':''}</span></div>
    <h3 class="subhead">사표(死票)</h3><p>당선되지 못한 후보에게 간 표는 당선인 결정에 반영되지 않아 사표라고 부릅니다. ${w?`이번 선거의 사표는 <b>${fmt(w.wasted)}표(${pct(w.rate)}%)</b>이고, 당선인은 ${w.majority?'과반을 얻었습니다':'과반을 얻지 못했지만 최다 득표로 당선되었습니다'}.`:sum?`현재 예측대로라면 사표는 약 <b>${pct(100-lead)}%</b>입니다.`:''}</p>
    <h3 class="subhead">정당과 무소속</h3><p>정당은 정치적 견해가 비슷한 사람들이 정권 획득과 정책 실현을 위해 만든 조직입니다. 후보 등록 때 모의 정당을 입력하거나 무소속으로 출마할 수 있어요.</p></section>
    <section class="panel roomy">${panelTitle('compare','의석을 나누어 뽑는다면')}<label class="inline-field">모의 의회 의석 수<input id="seats" type="number" min="2" max="30" value="${ui.seats}"></label><p class="muted">${usingParty?'이 선거에서 후보표와 별도로 행사한 정당표를 사용합니다.':'후보별 지지를 정당별로 합쳐 정당표로 가정합니다.'} 무소속을 제외하고 최대 잔여 방식으로 의석을 배분합니다. 같은 잔여는 등록 순으로 처리합니다. 실제 국회의원 비례대표 의석은 아래 준연동형 계산기를 참고하세요.</p>
    <table><thead><tr><th>모의 정당</th><th>정당표 비율</th><th>의석</th></tr></thead><tbody>${entries.map(([party,n],i)=>`<tr><th>${e(partyName(s,party))}</th><td>${pct(total?n/total*100:0)}%</td><td>${total?seats[i]:0}석</td></tr>`).join('')}</tbody></table>${!entries.length?'<p class="muted">교사 관리에서 모의 정당을 등록해 보세요.</p>':''}</section></div>${mmpPanel(s,ui)}`;
  }else if(ctab==='schedule'){
    content=`<div class="analysis-grid"><section class="panel roomy">${panelTitle('calendar',(s.settings.kind==='president'?'대통령선거':'국회의원·지방선거')+' 일정')}${legalSchedule(s.settings.kind)}</section>
    <section class="panel roomy">${panelTitle('ballotcheck','민주 선거의 네 원칙')}${[['보통 선거','재산·성별 등에 관계없이 일정 연령 이상의 국민에게 선거권을 보장합니다.'],['평등 선거','각 유권자의 표는 동등한 가치를 가집니다.'],['직접 선거','유권자가 대표자를 직접 선택합니다.'],['비밀 선거','누구에게 투표했는지 다른 사람이 알 수 없도록 보장합니다.']].map(([t,d])=>`<div class="concept-line"><b>${t}</b><span>${d}</span></div>`).join('')}
    <p class="help">헌법 제41조 제1항(국회의원)과 제67조 제1항(대통령)은 보통·평등·직접·비밀선거를 규정합니다. 이 앱도 투표 내용은 교사에게 공개하지 않고 참여 여부만 기록합니다.</p></section></div>`;
  }else if(ctab==='opinion'){
    const t=s.turnout?.mode&&s.turnout.mode!=='all';
    content=`<div class="analysis-grid"><section class="panel roomy">${panelTitle('users','여론과 선거 결과')}<p>여론은 공적 문제에 대한 사람들의 의견입니다. 지역별 가상 유권자 수와 관심사·정책 선호·정치 성향의 수업용 분포를 사용해 예상 득표율을 계산합니다.</p><details class="explain"><summary>모의 유권자는 어떻게 판단할까요?</summary><p>${preferenceExplanation}</p><p>${distanceExplanation}</p><p>지역별 지지율은 교사가 정한 가상 인원과 성향 분포에서 계산합니다.</p>${btn('AI 시민의 선택 과정 자세히 보기','concept','','text-btn','data-id="citizens"')}</details><div class="learning-callout"><small>비교 활동</small><strong>예측은 얼마나 달랐을까?</strong><span>가장 큰 차이가 난 후보를 찾고, 실제 투표자의 관심사가 모형과 어떻게 달랐을지 설명해 보세요.</span></div>${btn('득표율 비교표 보기','goto-live','chart','btn small')}</section>
    <section class="panel roomy">${panelTitle('chart','투표 참여와 기권')}<p>투표율은 선거인 가운데 실제로 투표한 사람의 비율입니다. 2026년 6월 제9회 전국동시지방선거의 전국 투표율은 61.0%, 2025년 6월 제21대 대통령선거는 79.4%였습니다.</p><p>${t?'현재 이 선거는 투표율을 반영하고 있어, 투표하지 않은 가상 유권자는 기권으로 처리됩니다.':'현재 이 선거는 가상 유권자가 모두 투표한다고 가정합니다. 교사 관리 → 모의 유권자·투표율에서 실제 투표율을 반영할 수 있습니다.'}</p><div class="learning-callout"><small>탐구 질문</small><strong>지역별 투표율 차이는 결과를 바꿀까?</strong><span>투표율을 “전원 투표”와 “실제 투표율”로 바꿔 개표해 보고 후보별 득표율이 어떻게 달라지는지 비교해 보세요.</span></div></section></div>`;
  }else if(ctab==='citizens'){
    content=citizensTab(s,ui);
  }else if(ctab==='poll'){
    content=pollPanel(s,ui);
  }else{
    const q=ui.quiz||'',correct=q==='국회';
    content=`<div class="analysis-grid"><section class="panel roomy">${panelTitle('school','국가 예산과 권력 분립')}${[['국회','법률을 제정하고 정부가 제출한 예산안을 심의·확정합니다. 국정감사 등으로 행정부를 견제합니다.'],['정부','예산안을 편성해 국회에 제출하고, 확정된 예산에 따라 정책을 집행합니다.'],['법원·헌법재판소','법원은 구체적 사건에서 법을 해석·적용합니다. 헌법재판소는 위헌법률심판, 헌법소원 등 헌법재판을 담당합니다.']].map(([t,d])=>`<div class="concept-line"><b>${t}</b><span>${d}</span></div>`).join('')}</section><section class="panel roomy">${panelTitle('purse','공약이 예산이 되기까지')}<p>대통령은 행정부를 이끌고, 국회의원은 법률안과 예산안을 심의합니다. 지방자치단체장은 지방의회가 의결한 예산을 집행합니다. 같은 공약도 선출직의 권한에 따라 실현 경로가 달라집니다.</p><h3 class="subhead">우리나라에서 정부 예산안을 심의·확정하는 기관은?</h3><div class="chips">${['정부','국회','법원'].map(x=>btn(x,'quiz','','chip'+(q===x?' selected':''),`data-id="${x}"`)).join('')}</div>${q?`<p class="notice">${correct?'맞아요. 헌법 제54조에 따라 국회가 국가의 예산안을 심의·확정합니다.':'정부가 예산안을 편성한 뒤 국민의 대표 기관이 이를 심의·확정합니다. 다시 선택해 보세요.'}</p>`:''}</section></div>`;
  }
  if(ctab==='system')content+=`<section class="panel roomy system-note">${panelTitle('landmark','이 선거에서 선출하는 대표')}<p><b>${officeName(s.settings.kind,s.settings.office)}</b> · ${s.settings.kind==='president'?'전국을 하나의 선거구로 봅니다. 시·도별 1위 횟수가 아니라 전국 유효 후보표의 합계로 당선인을 결정합니다.':s.settings.kind==='assembly'?'선택 지역의 모의 지역구에서 한 명을 선출합니다. 유권자는 지역구 후보 한 표와 비례대표 정당 한 표를 따로 행사할 수 있습니다.':'선택한 시·도의 단체장 또는 모의 광역의원 지역구 대표 한 명을 선출합니다. 실제 지방선거에는 기초자치단체장, 기초의원, 교육감 선거 등도 있습니다.'}</p><small>공약 투표는 학생들이 정책 선호를 분석하기 위해 추가한 수업 활동입니다. <a href="${sources.law.url}" target="_blank" rel="noopener">공직선거법</a></small></section>`;
  const questions={system:'한 명을 뽑는 선거와 여러 의석을 나누는 선거에서, 어떤 의견의 대표성이 달라졌나요? 봉쇄조항이 있을 때와 없을 때를 비교해 보세요.',schedule:'선거 일정의 각 단계(후보 등록, 선거운동, 여론조사 공표 금지, 사전투표)가 왜 필요한지 민주 선거의 원칙과 연결해 써 보세요.',opinion:'예측과 실제 득표율의 차이를 수치 하나 이상으로 설명하고, 그 이유를 써 보세요.',citizens:'뽑아 본 AI 시민은 어떤 기준 때문에 그 후보를 골랐나요? 판단 경로가 달랐다면 선택이 어떻게 바뀌었을지, 실제 유권자와 비교해 써 보세요.',poll:'표본 크기에 따라 조사 결과가 어떻게 달라졌나요? 표본오차와 연결해 설명해 보세요.',institutions:'선택한 공약은 누가 제안하고, 어느 기관이 예산을 심의하며, 누가 집행해야 할까요?'};
  return pageTitle(s,'learn','고2 정치 · 모의 선거 결과를 가지고 선거 제도, 여론, 정당과 국가 기관을 탐구하세요.')+
    `<div class="concept-tabs">${conceptTabs.map(([k,n])=>btn(n,'concept','','chip'+(ctab===k?' selected':''),`data-id="${k}"`)).join('')}</div>${content}<section class="panel roomy reflection">${panelTitle('edit','나의 분석 기록')}<label for="reflection">${questions[ctab]}</label><textarea id="reflection" maxlength="2500" rows="3" placeholder="관찰한 결과와 나의 해석을 기록하세요.">${e(ui.reflection||'')}</textarea><small>${s.room&&!s.room.host?'자동 저장되며 선생님이 수업 기록으로 볼 수 있습니다.':'이 기기에 자동 저장됩니다.'}</small></section>`;
}
