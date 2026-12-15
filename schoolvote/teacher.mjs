import {areaName,scopeKey,rosterLimit,hasChoices,canChangePlatform,partiesOf,partyName,policyNames,ideologyNames,kinds,officeName,voteKinds} from './elections.mjs';
import {groups,decisionTypes,applyElectorate,electorateSettings,regionPopulation,displayForecast,forecast,turnoutModes,turnoutFor,districts,countView,countSize,allPledges,wastedVotes,electorsOf,manifestoScore,requirements} from './model.mjs';
import {ELECTORS_2026,TURNOUT_2026,POPULATION_2026,POPULATION_TOTAL,POPULATION_MONTH,ELECTORS_TOTAL,sources} from './data.mjs';
import {areas} from './elections.mjs';
import {decisionTable,pathExplanation,decisionResults} from './citizens.mjs';
import {icon} from './icons.mjs';
import {e,fmt,pct,btn,avatar,phase,panelTitle,colorOf,partyColor} from './views.mjs';

const mixes=[
  {key:'issues',title:'정책 관심사',labels:groups.map(g=>g.name)},
  {key:'policy',title:'선호하는 정책 기조',labels:policyNames},
  {key:'ideology',title:'모의 정치 성향',labels:ideologyNames},
  {key:'decision',title:'판단 경로 (투표 결정 방식)',labels:decisionTypes.map(t=>t.name)}
];
const segmentColors=['#9b80de','#a6bd90','#8ab9d3','#d9a3c9','#e3c76c'];
export const preferenceExplanation='AI 시민은 관심 분야(5개), 정책 기조(3단계), 정치 성향(5단계), 판단 경로(4유형)를 가집니다. 후보와 공약을 관심 분야 일치·실현 가능성·정책 기조 일치·정치 성향 근접·호감·여론의 다섯 기준으로 채점하고, 판단 경로마다 다른 가중치로 합산합니다.';
export const distanceExplanation='총점이 높을수록 고를 확률이 커지도록 바꾼 뒤(소프트맥스), 그 확률에 따라 후보 한 명과 공약 한 개에 표를 던집니다. 그래서 같은 특성의 시민이라도 서로 다른 선택을 할 수 있습니다.';
export const conceptNames={system:'선거 제도와 정당',schedule:'선거 일정과 원칙',opinion:'여론과 참여',citizens:'AI 시민의 선택',poll:'여론조사 체험',institutions:'국가 기관'};
export const activityNames={candidate:'후보 출마',propose:'공약 제안',editPledge:'공약 수정',comment:'응원 댓글',vote:'투표 참여',join:'수업 입장'};

function classControls(s){
  if(!s.room)return '';
  const r=s.room;
  const next=s.count?btn('개표 방송 보기','goto-live','radio','btn small')
    :s.phase==='proposals'?btn('투표 열기','openVote','vote','btn primary small',hasChoices(s)?'':'disabled')
    :btn('개표 시작','start','radio','btn primary small',r.voted||(s.settings.countMode==='combined'&&s.settings.voters&&(s.candidates.length||s.settings.kind==='assembly'&&partiesOf(s).length))?'':'disabled');
  return `<section class="teacher-progress" aria-label="수업 진행 현황">
    <span class="progress-label">${icon('school',19)} 수업 진행</span>
    <span><small>공통 코드</small><b>${e(r.code)}</b></span>
    <span><small>입장</small><b>${r.joined} / ${r.capacity}명</b></span>
    <span><small>투표 참여</small><b>${r.voted}명</b></span>
    <div class="actions">${btn('참여 코드 보기','class','list','btn small')}${next}</div></section>`;
}

