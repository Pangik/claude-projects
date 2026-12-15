import {icon} from './icons.mjs';
import {sources} from './data.mjs';
// 실제 선거 일정(공직선거법). 대통령선거와 국회의원·지방선거의 차이를 함께 보여 줍니다.
export function legalSteps(kind){
  const president=kind==='president';
  return [
    {id:'register',title:'후보자 등록',law:'제49조',text:president?'선거일 전 24일부터 2일간 관할 선거관리위원회에 등록합니다.':'선거일 전 20일부터 2일간 관할 선거관리위원회에 등록합니다.'},
    {id:'campaign',title:'선거운동 기간',law:'제33조·제59조',text:(president?'선거기간은 23일입니다.':'선거기간은 14일입니다.')+' 선거운동은 원칙적으로 선거기간 개시일부터 선거일 전일까지 할 수 있습니다.'},
    {id:'poll',title:'여론조사 공표 금지',law:'제108조',text:'선거일 전 6일부터 투표 마감 시각까지는 선거 여론조사 결과를 공표하거나 보도할 수 없습니다.'},
    {id:'early',title:'사전투표',law:'제148조',text:'선거일 전 5일부터 2일간, 오전 6시부터 오후 6시까지 전국 어느 사전투표소에서나 투표할 수 있습니다.'},
    {id:'vote',title:'선거일 투표',law:'제155조',text:'투표소는 오전 6시에 열고 오후 6시에 닫습니다. 선거권은 18세 이상 국민에게 있습니다(제15조).'},
    {id:'count',title:'개표와 당선인 결정',law:'제187조·제188조·제189조',text:president?'유효투표의 다수를 얻은 사람이 당선됩니다. 최고 득표자가 2명 이상이면 국회 재적의원 과반수가 출석한 공개회의에서 다수표를 얻은 사람이 당선됩니다(헌법 제67조).':'지역구는 유효투표의 다수를 얻은 사람이 당선되고, 비례대표는 정당 득표에 따라 의석을 나눕니다.'}
  ];
}
// 수업 진행 단계와 실제 선거 단계의 대응
export function classStage(s){
  if(s.count?.finished)return 4;
  if(s.count)return 3;
  if(s.room?s.phase==='voting':(s.vote||s.pledgeVote||s.partyVote))return 2;
  return s.candidates.length?1:0;
}
export function timeline(s){
  const stage=classStage(s);
  const steps=[['후보 등록','출마하고 대표 공약 발표','users'],['선거운동·여론','공약 비교, 응원 댓글, 여론 예측','message'],['투표','후보·공약에 한 표씩','vote'],['개표','실시간 개표 방송','radio'],['당선·공약 이행','예산과 기간 안에서 이행','flag']];
  return `<section class="panel roomy timeline-panel"><div class="panel-head"><h2><span class="title-icon">${icon('calendar',19)}</span>선거 과정</h2><a class="text-btn" href="#learn" data-concept-link="schedule">실제 선거 일정 보기</a></div>
  <ol class="timeline">${steps.map(([t,d,i],k)=>`<li class="${k<stage?'done':k===stage?'now':''}"><span class="tl-dot">${icon(k<stage?'check':i,16)}</span><b>${t}</b><small>${d}</small></li>`).join('')}</ol></section>`;
}
export function legalSchedule(kind){
  return `<ol class="legal-steps">${legalSteps(kind).map(x=>`<li><b>${x.title}</b><span>${x.text}</span><small>공직선거법 ${x.law}</small></li>`).join('')}</ol>
  <p class="help">날짜 계산은 공직선거법을 따릅니다. 세부 예외(재·보궐선거 등)는 <a href="${sources.law.url}" target="_blank" rel="noopener">${sources.law.label}</a>에서 확인하세요.</p>`;
}
