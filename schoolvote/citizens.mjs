// AI 시민(가상 유권자)이 후보와 공약을 고르는 경로를 보여 주는 화면
import {groups,decisionTypes,decisionWeights,criteria,CHOICE_SPREAD,votesByDecision,countView,tally} from './model.mjs';
import {policyNames,ideologyNames,areaName} from './elections.mjs';
import {e,fmt,pct,btn,panelTitle,colorOf} from './views.mjs';

const pctw=x=>Math.round(x*100)+'%';
export const criteriaHelp=[
  ['관심 분야 일치','시민의 관심 분야와 같은 분야의 공약이 있으면 점수가 오릅니다. 같은 분야 공약이 1개면 0.5, 2개면 0.75, 3개면 0.875점입니다.'],
  ['실현 가능성','공약 전체 예산·기간이 한도 안에 들어오는 정도(0~1)에, 공약서 항목(목표·이행 방법·기간·재원)을 얼마나 갖췄는지를 반영합니다.'],
  ['정책 기조 일치','공공 지원 중심·혼합형·시장 자율 중심 3단계에서 시민과 후보가 같으면 1점, 한 단계 차이 0.5점, 두 단계 차이 0점입니다.'],
  ['정치 성향 근접','진보~보수 5단계에서 같으면 1점, 한 단계 멀어질 때마다 0.25점씩 낮아집니다.'],
  ['호감·여론','공감 수와 응원 댓글(1개=공감 2개로 계산)이 가장 많은 후보를 1점으로 놓고 비율로 계산합니다.']
];
export function decisionTable(){
  return `<div class="table-scroll"><table class="decision-table"><thead><tr><th>판단 경로</th>${criteria.map(([,n])=>`<th>${n}</th>`).join('')}</tr></thead><tbody>
  ${decisionTypes.map(t=>`<tr><th>${t.name}<small>${t.theory}</small></th>${decisionWeights[t.id].map(w=>`<td>${w?pctw(w):'–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
export function pathExplanation(){
  return `<ol class="judgment-list">
  <li><b>시민의 특성 정하기</b><p>지역 인원만큼 시민을 만들고, 각 시민에게 관심 분야(5개)·정책 기조(3단계)·정치 성향(5단계)·판단 경로(4유형)를 교사가 정한 비율대로 나누어 줍니다.</p></li>
  <li><b>투표 참여</b><p>투표율을 반영하면 투표율만큼만 확률적으로 투표하고 나머지는 기권합니다.</p></li>
  <li><b>다섯 기준으로 채점</b><p>후보(또는 공약)마다 관심 분야 일치·실현 가능성·정책 기조 일치·정치 성향 근접·호감·여론을 0~1점으로 매깁니다.</p></li>
  <li><b>판단 경로별 가중치</b><p>같은 점수라도 판단 경로에 따라 중요하게 보는 기준이 다릅니다. 아래 표의 비율로 곱해 더한 값이 그 시민의 총점입니다.</p></li>
  <li><b>확률로 한 표</b><p>총점이 높을수록 고를 확률이 커지지만 1등만 고르지는 않습니다(사람마다 판단이 조금씩 다르다는 가정). 총점이 ${CHOICE_SPREAD}점 높으면 선택 가능성이 약 2.7배가 됩니다.</p></li></ol>`;
}
function scoreTable(block,kind){
  const order=block.rows.map((r,i)=>({...r,i})).sort((a,b)=>b.chance-a.chance);
  const shown=kind==='pledge'?order.slice(0,6):order;
  return `<div class="table-scroll"><table class="citizen-table"><thead><tr><th>${kind==='pledge'?'공약':'후보'}</th>${criteria.map(([,n])=>`<th>${n}</th>`).join('')}<th>총점</th><th>선택 확률</th></tr></thead><tbody>
  ${shown.map(r=>`<tr class="${r.i===block.choice?'chosen':''}"><th>${e(r.name)}${r.i===block.choice?' <span class="pick">선택</span>':''}</th>${r.parts.map(x=>`<td>${x.toFixed(2)}</td>`).join('')}<td><b>${r.score.toFixed(2)}</b></td><td>${pct(r.chance*100)}%</td></tr>`).join('')}</tbody></table></div>
  ${kind==='pledge'&&order.length>6?`<p class="help">선택 확률이 높은 공약 6개만 표시했습니다(전체 ${order.length}개).</p>`:''}`;
}
export function citizenPanel(s,ui){
  const c=ui.citizen;
  const head=`<section class="panel roomy citizen-panel">${panelTitle('users','AI 시민 한 명 따라가 보기')}
  <p>이 선거의 가상 유권자 가운데 한 명을 무작위로 뽑아, 그 시민이 어떤 특성으로 어떤 기준을 따져 후보와 공약을 고르는지 단계별로 보여 줍니다.</p>
  <div class="actions">${btn(c?'다른 시민 뽑기':'AI 시민 뽑기','citizenDraw','dice','btn primary small')}</div>`;
  if(!c)return head+`</section>`;
  const t=decisionTypes[c.decision];
  const profile=[['사는 곳',areaName(c.region,true)],['관심 분야',groups[c.interest].name],['정책 기조',policyNames[c.policy]],['정치 성향',ideologyNames[c.ideology]],['판단 경로',t.name]];
  let body=`<div class="citizen-profile">${profile.map(([k,v])=>`<div><small>${k}</small><b>${e(v)}</b></div>`).join('')}</div>
  <p class="help">${t.name}: ${t.desc} (${t.theory})</p>`;
  if(!c.votes)return head+body+`<div class="learning-callout"><small>② 투표 참여</small><strong>이 시민은 기권했습니다</strong><span>${areaName(c.region)} 투표율 ${pct(c.turnout)}%를 반영해 확률적으로 정했습니다. 다시 뽑아 보세요.</span></div></section>`;
  body+=`<h3 class="subhead">③·④ 기준별 점수와 가중치</h3><p class="muted">이 시민(${t.short})의 가중치: ${criteria.map(([,n],i)=>`${n} ${pctw(c.weights[i])}`).join(' · ')}</p>`;
  if(c.candidates)body+=`<h3 class="subhead">후보 선택</h3>${scoreTable(c.candidates,'candidate')}`;
  if(c.pledges)body+=`<h3 class="subhead">공약 투표</h3>${scoreTable(c.pledges,'pledge')}`;
  const pick=c.candidates?c.candidates.rows[c.candidates.choice].name:'';
  if(pick)body+=`<div class="learning-callout"><small>⑤ 결과</small><strong>${e(pick)} 후보에게 투표</strong><span>선택 확률에 따라 뽑았기 때문에 총점이 가장 높지 않은 후보를 고를 수도 있습니다.</span></div>`;
  return head+body+`</section>`;
}
export function decisionResults(s){
  const rows=votesByDecision(s.count);
  if(!rows||!s.count?.finished||!s.candidates.length)return '';
  return `<div class="table-scroll"><table class="decision-results"><thead><tr><th>판단 경로</th>${s.candidates.map(c=>`<th>${e(c.name)}</th>`).join('')}<th>합계</th></tr></thead><tbody>
  ${rows.map((r,i)=>{const sum=tally(r,n=>n);return `<tr><th>${decisionTypes[i].name}</th>${r.map(n=>`<td>${fmt(n)}<small> (${pct(sum?n/sum*100:0)}%)</small></td>`).join('')}<td>${fmt(sum)}</td></tr>`}).join('')}</tbody></table></div>`;
}
export function citizensTab(s,ui){
  const res=decisionResults(s);
  return `<div class="analysis-grid"><section class="panel roomy">${panelTitle('study','AI 시민은 어떻게 고를까?')}${pathExplanation()}</section>
  <section class="panel roomy">${panelTitle('sliders','판단 경로별로 중요하게 보는 기준')}${decisionTable()}
  <details class="explain"><summary>다섯 기준의 점수 계산</summary>${criteriaHelp.map(([n,d])=>`<p><b>${n}</b> · ${d}</p>`).join('')}</details>
  <p class="help">판단 경로는 정치학의 투표 행태 설명(합리적 선택 모형, 정당 일체감 등)을 수업용으로 단순화한 것입니다. 비율과 가중치는 실제 여론조사 결과가 아닌 수업용 설정값입니다.</p></section></div>
  ${citizenPanel(s,ui)}
  ${res?`<section class="panel roomy">${panelTitle('chart','판단 경로별 AI 시민 득표')}<p class="muted">개표가 끝난 가상 유권자 표를 판단 경로별로 나누어 보았습니다. 어떤 유형이 어느 후보를 많이 지지했는지 비교해 보세요.</p>${res}</section>`:''}`;
}