function roster(s){
  const ids=partiesOf(s);
  const candidates=s.candidates.map(c=>`<li class="roster-row">
    ${avatar(c,'roster-avatar')}
    <div class="roster-copy"><small>기호 ${c.no}번 · ${e(partyName(s,c.party))}</small><strong>${e(c.name)}</strong>
      <span>${policyNames[c.policy??1]} · ${ideologyNames[c.ideology??2]}</span></div>
    ${btn('수정','editCandidate','edit','btn small',`data-id="${e(c.id)}" aria-label="기호 ${c.no}번 ${e(c.name)} 후보 수정"`)}</li>`).join('');
  const parties=ids.map((id,i)=>{
    const members=s.candidates.filter(c=>c.party===id),label=partyName(s,id),color=partyColor(s,id,i);
    return `<li class="party-row"><span class="party-symbol" style="background:${color.tint};color:${color.deep}">${icon('flag',19)}</span>
      <div class="roster-copy"><strong>${e(label)}</strong><small>소속 후보 ${members.length}명${members.length?' · '+members.map(c=>e(c.name)).join(', '):''}</small></div>
      ${btn('수정','renameParty','edit','btn small',`data-id="${e(id)}" aria-label="${e(label)} 정당명 수정"`)}</li>`;
  }).join('');
  const setup=canChangePlatform(s);
  return `<div class="roster-overview"><span><b>후보 ${s.candidates.length}명</b><i>·</i>정당 ${ids.length}개</span>${setup?btn('수량으로 일괄 추가','bulkRoster','plus','btn small'):''}</div><div class="teacher-columns"><section class="panel roomy teacher-panel">
    ${panelTitle('users','후보 관리',setup?btn('후보 등록','candidate','plus','btn small',s.candidates.length>=rosterLimit?'disabled':''):'')}
    ${candidates?`<ul class="roster-list">${candidates}</ul>`:'<p class="roster-empty">후보를 등록하면 이름, 소속 정당, 모의 성향을 여기서 수정할 수 있습니다.</p>'}
    </section><section class="panel roomy teacher-panel">${panelTitle('flag','정당 관리',setup?btn('정당 등록','addParty','plus','btn small',ids.length>=rosterLimit?'disabled':''):'')}
    ${parties?`<ul class="roster-list">${parties}</ul><p class="teacher-footnote">정당명을 수정하면 소속 후보와 투표용지, 개표 결과에 함께 반영됩니다.</p>`:'<p class="roster-empty">정당을 먼저 등록한 뒤 후보의 소속을 지정할 수 있습니다.</p>'}
    </section></div>`;
}

