import {areas,kinds,areaName,rosterLimit,ownCandidate,partiesOf,partyName,policyNames,ideologyNames,canChangePlatform,voteKinds,officeName} from './elections.mjs';
import {areaOptions,kindOptions,offices} from './geography.mjs';
import {groups,fields,allPledges,requirements,forecast,fitRatio,countView,fundingTypes,manifestoScore} from './model.mjs';
import {icon} from './icons.mjs';
import {e,fmt,pct,btn,avatar,tag,mutable,admin,policyCard,empty,colorOf} from './views.mjs';
const head=(title,sub='')=>`<div class="modal-head"><div><h2 id="dialog-title">${title}</h2>${sub?`<p>${sub}</p>`:''}</div>${btn('','close','close','icon-btn','aria-label="닫기"')}</div>`;
const submit=(label,ico='check')=>`<button class="btn primary" type="submit">${icon(ico,17)}${label}</button>`;
const foot=(label,ico)=>`<div class="modal-foot">${btn('취소','close','','btn')}${submit(label,ico)}</div>`;
const err='<div class="form-error" id="form-error" role="alert" hidden></div>';
const groupOptions=selected=>fields.map(g=>`<option value="${g.id}" ${g.id===selected?'selected':''}>${g.name}</option>`).join('');
function positionFields(policy=1,ideology=2){
  const options=(names,selected)=>names.map((name,i)=>`<option value="${i}" ${i===selected?'selected':''}>${name}</option>`).join('');
  return `<div class="two-cols"><label>대표 정책 기조<select name="policy">${options(policyNames,policy)}</select></label>
    <label>모의 정치 성향<select name="ideology">${options(ideologyNames,ideology)}</select></label></div>`;
}
// 공직선거법 제66조(선거공약서)가 정한 공약 항목: 목표·우선순위·이행절차·이행기한·재원조달방안
function pledgeFields(s,p={}){return `<p class="manifesto-note">${icon('file',15)} 실제 선거공약서처럼 <b>목표 · 이행 방법 · 이행 기간 · 재원 조달 방안</b>을 함께 적어 보세요. 우선순위는 후보 공약의 등록 순서입니다.</p>
  <label>공약 제목<input name="title" required maxlength="80" value="${e(p.title)}" placeholder="예: 교통약자를 위한 저상버스 확대"></label>
  <label>목표 <small>무엇을 얼마나 바꿀까요?</small><input name="goal" maxlength="160" value="${e(p.goal)}" placeholder="예: 4년 안에 저상버스 비율을 지금보다 높인다"></label>
  <label>이행 방법<textarea name="description" rows="2" maxlength="400" placeholder="무엇을, 어떤 절차로 바꿀지 적어 주세요.">${e(p.description)}</textarea></label>
  <label>공약 분야<select name="group">${groupOptions(p.group)}</select></label>
  <div class="two-cols"><label>예상 비용 (억 원)<input name="cost" type="number" min="0" max="${s.settings.budget}" value="${p.cost??Math.min(10,s.settings.budget)}" required></label><label>이행 기간 (개월)<input name="weeks" type="number" min="1" max="${s.settings.weeks}" value="${p.weeks??1}" required></label></div>
  <div class="two-cols"><label>재원 조달 방안<select name="funding"><option value="">선택 안 함</option>${fundingTypes.map(([v,n])=>`<option value="${v}" ${p.funding===v?'selected':''}>${n}</option>`).join('')}</select></label><label>재원 설명 <small>선택</small><input name="fundingNote" maxlength="120" value="${e(p.fundingNote)}" placeholder="예: 기존 사업 중복분 정리"></label></div>
  <div class="form-budget" id="draft-budget"></div>`}