export function draftChanges(draft){
  const changes={};
  for(const [key,value] of Object.entries(draft.values)){
    if(JSON.stringify(value)!==JSON.stringify(draft.initial[key]))changes[key]=value;
  }
  return changes;
}
function voterDraft(s,ui){
  const region=s.focus;
  const key=[s.room?.code||'practice',scopeKey(s.settings.kind,s.settings.region,s.settings.office),region].join('/');
  const current={...electorateSettings(s,region)};
  if(s.settings.kind==='president'&&region!=='all')current.population=regionPopulation(s,region);
  const d=ui.voterDraft;
  if(!d||d.key!==key||s.count||(!Object.keys(draftChanges(d)).length&&JSON.stringify(d.initial)!==JSON.stringify(current))){
    ui.voterDraft={key,region,initial:structuredClone(current),values:structuredClone(current)};
  }
  return ui.voterDraft;
}
export function previewRows(s,draft){
  const original=displayForecast(s,draft.region);
  const changes=draftChanges(draft);
  let next=original;
  if(!s.count&&Object.keys(changes).length){
    const copy=structuredClone(s);
    applyElectorate(copy,draft.region,changes);
    next=forecast(copy,draft.region);
  }
  if(!s.candidates.length)return '<p class="muted">후보를 등록하면 예상 득표율을 비교할 수 있습니다.</p>';
  return s.candidates.map((c,i)=>{
    const diff=Number((next[i]-original[i]).toFixed(1));
    return `<div class="teacher-forecast-row"><div><span class="roster-dot" style="background:${colorOf(c).ink}"></span><b>${e(c.name)}</b><strong>${pct(next[i])}%</strong></div>
      <div class="track"><i style="width:${next[i]}%;background:${colorOf(c).ink}"></i></div>
      ${diff?`<small>저장된 값보다 ${Math.abs(diff).toFixed(1)}%p ${diff>0?'상승':'하락'}</small>`:''}</div>`;
  }).join('');
}
function mixFields(group,values){
  return `<fieldset class="teacher-mix"><legend>${group.title}</legend>
    <div class="mix-strip" aria-hidden="true">${values.map((n,i)=>`<i data-mix-bar="${group.key}-${i}" style="width:${n}%;background:${segmentColors[i]}"></i>`).join('')}</div>
    <div class="mix-inputs">${group.labels.map((name,i)=>`<label>${name}<span><input type="number" min="0" max="100" step="1" required
      data-mix="${group.key}" data-index="${i}" value="${values[i]}" aria-label="${group.title} ${name} 비율"><small>%</small></span></label>`).join('')}</div></fieldset>`;
}
function populationPanel(s,ui){
  const president=s.settings.kind==='president',d=districts(s),basis=s.electorate?.basis||'real',region=s.settings.region;
  const fmtN=n=>fmt(n)+'명';
  const presets=`<div class="actions">${btn(`우리나라 인구로 (${president?fmtN(POPULATION_TOTAL):fmtN(POPULATION_2026[region]||0)})`,'popPreset','users','btn small','data-id="population"')}${btn(`실제 선거인 수로 (${president?fmtN(ELECTORS_TOTAL):fmtN(ELECTORS_2026[region]||0)})`,'popPreset','vote','btn small','data-id="electors"')}</div>`;
  const custom=president?`<details class="explain" ${ui.sizesOpen?'open':''}><summary>시·도별 인원 직접 정하기</summary>
    <form id="f-sizes"><div class="table-scroll"><table class="sizes-table"><thead><tr><th>시·도</th><th>가상 유권자</th><th>참고: 주민등록인구</th></tr></thead><tbody>
    ${areas.map(([id,short],i)=>`<tr><th>${short}</th><td><input type="number" min="0" max="${POPULATION_TOTAL}" step="1" required data-size="${i}" value="${d.find(x=>x.id===id)?.n||0}" aria-label="${short} 가상 유권자"></td><td>${fmt(POPULATION_2026[id])}</td></tr>`).join('')}
    </tbody><tfoot><tr><th>합계</th><td id="sizes-sum">${fmt(s.settings.voters)}</td><td>${fmt(POPULATION_TOTAL)}</td></tr></tfoot></table></div>
    <p class="help">시·도마다 원하는 인원을 자유롭게 넣을 수 있습니다. 전국 합계는 우리나라 주민등록인구를 넘을 수 없습니다.</p>
    <div class="teacher-form-foot"><small>${btn('실제 주민등록인구로 채우기','sizesFill','reset','text-btn')}</small><button type="submit" class="btn primary">${icon('check',16)} 시·도 인원 저장</button></div></form></details>`:'';
  return `<section class="panel roomy teacher-panel">${panelTitle('users','가상 유권자 수')}
    <div class="population-line"><span>현재 가상 유권자</span><b>${fmtN(s.settings.voters)}</b></div>
    <p class="teacher-intro">최대 ${fmtN(POPULATION_TOTAL)}(우리나라 주민등록인구, ${POPULATION_MONTH})까지 정할 수 있습니다. ${president?'':'이 선거의 지역 인구도 자유롭게 정할 수 있어요. 숫자는 상단 ‘선거 설정’에서 직접 바꿀 수 있습니다.'}</p>
    <fieldset ${s.count?'disabled':''}>${presets}</fieldset>${s.count?'':custom}</section>`;
}
function turnoutPanel(s){
  const t=s.turnout||{mode:'all'},president=s.settings.kind==='president',basis=s.electorate?.basis||'real';
  const d=districts(s),electors=d.reduce((n,x)=>n+x.n,0),expected=d.reduce((n,x)=>n+x.n*x.turnout/100,0);
  return `<section class="panel roomy teacher-panel">${panelTitle('chart','실제 통계 반영')}
    <form id="f-turnout"><fieldset ${s.count?'disabled':''}>
    ${president?`<label>시·도별 가상 유권자 배정<select name="basis"><option value="real" ${basis==='real'?'selected':''}>실제 선거인 수 비율 (2026.5.22 확정)</option><option value="population" ${basis==='population'?'selected':''}>주민등록인구 비율 (${POPULATION_MONTH})</option><option value="equal" ${basis==='equal'?'selected':''}>16개 시·도 균등 배정</option>${basis==='custom'?'<option value="custom" selected>직접 정한 시·도 인원</option>':''}</select></label>`:''}
    <label>투표율 반영<select name="mode" id="turnout-mode">${turnoutModes.map(([v,n])=>`<option value="${v}" ${(t.mode||'all')===v?'selected':''}>${n}</option>`).join('')}</select></label>
    <label id="turnout-rate" ${t.mode==='custom'?'':'hidden'}>전국 투표율 (%)<input name="rate" type="number" min="1" max="100" value="${t.rate||70}"></label>
    </fieldset>
    <div class="population-line"><span>예상 투표자 / 가상 유권자</span><b>${fmt(Math.round(expected))} / ${fmt(electors)}명 (${pct(electors?expected/electors*100:0)}%)</b></div>
    ${s.count?'<p class="help">개표가 시작되어 설정이 확정되었습니다.</p>':`<div class="teacher-form-foot"><small>투표하지 않은 가상 유권자는 기권으로 집계됩니다.</small><button type="submit" class="btn primary">${icon('check',16)} 적용</button></div>`}</form>
    <details class="explain"><summary>사용한 실제 통계와 출처</summary>
    <p>주민등록인구: ${POPULATION_MONTH} 기준 전국 ${fmt(POPULATION_TOTAL)}명. 선거인 수: 제9회 전국동시지방선거(2026.6.3) 선거인명부 확정 기준 전국 ${fmt(ELECTORS_TOTAL)}명. 투표율: 같은 선거 시·도지사 선거 시·도별 최종 투표율(전국 61.0%). 대통령 선거 투표율: 제21대 대선(2025.6.3) 79.4%.</p>
    <div class="table-scroll"><table><thead><tr><th>시·도</th><th>주민등록인구</th><th>선거인 수</th><th>투표율</th></tr></thead><tbody>${Object.keys(ELECTORS_2026).map(id=>`<tr><th>${areaName(id)}</th><td>${fmt(POPULATION_2026[id])}</td><td>${fmt(ELECTORS_2026[id])}</td><td>${TURNOUT_2026[id].toFixed(2)}%</td></tr>`).join('')}</tbody></table></div>
    <p><a href="${sources.population.url}" target="_blank" rel="noopener">${sources.population.label}</a> · <a href="${sources.electors.url}" target="_blank" rel="noopener">${sources.electors.label}</a> · <a href="${sources.turnout.url}" target="_blank" rel="noopener">${sources.turnout.label}</a></p></details></section>`;
}
function modelPanel(s,ui){
  const d=voterDraft(s,ui),regional=Object.hasOwn(d.values,'population');
  const region=areaName(d.region);
  return `<div class="teacher-columns model-columns"><div class="model-aside"><section class="panel roomy teacher-panel">
    ${panelTitle('sliders',region+' 유권자 구성')}
    <p class="teacher-intro">${s.settings.kind==='president'?(regional?'이 지역의 인원을 바꾸면 전국 합계가 함께 바뀝니다(다른 시·도는 그대로).':'전국에서 바꾼 분포는 모든 시·도에 적용됩니다. 개별 지역은 상단의 지역 선택에서 조정하세요.'):'선택한 선거구의 가상 유권자에게 적용됩니다.'}</p>
    <form id="f-electorate"><fieldset ${s.count?'disabled':''}>
    ${regional?`<label class="region-pop-control"><span>${region} 인원 <small>주민등록인구 ${fmt(POPULATION_2026[d.region]||0)}명</small></span><span><input id="voter-population" type="number" min="0" max="${POPULATION_TOTAL}" required value="${d.values.population}"> 명</span></label>`:`<div class="population-line"><span>가상 유권자</span><b>${fmt(s.settings.voters)}명</b></div>`}
    ${mixes.map(g=>mixFields(g,d.values[g.key])).join('')}
    </fieldset><div class="form-error" id="electorate-error" role="alert" hidden></div>
    ${s.count?'<p class="help">개표 전 확정한 구성을 표시합니다.</p>':`<div class="teacher-form-foot"><small>각 항목은 합계 100%로 자동 조정됩니다.</small><button type="submit" class="btn primary">${icon('check',16)} 구성 저장</button></div>`}</form></section>${populationPanel(s,ui)}${turnoutPanel(s)}</div>
    <aside class="model-aside"><section class="panel roomy teacher-panel">${panelTitle('pie','예상 득표율 미리보기')}<div id="model-preview">${previewRows(s,d)}</div></section>
    <section class="panel roomy teacher-panel">${panelTitle('study','AI 시민의 선택 경로')}
      ${pathExplanation()}
      <h3 class="subhead">판단 경로별 기준 가중치</h3>${decisionTable()}
      ${s.settings.kind==='assembly'?'<p class="help">모의 정당표는 소속 후보들의 선택 확률을 합쳐 계산합니다. 지역구 후보가 없는 정당에는 후보를 낸 정당들의 평균을 적용합니다.</p>':''}
      <div class="actions">${btn('AI 시민 한 명 따라가 보기','citizenOpen','users','btn small')}</div>
      <p class="teacher-footnote">관심 분야·정책 기조·정치 성향·판단 경로 분포와 가중치는 수업용 설정값이며 실제 여론조사 결과가 아닙니다.</p></section>
    ${decisionResults(s)?`<section class="panel roomy teacher-panel">${panelTitle('chart','판단 경로별 AI 시민 득표')}${decisionResults(s)}</section>`:''}</aside></div>`;
}