function manifestoRow(p){
  const m=manifestoScore(p);
  return `<div class="manifesto-check" title="선거공약서 항목 충족">${m.items.map(([n,ok])=>`<span class="${ok?'ok':''}">${ok?icon('check',12):''}${n}</span>`).join('')}</div>`;
}
export function makeDialog(type,s,ui,opts={}){
  const {id}=opts;
  if(type==='addParty'&&admin(s))return head('정당 등록','후보가 없어도 모의 정당을 먼저 만들 수 있습니다.')+`<form id="f-add-party" class="modal-body"><label>정당 이름<input name="name" maxlength="25" required placeholder="새 모의 정당 이름"></label>${err}${foot('정당 등록','plus')}</form>`;
  if(type==='bulkRoster'&&admin(s)){
    const pc=partiesOf(s).length,cc=s.candidates.length;
    return head('정당·후보 일괄 추가','현재 명단에 추가할 수를 각각 입력하세요.')+`<form id="f-bulk-roster" class="modal-body">
      <div class="two-cols"><label>추가 정당 수<input name="parties" type="number" min="0" max="${rosterLimit-pc}" value="0" required></label><label>추가 후보 수<input name="candidates" type="number" min="0" max="${rosterLimit-cc}" value="0" required></label></div>
      <label>추가 후보의 소속<select name="affiliation"><option value="none">무소속으로 시작</option><option value="even">등록된 모든 정당에 고르게 배정</option></select></label>
      <p class="help" id="roster-totals" aria-live="polite">등록 후 정당 ${pc}개 · 후보 ${cc}명</p>
      <p class="help">기본 이름은 등록 후 수정할 수 있습니다. 학생은 준비된 후보 자리를 선택해 이름과 대표 공약을 등록할 수 있습니다.</p>${err}${foot('명단에 추가','plus')}</form>`;
  }
  if(type==='myCampaign'){
    const c=ownCandidate(s);if(!c)return head('등록한 후보가 없습니다.');
    const editable=mutable(s);
    return head('내 후보 관리',`기호 ${c.no}번 · ${e(c.name)} · ${e(partyName(s,c.party))}`)+`<div class="modal-body"><div class="actions">${editable?btn('후보 정보 수정','editCandidate','edit','btn small',`data-id="${e(c.id)}"`)+btn('내 공약 작성','propose','plus','btn primary small',`data-id="${e(c.id)}"`):''}</div><h3 class="subhead">내 후보 공약 ${c.pledges.length}개</h3>${c.pledges.map((p,i)=>`<div class="campaign-pledge"><div>${tag(p.group)}<b>${i+1}순위 · ${e(p.title)}</b><small>${fmt(p.cost)}억 원 · ${p.weeks}개월</small>${manifestoRow(p)}</div>${editable?btn('수정','editPledge','edit','btn small',`data-id="${e(p.id)}" aria-label="${e(p.title)} 공약 수정"`):''}</div>`).join('')}</div>`;
  }
  if(type==='editPledge'&&ownCandidate(s)){
    return head('내 공약 수정',e(ownCandidate(s).name)+' 후보')+`<form id="f-edit-pledge" class="modal-body">${pledgeFields(s,opts.previous)}${err}${foot('공약 저장')}</form>`;
  }
  if(type==='editCandidate'&&(admin(s)||ownCandidate(s)?.id===id)){
    const c=s.candidates.find(c=>c.id===id);
    if(!c)return head('후보를 찾을 수 없습니다.');
    const v=opts.previous,editable=canChangePlatform(s);
    return head('후보 수정',`기호 ${c.no}번 · ${e(s.settings.title)}`)+`<form id="f-edit-candidate" class="modal-body">
      <label>후보 이름<input name="name" required maxlength="25" value="${e(v.name)}"></label>
      <fieldset ${editable?'':'disabled'}><label>소속 정당<input name="party" list="known-parties" maxlength="25" value="${e(v.party)}" placeholder="무소속"></label>
      <datalist id="known-parties">${partiesOf(s).map(p=>`<option value="${e(partyName(s,p))}"></option>`).join('')}</datalist>
      ${positionFields(v.policy,v.ideology)}</fieldset>
      ${editable&&s.room?.host&&!c.studentOwned?`<label class="check-row"><input name="openSlot" type="checkbox" ${v.openSlot?'checked':''}><span>학생이 이 후보로 출마할 수 있게 열기</span></label>`:''}
      <p class="help">${editable?'기존 정당을 선택하거나 새 정당 이름을 입력하세요. 소속을 비우면 무소속이 됩니다.':'투표가 시작되어 후보 이름만 수정할 수 있습니다. 정당명은 정당 관리에서 수정하세요.'}</p>
      ${err}${foot('후보 저장')}</form>`;
  }
  if(type==='renameParty'&&admin(s)){
    const count=s.candidates.filter(c=>c.party===id).length;
    return head('정당 이름 수정',`소속 후보 ${count}명에게 같은 이름이 적용됩니다.`)+`<form id="f-rename-party" class="modal-body">
      <label>정당 이름<input name="name" required maxlength="25" value="${e(opts.previous)}"></label>
      ${err}${foot('정당명 저장')}</form>`;
  }
  if(type==='detail'){
    const c=s.candidates.find(c=>c.id===id);if(!c)return head('후보를 찾을 수 없어요.');
    return head(e(c.name)+' 후보의 공약')+`<div class="modal-body"><div class="candidate-summary" style="--tint:${colorOf(c).tint}">${avatar(c)}<div><small>기호 ${c.no}번 · ${e(c.grade||'모의 후보')} · ${e(partyName(s,c.party))}</small><h3>${e(c.slogan||c.name)}</h3><small>${policyNames[c.policy??1]} · ${ideologyNames[c.ideology??2]}</small><br><small>가상 후보 생년월일 ${e(c.born)}</small></div></div>${c.pledges.map((p,i)=>policyCard(p,c,i+1)).join('')}${mutable(s)?btn('이 후보에게 공약 제안','propose','plus','btn full',`data-id="${e(c.id)}"`):''}</div>`;
  }
  if(type==='comments'){
    const pair=allPledges(s).find(({p})=>p.id===id);if(!pair)return head('공약을 찾을 수 없어요.');
    const {p}=pair;
    return head('응원 댓글',e(p.title))+`<div class="modal-body"><div class="comment-list">${p.comments.map(x=>`<div class="comment"><span class="comment-avatar">${icon('users',15)}</span><div><b>${e(x.author)}</b><p>${e(x.text)}</p></div></div>`).join('')||'<p class="muted">첫 응원 댓글을 남겨 보세요.</p>'}</div><form id="f-comment"><label>나의 응원 댓글<textarea required maxlength="200" rows="3" name="text" placeholder="공약에 대한 의견을 적어 주세요."></textarea></label>${err}<div class="modal-foot">${submit('댓글 등록','message')}</div></form></div>`;
  }
  if(type==='propose')return head('공약 제안하기','정책으로 바꾸고 싶은 일과 필요한 예산을 적어 주세요.')+`<form id="f-propose" class="modal-body"><label>제안할 곳<select name="candidate"><option value="">학생 공동 제안</option>${s.candidates.map(c=>`<option value="${e(c.id)}" ${c.id===id?'selected':''}>기호 ${c.no} · ${e(c.name)} 후보</option>`).join('')}</select></label>${pledgeFields(s)}${err}${foot('공약 등록','plus')}</form>`;
  if(type==='candidate')return head(s.room&&!s.room.host?'후보로 출마하기':'후보 등록','개인이나 모둠으로 출마할 수 있어요. 대표 공약을 함께 등록하세요.')+`<form id="f-candidate" class="modal-body">
    ${s.room&&!s.room.host&&s.candidates.some(c=>c.openSlot)?`<label>출마 방식<select name="slot" ${s.candidates.length>=rosterLimit?'required':''}><option value="" ${s.candidates.length>=rosterLimit?'disabled selected':''}>${s.candidates.length>=rosterLimit?'준비된 후보 자리를 선택하세요':'새 후보로 출마'}</option>${s.candidates.filter(c=>c.openSlot).map(c=>`<option value="${e(c.id)}">기호 ${c.no}번 · ${e(c.name)} (${e(partyName(s,c.party))})</option>`).join('')}</select></label>`:''}
    <div class="two-cols"><label>후보 이름<input name="name" maxlength="25" required placeholder="이름 또는 모둠명"></label><label>모둠명 <small>선택</small><input name="grade" maxlength="25" placeholder="예: 생활정책 모둠"></label></div><label>모의 정당 <small>선택</small><input name="party" list="known-parties" maxlength="25" placeholder="정당을 선택하거나 입력 · 비워 두면 무소속"></label><datalist id="known-parties">${partiesOf(s).map(p=>`<option value="${e(partyName(s,p))}"></option>`).join('')}</datalist><label>선거 슬로건 <small>선택</small><input name="slogan" maxlength="80" placeholder="정책으로 만들고 싶은 변화"></label><fieldset class="avatar-choices"><legend>후보 아바타</legend>${[0,1,2].map((a,i)=>`<label><input type="radio" name="avatar" value="${a}" ${i===0?'checked':''}><span><img src="./assets/student-${a}.svg" alt="학생 아바타 ${a+1}"></span></label>`).join('')}</fieldset>
    ${positionFields()}<h3 class="subhead divider">대표 공약</h3>${pledgeFields(s)}${err}${foot('후보 등록','plus')}</form>`;
  if(type==='compare'){
    const cands=s.candidates;
    return head('후보자 공약 비교표','공약 분야, 필요한 예산과 기간, 선거공약서 항목을 후보별로 비교하세요.')+`<div class="modal-body">${cands.length?`<div class="table-scroll"><table class="compare-table"><thead><tr><th>비교 항목</th>${cands.map(c=>`<th style="--tint:${colorOf(c).tint}"><small>기호 ${c.no}</small>${e(c.name)}</th>`).join('')}</tr></thead><tbody>
    <tr><th>모의 정당</th>${cands.map(c=>`<td>${e(partyName(s,c.party))}</td>`).join('')}</tr>
    ${fields.map(g=>`<tr><th>${g.name}</th>${cands.map(c=>`<td>${c.pledges.filter(p=>p.group===g.id).map(p=>`<div>${e(p.title)}</div>`).join('')||'–'}</td>`).join('')}</tr>`).join('')}
    ${[['전체 예산',c=>fmt(requirements(c.pledges).cost)+'억 원'],['전체 기간',c=>requirements(c.pledges).weeks+'개월'],['예산·기간 충족도',c=>Math.floor(fitRatio(requirements(c.pledges),s.settings.budget,s.settings.weeks)*100)+'%'],
      ['목표 제시',c=>c.pledges.filter(p=>p.goal).length+' / '+c.pledges.length+'개'],['재원 조달 방안 제시',c=>c.pledges.filter(p=>p.funding).length+' / '+c.pledges.length+'개']].map(([n,f])=>`<tr><th>${n}</th>${cands.map(c=>`<td>${f(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="help">선거공약서 항목(목표·우선순위·이행절차·이행기한·재원조달방안)은 공직선거법 제66조를 따랐습니다. 항목을 갖췄는지만 표시하며 공약의 좋고 나쁨을 판단하지 않습니다.</p>`:empty('compare','등록된 후보가 없어요','먼저 후보와 대표 공약을 등록하세요.')}</div>`;
  }
  if(type==='interests'){
    const editable=admin(s)&&!s.count,w=ui.weights,fs=ui.previewWeights(s,w);
    return head(areaName(s.focus)+' 가상 유권자 관심사','집단 비율의 합은 100%입니다. 전국에서 적용하면 모든 지역에 같은 비율을 설정합니다.')+`<form id="f-interests" class="modal-body">${editable?`<div class="chips presets">${[['balanced','고른 관심'],['lunch','물가 이슈'],['exam','고용 이슈'],['festival','교통 이슈']].map(([k,n])=>btn(n,'preset','','chip',`data-id="${k}"`)).join('')}</div>`:''}
    ${groups.map((g,i)=>`<label class="range-label"><span>${icon(g.icon,17)} ${g.name} 중시 <b id="weight-value-${i}">${w[i]}%</b></span><input type="range" data-weight="${i}" min="0" max="100" value="${w[i]}" ${editable?'':'disabled'} style="accent-color:${g.color}"></label>`).join('')}<div class="preview-forecast" id="weight-preview">${s.candidates.map((c,i)=>`<span>${e(c.name)} <b>${pct(fs[i])}%</b></span>`).join('')}</div><p class="help">가상 유권자의 공약 선호를 바꾸는 설정입니다. 수업에서 제출한 투표는 별도로 집계합니다.</p>${err}${editable?foot('관심사 적용'):''}</form>`;
  }
  if(type==='vote'){
    const k=ui.voteKind,pol=k==='pledge',party=k==='party',done=party?s.partyVote:pol?s.pledgeVote:s.vote;
    const choices=party?partiesOf(s).map(id=>({id,title:partyName(s,id),sub:'비례대표 모의 정당'})):pol?allPledges(s).map(({p,c})=>({id:p.id,title:p.title,sub:c?e(c.name)+' 후보':'학생 공동 제안'})):s.candidates.map(c=>({id:c.id,title:c.name,sub:'기호 '+c.no+'번 · '+e(partyName(s,c.party)),c}));
    const locked=s.count||s.room&&s.phase!=='voting',instructor=s.room?.host;
    return head('나의 투표용지',s.settings.kind==='assembly'?'지역구 후보와 정당에 따로 투표합니다. 공약 투표는 수업용 정책 선호 조사입니다.':'후보와 공약에 각각 한 표씩 제출합니다. 공약 투표는 수업용 정책 선호 조사입니다.')+`<div class="modal-body"><div class="seg wide">${voteKinds(s).map(([v,n])=>btn(n,'voteKind','','seg-btn'+(v===k?' on':''),`data-id="${v}"`)).join('')}</div>
    ${done?empty('ballotcheck','투표를 마쳤어요',e(choices.find(x=>x.id===done)?.title||'선택한 항목')+'에 한 표를 보냈습니다.',btn('개표 방송 보기','goto-live','radio','btn small')):
    locked?empty('clock',s.count?'투표가 마감되었어요':'지금은 공약 제안 기간이에요',s.count?'개표 방송에서 결과를 확인할 수 있어요.':'선생님이 투표를 열면 이곳에 투표용지가 표시됩니다.',s.count?btn('개표 방송 보기','goto-live','radio','btn small'):admin(s)?btn('투표 열기','openVote','vote','btn primary'):''):
    instructor?empty('school','학생용 투표가 열렸어요','학생은 개인 참여 코드로 입장해 투표합니다. 수업 관리에서 참여 코드를 확인하세요.',btn('수업 관리','class','settings','btn small')):
    choices.length?`<form id="f-vote">${s.settings.kind==='president'&&!s.room&&!s.voteRegion?`<label>나의 모의 투표 지역<select name="voteRegion">${areaOptions(s.focus==='all'?'seoul':s.focus)}</select></label>`:`<p class="help">${icon('pin',15)} 모의 투표 지역 · ${areaName(s.voteRegion||s.room?.region||s.settings.region,true)}</p>`}<div class="ballot-options">${choices.map(x=>`<label class="ballot-option"><input type="radio" required name="choice" value="${e(x.id)}">${x.c?avatar(x.c,'ballot-avatar'):''}<span><small>${x.sub}</small><b>${e(x.title)}</b></span></label>`).join('')}</div><p class="help">제출한 표는 바꿀 수 없습니다. 누구에게 투표했는지는 선생님 화면에도 표시되지 않습니다(비밀 선거).</p>${err}${foot('한 표 제출','vote')}</form>`:empty('file','투표할 항목이 없어요','공약이나 후보를 먼저 등록해 주세요.')}</div>`;
  }
  if(type==='settings')return head('선거 설정','정책 사업비와 계획 기간은 수업에서 설정하는 공약의 한도입니다.')+`<form id="f-settings" class="modal-body"><fieldset ${mutable(s)?'':'disabled'}>${settingFields(s.settings,!!s.room)}</fieldset>${err}${mutable(s)?foot('설정 저장'):'<p class="help">현재 선거의 설정이 확정되었습니다.</p>'}</form>`;
  if(type==='class'&&!s.room){
    const make=ui.roomTab==='create';
    return head('우리 반 선거 수업','같은 수업에 들어온 학생들이 함께 공약을 제안하고 투표합니다. 로그인은 필요 없습니다.')+`<div class="modal-body"><div class="seg wide">${btn('학생·교사 입장','roomTab','','seg-btn'+(!make?' on':''),'data-id="join"')}${btn('새 수업 개설','roomTab','','seg-btn'+(make?' on':''),'data-id="create"')}</div>
    ${make?`<form id="f-create"><label>수업 선거 이름<input name="title" maxlength="48" required placeholder="예: 2학년 3반 모의 대선"></label><div class="two-cols"><label>선거 유형<select name="kind" id="create-kind">${kindOptions(s.settings.kind)}</select></label><label>학생 수 (명)<input name="size" type="number" min="2" max="150" value="25" required></label></div><label id="create-region-field" ${s.settings.kind==='president'?'hidden':''}>모의 선거 지역<select name="region">${areaOptions(s.settings.region==='all'?'seoul':s.settings.region)}</select></label><label id="create-office-field" ${s.settings.kind!=='local'?'hidden':''}>지방선거 선출 대상<select name="office">${offices(s.settings.office)}</select></label><div class="two-cols"><label>모의 정책 예산 (억 원)<input name="budget" type="number" min="1" max="10000" value="400" required></label><label>계획 기간 (개월)<input name="weeks" type="number" min="1" max="60" value="${s.settings.kind==='president'?60:48}" required></label></div><div class="two-cols">${countModeField('students')}${votersField(25)}</div><label class="check-row"><input name="examples" type="checkbox"><span>정치 수업용 가상 후보·공약으로 시작하기</span></label><p class="help">개설 후 학생 수만큼 개인 참여 코드를 발급합니다. 학생 한 명에게 코드 한 개를 나누어 주세요. 대통령 선거에서는 코드마다 모의 투표 지역을 배정합니다.</p>${err}${foot('수업 개설','school')}</form>`:
    `<form id="f-join"><label>수업 코드<input name="code" class="code-input" value="${e(ui.joinCode||'')}" placeholder="6자리 수업 코드" maxlength="6" minlength="6" required autocomplete="off" autocapitalize="characters"></label><label>개인 참여 코드<input name="key" type="password" placeholder="선생님이 나누어 준 코드" maxlength="24" required autocomplete="off"></label><label>내 이름 <small>학생만 입력 · 선생님 기록용</small><input name="name" maxlength="20" placeholder="예: 홍길동" autocomplete="off"></label><p class="help">학생은 개인 참여 코드, 선생님은 교사 관리 코드로 입장합니다.</p>${err}${foot('수업 입장','school')}</form>`}</div>`;
  }
  if(type==='class'&&s.room){
    const r=s.room,manage=ui.manage;
    return head(r.host?'우리 반 수업 관리':'내 수업',e(s.settings.title))+`<div class="modal-body"><div class="join-code"><small>공통 수업 코드</small><b>${e(r.code)}</b>${btn('참여 링크 복사','copyInvite','','quiet-btn')}</div>
    <div class="total-line"><span>학생 입장</span><b data-room-joined>${r.joined} / ${r.capacity}명</b></div><div class="total-line"><span>투표에 참여한 학생</span><b data-room-voted>${r.voted}명</b></div>
    ${r.host?`<div class="admin-steps"><b>수업 진행</b><p>공약을 모은 뒤 투표를 열고, 학생 참여가 끝나면 개표를 시작하세요.</p><div class="actions">${!s.count&&s.phase==='proposals'?btn('투표 열기','openVote','vote','btn primary small'):!s.count?btn('개표 시작','start','radio','btn primary small'):btn('개표 방송 보기','goto-live','radio','btn small')}</div></div>
    ${manage?`<details class="explain" open><summary>교사 관리 코드와 학생 참여 코드</summary><p>다른 기기에서 수업을 다시 관리할 때 필요한 교사 코드입니다. 따로 적어 두세요.</p><code class="secret">${e(manage.hostKey)}</code><p>학생에게는 자기 번호의 코드 한 개만 전달하세요.</p>${btn('학생 코드표 내려받기','downloadCodes','list','btn small')}<div class="code-table">${manage.cards.map((v,i)=>`<div><span>학생 ${String(i+1).padStart(2,'0')}${manage.names?.[v]?' · '+e(manage.names[v]):''}</span><code>${e(v)}</code></div>`).join('')}</div></details>`:'<p class="help">참여 코드표를 불러오는 중…</p>'}`:`<p class="help">${e(r.alias)} · ${areaName(r.region,true)} 모의 유권자로 참여 중입니다. 개표 화면에는 선택별 집계만 표시됩니다.</p>`}${err}<div class="modal-foot">${btn('수업 나가기','leave','','btn')}${btn('닫기','close','','btn primary')}</div></div>`;
  }
  if(type==='councilVote'){
    const leaders=countView(s).leaders;
    return head('모의 국회 공개 표결','대통령 최다 득표가 동률이면 국회가 공개 회의에서 표결합니다(헌법 제67조 제2항). 수업에서 진행한 표결 결과를 입력하세요.')+`<form id="f-draw" class="modal-body"><div class="two-cols"><label>모의 재적 의원 수<input type="number" min="1" max="1000" name="members" value="10" required></label><label>출석 의원 수<input type="number" min="1" max="1000" name="present" value="10" required></label></div>${leaders.map(id=>`<label>${e(s.candidates.find(c=>c.id===id).name)} 득표<input type="number" name="tie-${e(id)}" min="0" max="1000" required></label>`).join('')}${err}${foot('표결 결과 기록')}</form>`;
  }
  if(type==='confirm')return head(e(opts.title))+`<div class="modal-body"><p>${e(opts.message)}</p>${err}<div class="modal-foot">${btn('취소','close','','btn')}${btn(e(opts.label),opts.action,'check','btn primary')}</div></div>`;
  return head('안내');
}
function countModeField(mode){
  return `<label>수업 개표 방식<select name="countMode"><option value="students" ${mode!=='combined'?'selected':''}>학생표만 집계</option><option value="combined" ${mode==='combined'?'selected':''}>학생표와 모의 유권자 표 합산</option></select></label>`;
}
function votersField(n){return `<label>가상 유권자 수 (명)<input type="number" name="voters" min="0" max="51064455" step="1" required value="${n}"><small class="field-note">최대 51,064,455명 (우리나라 주민등록인구, 2026년 11월 말)</small></label>`}
function settingFields(v,shared){return `<label>선거 이름<input name="title" maxlength="48" required value="${e(v.title)}"></label><div class="two-cols"><label>선거 유형<input disabled value="${e(kinds[v.kind])}"></label>${votersField(v.voters)}</div>${shared?countModeField(v.countMode):''}<div class="two-cols"><label>전체 예산 (억 원)<input name="budget" type="number" min="1" max="10000" required value="${v.budget}"></label><label>계획 기간 (개월)<input name="weeks" type="number" min="1" max="60" required value="${v.weeks}"></label></div><p class="help">한도를 낮추면 이미 등록한 공약의 예산·기간 충족도가 달라질 수 있습니다.</p>`}