// ---- 학생 기록 (수업 모드) ----
export function studentRows(s,records){
  if(!records)return [];
  const pledgeTitle=id=>allPledges(s).find(({p})=>p.id===id)?.p.title||'';
  return records.members.map(m=>{
    const acts=Object.values(records.activity?.[m.key]||{}).sort((a,b)=>a.t-b.t);
    const notes=records.notes?.[m.key]||{};
    const own=s.candidates.find(c=>c.ownerKey===m.key);
    return {...m,acts,notes,own,voted:!!records.voted?.[m.key],pledgeTitle};
  });
}
function activitySummary(r){
  const count=type=>r.acts.filter(a=>a.type===type).length;
  return [r.own?`출마(기호 ${r.own.no}번)`:'',count('propose')?`공약 제안 ${count('propose')}건`:'',count('comment')?`댓글 ${count('comment')}건`:'',r.voted?'투표 참여':'미투표',Object.values(r.notes).filter(Boolean).length?`분석 기록 ${Object.values(r.notes).filter(Boolean).length}건`:''].filter(Boolean).join(' · ');
}
function recordsPanel(s,ui){
  if(!s.room)return `<section class="panel roomy">${panelTitle('file','학생 활동 기록')}<p class="muted">학생 활동 기록은 <b>수업 모드</b>에서 모입니다. 상단의 “수업 개설”로 우리 반 수업을 열면 학생별 공약 제안, 출마, 댓글, 투표 참여 여부, 분석 기록을 이곳에서 한눈에 보고 내려받을 수 있어요.</p>${btn('수업 개설','createClass','plus','btn primary small')}</section>`;
  const rows=studentRows(s,ui.records);
  if(!ui.records)return `<section class="panel roomy"><p class="muted">학생 기록을 불러오는 중…</p>${btn('다시 불러오기','loadRecords','reset','btn small')}</section>`;
  const sel=rows.find(r=>r.key===ui.recordKey);
  return `<div class="records-head"><p class="muted">학생 ${rows.length}명이 입장했습니다. 투표한 내용(누구를 찍었는지)은 비밀 선거 원칙에 따라 기록하지 않고, 참여 여부만 표시합니다.</p><div class="actions">${btn('새로고침','loadRecords','reset','btn small')}${btn('세특용 기록 내려받기 (CSV)','downloadRecords','download','btn primary small')}</div></div>
  <div class="teacher-columns records-columns"><section class="panel roomy teacher-panel">${panelTitle('users','학생별 활동')}
  ${rows.length?`<div class="table-scroll"><table class="records-table"><thead><tr><th>번호</th><th>이름</th><th>활동 요약</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr class="${r.key===ui.recordKey?'selected':''}"><th>${r.no}</th><td>${e(r.name||'(이름 미입력)')}</td><td>${e(activitySummary(r))}</td><td>${btn('보기','recordOpen','','text-btn',`data-id="${e(r.key)}"`)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">아직 입장한 학생이 없습니다.</p>'}</section>
  <section class="panel roomy teacher-panel">${sel?studentDetail(s,sel):`${panelTitle('file','학생 기록 자세히')}<p class="muted">왼쪽에서 학생을 선택하면 활동 내역과 분석 기록 전문을 볼 수 있습니다.</p>`}</section></div>`;
}
function studentDetail(s,r){
  return `${panelTitle('file',e(r.name||'학생 '+r.no)+' 기록')}<p class="muted">학생 ${r.no}번 · ${areaName(r.region,true)} 모의 유권자 · ${r.voted?'투표 참여':'미투표'}</p>
  <h3 class="subhead">활동 내역</h3>${r.acts.length?`<ol class="activity-log">${r.acts.map(a=>`<li><small>${new Date(a.t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</small><b>${activityNames[a.type]||a.type}</b> ${e(a.text||'')}</li>`).join('')}</ol>`:'<p class="muted">기록된 활동이 없습니다.</p>'}
  <h3 class="subhead">나의 분석 기록</h3>${Object.entries(conceptNames).map(([k,n])=>r.notes[k]?`<div class="note-block"><small>${n}</small><p>${e(r.notes[k])}</p></div>`:'').join('')||'<p class="muted">작성한 분석 기록이 없습니다.</p>'}`;
}
export function recordsCsv(s,records){
  const rows=studentRows(s,records);
  const head=['번호','이름','모의 투표 지역','출마 여부','제안한 공약','작성한 댓글','투표 참여','선거 제도 분석','선거 일정 분석','여론과 참여 분석','AI 시민 분석','여론조사 체험 분석','국가 기관 분석','활동 내역(시간순)'];
  const body=rows.map(r=>[r.no,r.name||'',areaName(r.region,true),r.own?`기호 ${r.own.no}번 ${r.own.name}`:'',
    r.acts.filter(a=>a.type==='propose'||a.type==='candidate').map(a=>a.text).join(' / '),
    r.acts.filter(a=>a.type==='comment').map(a=>a.text).join(' / '),r.voted?'참여':'미참여',
    r.notes.system||'',r.notes.schedule||'',r.notes.opinion||'',r.notes.citizens||'',r.notes.poll||'',r.notes.institutions||'',
    r.acts.map(a=>`[${activityNames[a.type]||a.type}] ${a.text||''}`).join(' / ')]);
  const cell=v=>{const t=String(v??'');return /[",\r\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t};
  return '﻿'+[head,...body].map(r=>r.map(cell).join(',')).join('\r\n');
}

// ---- 결과 보고서 ----
export function reportPanel(s){
  const v=countView(s),c=s.count,kind=s.settings.kind;
  const winner=c?.winner?s.candidates.find(x=>x.id===c.winner):null;
  const total=v?.candidateN||0,w=wastedVotes(s,v,c?.winner);
  const electors=c?(s.room?(s.settings.countMode==='combined'?s.room.capacity+electorsOf(c):s.room.capacity):electorsOf(c)+(c.ballots.length)):0;
  const ranked=[...s.candidates].map(x=>({c:x,n:v?.totals[x.id]||0})).sort((a,b)=>b.n-a.n);
  const forecastShare=c?.forecasts?.all||forecast(s);
  return `<div class="report-actions no-print"><p class="muted">선거 결과를 한 장으로 정리했습니다. 인쇄하거나 PDF로 저장해 수업 자료로 쓰세요.</p>${btn('인쇄 / PDF 저장','print','printer','btn primary small')}</div>
  <article class="report panel roomy" id="report">
  <header class="report-head"><small>SchoolVote 모의 선거 결과 보고서 · ${new Date().toLocaleDateString('ko-KR')}</small><h2>${e(s.settings.title)}</h2>
  <p>${kinds[kind]} · ${officeName(kind,s.settings.office)} · ${kind==='president'?'전국':areaName(s.settings.region,true)} · ${s.room?`우리 반 수업(학생 ${s.room.capacity}명, 투표 ${s.room.voted}명)`:'개인 연습'}</p></header>
  ${!c?'<p class="notice">아직 개표하지 않았습니다. 개표를 마치면 결과가 채워집니다.</p>':`
  <section><h3>1. 당선 결과</h3><p class="report-big">${winner?`기호 ${winner.no}번 ${e(winner.name)} (${e(partyName(s,winner.party))}) 당선`:c.finished?'당선인 미확정':'개표 진행 중'}</p>
  <div class="report-stats"><div><small>개표한 표</small><b>${fmt(countSize(c))}</b></div><div><small>후보 유효표</small><b>${fmt(total)}</b></div>${electorsOf(c)?`<div><small>가상 유권자 선거인</small><b>${fmt(electorsOf(c))}</b></div>`:''}${w?`<div><small>사표(낙선자 득표)</small><b>${pct(w.rate)}%</b></div>`:''}</div></section>
  <section><h3>2. 후보별 득표</h3><table><thead><tr><th>후보</th><th>정당</th><th>득표</th><th>득표율</th><th>개표 전 예측</th><th>차이</th></tr></thead><tbody>${ranked.map(({c:x,n})=>{const i=s.candidates.indexOf(x),sh=total?n/total*100:0;return `<tr><th>기호 ${x.no} ${e(x.name)}</th><td>${e(partyName(s,x.party))}</td><td>${fmt(n)}</td><td>${pct(sh)}%</td><td>${pct(forecastShare[i])}%</td><td>${(sh-forecastShare[i]>=0?'+':'')+pct(sh-forecastShare[i])}%p</td></tr>`}).join('')}</tbody></table>
  ${w?`<p class="help">당선인 득표율 ${pct(w.winnerShare)}% · ${w.majority?'과반 득표':'과반 미달(상대 다수 대표제에서는 최다 득표로 당선)'} · 사표 ${fmt(w.wasted)}표</p>`:''}</section>
  ${kind==='assembly'&&v.partyN?`<section><h3>3. 정당 투표</h3><table><thead><tr><th>정당</th><th>득표</th><th>득표율</th></tr></thead><tbody>${partiesOf(s).map(p=>`<tr><th>${e(partyName(s,p))}</th><td>${fmt(v.partyTotals[p])}</td><td>${pct(v.partyTotals[p]/v.partyN*100)}%</td></tr>`).join('')}</tbody></table></section>`:''}
  ${v.policyN?`<section><h3>${kind==='assembly'&&v.partyN?4:3}. 공약 투표 상위 5개</h3><table><thead><tr><th>공약</th><th>제안</th><th>득표</th></tr></thead><tbody>${allPledges(s).map(({p,c})=>({p,c,n:v.pledgeTotals[p.id]||0})).sort((a,b)=>b.n-a.n).slice(0,5).map(x=>`<tr><th>${e(x.p.title)}</th><td>${x.c?e(x.c.name):'학생 공동 제안'}</td><td>${fmt(x.n)}</td></tr>`).join('')}</tbody></table></section>`:''}`}
  ${decisionResults(s)?`<section><h3>AI 시민 판단 경로별 득표</h3>${decisionResults(s)}</section>`:''}
  <section><h3>공약서 항목 점검</h3><table><thead><tr><th>후보</th><th>공약 수</th><th>목표 제시</th><th>재원 제시</th><th>총 예산</th></tr></thead><tbody>${s.candidates.map(x=>`<tr><th>${e(x.name)}</th><td>${x.pledges.length}</td><td>${x.pledges.filter(p=>p.goal).length}</td><td>${x.pledges.filter(p=>p.funding).length}</td><td>${fmt(requirements(x.pledges).cost)}억 원</td></tr>`).join('')}</tbody></table></section>
  <footer class="report-foot">가상 유권자 표는 수업용 확률 모형으로 만든 값이며 실제 여론이 아닙니다. 선거 제도 설명은 대한민국헌법과 공직선거법을 따랐습니다.</footer></article>`;
}

export function teacherPage(s,ui){
  const tab=ui.teacherTab||'roster';
  const tabs=[['roster','후보·정당 관리','users'],['model','모의 유권자·투표율','sliders'],['records','학생 기록','file'],['report','결과 보고서','printer']];
  return `<section class="teacher-hero"><div><span class="teacher-context">${icon('school',15)} ${s.room?'우리 반 수업':'개인 연습'} <i>·</i> ${e(s.settings.title)}</span>
    <h1>교사용 관리 대시보드</h1><p>${s.room?'수업의 후보 명단, 유권자 구성, 학생 기록과 결과 보고서를 관리하세요.':'현재 연습 선거의 설정을 이 기기에 저장합니다. 함께 진행할 수업은 새로 개설하세요.'}</p>
    <div class="actions">${s.room?`<span class="status-pill"><i></i>${phase(s)}</span>`:btn('수업 개설','createClass','plus','btn primary small')}${btn('선거 설정','settings','settings','btn small')}</div>
    </div><div class="teacher-hero-art" aria-hidden="true"><img src="./assets/ballot.svg" alt=""></div></section>${classControls(s)}
    <div class="teacher-tabs" aria-label="교사 관리 메뉴">${tabs.map(([id,n,i])=>btn(n,'teacherTab',i,'teacher-tab'+(tab===id?' selected':''),`data-id="${id}" aria-pressed="${tab===id}"`)).join('')}</div>
    ${tab==='model'?modelPanel(s,ui):tab==='records'?recordsPanel(s,ui):tab==='report'?reportPanel(s):roster(s)}`;
}
