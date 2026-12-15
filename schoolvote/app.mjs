import {areas,scopeKey,areaName,kinds,validArea,voteKinds,partyName,candidateSettings,ownCandidate,partiesOf,titleFor} from './elections.mjs';
import {scopeBar,regionalTable} from './geography.mjs';
import {sampleCitizen,initialState,forecast,weightsFor,setWeight,requirements,allPledges,countView,newPlan,implement,clamp,elapsedMs,COUNT_MS} from './model.mjs';
import {act,completeCount,settingsFrom,integer} from './actions.mjs';
import {navs,e,fmt,pct,home,header,pledges,live,admin} from './views.mjs';
import {learnPage,planPage,planTargets,mmpDefaults,mmpResult,drawPoll} from './activities.mjs';
import {makeDialog} from './dialogs.mjs';
import {teacherPage,previewRows,draftChanges,recordsCsv} from './teacher.mjs';
import {exampleParties} from './seats.mjs';
import * as cloud from './cloud.mjs';
import {POPULATION_2026} from './data.mjs';
const $=selector=>document.querySelector(selector), main=$('#main'),dialog=$('#dialog');
const PREFIX='schoolvote.korea.v5.',AUTH=PREFIX+'class',SCOPE=PREFIX+'scope';
function read(k,def=null){try{return JSON.parse(localStorage.getItem(k))??def}catch{return def}}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{toast('이 기기의 저장 공간이 부족합니다. 변경 사항은 현재 화면에만 유지됩니다.')}}
let scope=read(SCOPE,{kind:'president',region:'seoul',office:'head',focus:'all'});
function demoKey(k=scope.kind,r=scope.region,o=scope.office){return PREFIX+scopeKey(k,r,o)}
function savedDistrict(k,r,o){return read(demoKey(k,r,o))}
function practice(){const stored=read(demoKey());return stored?.version===3?stored:initialState(scope.kind,scope.region,scope.office)}
let s=practice();
// session: {code,key,host,name}
let session=read(AUTH),page='home',modal=null,modalOpts={},busy=false,toastTimer,unwatch=null;
const liveRoom={state:null,phase:null,joined:0,voted:0,ballot:{},liked:[],no:0,capacity:0};
const ui={field:'all',query:'',liveKind:'candidate',voteKind:'candidate',concept:'system',seats:10,quiz:'',planTarget:null,roomTab:'join',manage:null,roomFocus:'all',weights:[...s.weights],joinCode:new URL(location.href).searchParams.get('room')||''};
ui.teacherTab='roster';ui.voterDraft=null;ui.records=null;ui.recordKey=null;
ui.mmp={threshold:'law2024',others:9,parties:exampleParties()};ui.poll={n:400,draws:[]};
ui.previewWeights=(state,w)=>{const area=state.focus||'all';return forecast(area==='all'||state.settings.kind!=='president'?{...state,weights:w,areaWeights:{}}:{...state,areaWeights:{...state.areaWeights,[area]:w}},area)};
function switchScenario(kind,region,office){
  if(s.room)return;
  localSave();
  scope={...scope,kind,region:validArea(region)?region:scope.region,office:office==='council'?'council':'head'};
  write(SCOPE,scope);s=practice();ui.planTarget=null;ui.liveKind='candidate';ui.field='all';ui.query='';
  completeCount(s);render();
}
function setRegion(id){
  if(s.settings.kind==='president'){
    if(id!=='all'&&!validArea(id))return;
    if(s.room)ui.roomFocus=id;else{scope.focus=id;write(SCOPE,scope)}render();
  }else if(validArea(id))switchScenario(s.settings.kind,id,s.settings.office);
}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3100)}
function showError(msg){const el=dialog.open?$('#form-error'):$('#electorate-error');if(el){el.textContent=msg;el.hidden=false;el.scrollIntoView({block:'nearest'})}else toast(msg)}
function localSave(){if(!s.room)write(demoKey(),s)}
function route(){const hash=location.hash.slice(1);if(hash==='teacher'&&admin(s))return hash;return navs.some(([k])=>k===hash)?hash:'home'}
function noteKey(){return 'schoolvote.note.'+(s.room?.code||demoKey())+'.'+ui.concept}
function planState(){
  const choices=planTargets(s),c=choices.find(c=>c.id===ui.planTarget)||choices[0];if(!c)return {};
  ui.planTarget=c.id;
  const key='schoolvote.plan.'+(s.room?.code||demoKey())+'.'+(s.count?.id||'trial')+'.'+c.id;
  let plan=read(key)||newPlan(c,s);
  const signature=JSON.stringify([s.settings.budget,s.settings.weeks,s.weights,c.pledges.map(p=>[p.id,p.cost,p.weeks,p.group])]);
  if(plan.signature && plan.signature!==signature){plan.result=null;plan.budget=Math.min(plan.budget,s.settings.budget);plan.weeks=Math.min(plan.weeks,s.settings.weeks)}
  plan.signature=signature;plan.ids=plan.ids.filter(id=>c.pledges.some(p=>p.id===id));
  return {c,key,plan};
}
function render(){
  if(location.hash==='#teacher'&&s.room&&!s.room.host)history.replaceState(null,'',location.pathname+location.search+'#home');
  page=route();s.focus=s.settings.kind==='president'?(s.room?ui.roomFocus:scope.focus)||'all':s.settings.region;$('#header').innerHTML=header(s,page);
  if(page==='home')main.innerHTML=home(s);
  else if(page==='teacher')main.innerHTML=teacherPage(s,ui);
  else if(page==='pledges')main.innerHTML=pledges(s,ui);
  else if(page==='live')main.innerHTML=live(s,ui)+regionalTable(s,savedDistrict);
  else if(page==='learn'){ui.reflection=read(noteKey(),'');main.innerHTML=learnPage(s,ui)}
  else {const {c,plan}=planState();main.innerHTML=planPage(s,ui,plan,c)}
  main.insertAdjacentHTML('afterbegin',scopeBar(s));
  document.title=(page==='teacher'?'교사용 관리 대시보드':navs.find(n=>n[0]===page)?.[1]||'대시보드')+' · SchoolVote';
}
function paintDialog(){
  dialog.className=modal==='compare'?'compare-dialog':'';
  dialog.innerHTML=makeDialog(modal,s,ui,modalOpts);
  if(modal==='propose'||modal==='candidate')draftBudget();
}
function open(type,opts={}){
  modal=type;modalOpts=opts;
  if(type==='editCandidate'){
    const c=s.candidates.find(c=>c.id===opts.id);
    if(!c||!(admin(s)||ownCandidate(s)?.id===c.id))return;
    modalOpts.previous=candidateSettings(s,c);
  }
  if(type==='editPledge'){
    const p=ownCandidate(s)?.pledges.find(p=>p.id===opts.id);if(!p)return;
    modalOpts.previous=Object.fromEntries(['title','description','group','cost','weeks','goal','funding','fundingNote'].map(key=>[key,p[key]]));
  }
  if(type==='renameParty'&&admin(s))modalOpts.previous=partyName(s,opts.id);
  if(type==='interests')ui.weights=[...weightsFor(s,s.focus)];
  if(type==='vote')ui.voteKind=opts.kind||(!s.candidates.length?(s.settings.kind==='assembly'&&partiesOf(s).length?'party':'pledge'):s.vote&&s.settings.kind==='assembly'&&!s.partyVote?'party':s.vote&&!s.pledgeVote?'pledge':'candidate');
  if(type==='class'&&s.room?.host){ui.manage=null;loadManage()}
  paintDialog();if(!dialog.open){dialog.showModal();dialog.scrollTop=0}else dialog.scrollTop=0;
}
function close(){if(dialog.open)dialog.close();modal=null;modalOpts={}}
function go(to){close();if(route()===to){render();window.scrollTo(0,0)}else location.hash=to}
function confirmAction(title,message,label,action){open('confirm',{title,message,label,action})}
function draftBudget(){
  const f=dialog.querySelector('form'),box=$('#draft-budget');if(!f||!box)return;
  const data=new FormData(f),c=s.candidates.find(x=>x.id===data.get('candidate'))||(modal==='candidate'?null:null),old=requirements(c?.pledges||[]);
  const cost=old.cost+Number(data.get('cost')||0),weeks=old.weeks+Number(data.get('weeks')||0);
  const over=cost>s.settings.budget||weeks>s.settings.weeks;
  box.classList.toggle('over',over);box.textContent=`${over?'한도 초과':'공약 계획'} · ${fmt(cost)} / ${fmt(s.settings.budget)}억 원 · ${weeks} / ${s.settings.weeks}개월`;
}

// ---------- 수업(클라우드) 모드 ----------
function regionForNo(st,no){return st.settings.kind==='president'?(no?areas[(no-1)%areas.length][0]:'seoul'):st.settings.region}
function buildRoom(){
  if(!liveRoom.state)return null;
  const st=JSON.parse(liveRoom.state.json),host=session.host,no=liveRoom.no;
  st.phase=liveRoom.phase==='voting'||liveRoom.phase==='counting'?(st.phase==='proposals'?'voting':st.phase):st.phase;
  const own=st.candidates.find(c=>c.ownerKey&&c.ownerKey===session.key);
  st.room={code:session.code,host,joined:liveRoom.joined,capacity:liveRoom.capacity||st.classSize||0,voted:liveRoom.voted,revision:liveRoom.state.rev,no,
    alias:host?'선생님':(session.name||('학생 '+(no||''))),region:regionForNo(st,no),ownCandidateId:own?.id||null};
  if(!host){
    const b=liveRoom.ballot||{};st.vote=b.vote||null;st.partyVote=b.partyVote||null;st.pledgeVote=b.pledgeVote||null;st.voteRegion=b.region||null;
    for(const {p} of allPledges(st))p.liked=liveRoom.liked.includes(p.id);
  }
  completeCount(st);
  return st;
}
function refreshRoom(){
  const next=buildRoom();if(!next)return;
  const before=s;s=next;
  const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)&&!dialog.contains(document.activeElement);
  if(!typing||page==='live')render();
  if(dialog.open&&['detail','compare','comments','myCampaign'].includes(modal))paintDialog();
  if(dialog.open&&modal==='class'){
    const joined=dialog.querySelector('[data-room-joined]'),voted=dialog.querySelector('[data-room-voted]');
    if(joined)joined.textContent=s.room.joined+' / '+s.room.capacity+'명';if(voted)voted.textContent=s.room.voted+'명';
    if(before.phase!==s.phase||!!before.count!==!!s.count)paintDialog();
  }
  if(dialog.open&&modal==='vote'&&(before.phase!==s.phase||!!before.count!==!!s.count||before.rosterRevision!==s.rosterRevision||before.vote!==s.vote||before.pledgeVote!==s.pledgeVote||before.partyVote!==s.partyVote)){
    const choice=dialog.querySelector('[name=choice]:checked')?.value,scroll=dialog.scrollTop;paintDialog();
    for(const item of dialog.querySelectorAll('[name=choice]'))if(item.value===choice)item.checked=true;dialog.scrollTop=scroll;
  }
}
async function enterRoom(access){
  session=access;write(AUTH,access);
  unwatch?.();Object.assign(liveRoom,{state:null,phase:null,joined:0,voted:0,ballot:{},liked:[],no:0,capacity:access.capacity||0});
  ui.roomFocus='all';ui.planTarget=null;ui.manage=null;ui.liveKind='candidate';ui.teacherTab='roster';ui.voterDraft=null;ui.joinCode='';ui.records=null;
  let first=true;
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('수업 정보를 불러오지 못했습니다. 보안 규칙이 적용되었는지 확인해 주세요.')),12000);
    unwatch=cloud.watch(access.code,{host:access.host,key:access.key},part=>{
      if('state' in part)liveRoom.state=part.state;
      if('phase' in part)liveRoom.phase=part.phase;
      if('joined' in part)liveRoom.joined=part.joined;
      if('voted' in part)liveRoom.voted=part.voted;
      if('ballot' in part)liveRoom.ballot=part.ballot;
      if('liked' in part)liveRoom.liked=part.liked;
      if('no' in part)liveRoom.no=part.no;
      if(liveRoom.state){if(first){first=false;clearTimeout(timer);s=buildRoom();resolve()}else refreshRoom()}
    });
  });
}
function leaveRoom(){unwatch?.();unwatch=null;session=null;localStorage.removeItem(AUTH);liveRoom.state=null}
function ctxFor(extra={}){
  return {shared:true,host:session.host,student:!session.host,key:session.key,ownCandidateId:s.room?.ownCandidateId||null,liked:[...liveRoom.liked],
    alias:s.room?.alias||'학생',ballot:{...liveRoom.ballot},region:s.room?.region,...extra};
}
async function mutateRoom(action,args,ctx){
  return cloud.mutateState(session.code,st=>{st.room={code:session.code};act(st,action,args,ctx);delete st.room});
}
async function loadManage(){
  const code=session?.code;if(!code)return;
  try{const data=await cloud.manage(code);if(session?.code===code&&modal==='class'){ui.manage=data;paintDialog()}}catch(ex){showError(ex.message)}
}
async function loadRecords(){
  if(!s.room?.host)return;
  try{ui.records=await cloud.records(session.code);if(page==='teacher')render()}catch(ex){toast(ex.message)}
}
const voteField={candidate:'vote',party:'partyVote',pledge:'pledgeVote'};
async function perform(action,args={}){
  if(s.room){
    const code=session.code,key=session.key,ctx=ctxFor();
    if(action==='vote'){
      const probe=structuredClone(s);probe.room={code};act(probe,'vote',args,ctx);
      await cloud.writeBallot(code,key,{[voteField[args.kind]]:args.id,region:ctx.ballot.region||ctx.region});
      cloud.logActivity(code,key,'vote',{candidate:'후보 투표',party:'정당 투표',pledge:'공약 투표'}[args.kind]+' 제출');
    }else if(action==='like'){
      const old=liveRoom.liked.includes(args.id);
      await mutateRoom('like',args,ctx);await cloud.setLike(code,key,args.id,!old);
    }else if(action==='start'){
      const ballots=(await cloud.allBallots(code)).map(b=>({vote:b.vote||null,partyVote:b.partyVote||null,pledgeVote:b.pledgeVote||null,region:b.region||s.settings.region}));
      await mutateRoom('start',args,{...ctx,classBallots:ballots});await cloud.setPhase(code,'counting');
    }else{
      await mutateRoom(action,args,ctx);
      if(action==='openVote')await cloud.setPhase(code,'voting');
      if(!session.host){
        if(action==='candidate')cloud.logActivity(code,key,'candidate',`${args.name} 후보로 출마 · 대표 공약 「${args.title}」`);
        if(action==='propose')cloud.logActivity(code,key,'propose',`「${args.title}」 (${args.candidate?'후보 공약':'학생 공동 제안'}) 예산 ${args.cost}억 원·${args.weeks}개월${args.goal?' · 목표: '+args.goal:''}`);
        if(action==='editPledge')cloud.logActivity(code,key,'editPledge',`「${args.title}」 수정`);
        if(action==='comment')cloud.logActivity(code,key,'comment',`「${allPledges(s).find(({p})=>p.id===args.id)?.p.title||''}」에 “${args.text}”`);
      }
    }
    return;
  }
  const next=structuredClone(s);
  act(next,action,args);s=next;localSave();
  render();
}

async function onClick(a,id){
  if(a==='kind'){if(Object.hasOwn(kinds,id))switchScenario(id,scope.region,scope.office);return}
  if(a==='regionJump'){setRegion(id);window.scrollTo(0,0);return}
  if(a.startsWith('goto-')){go(a.slice(5));return}
  if(a==='candidate'&&ownCandidate(s)){open('myCampaign');return}
  if(['propose','candidate','compare','vote','settings','interests','detail','comments','class'].includes(a)){open(a,{id});return}
  if(a==='myCampaign'&&ownCandidate(s)){open('myCampaign');return}
  if(a==='editPledge'&&ownCandidate(s)){open('editPledge',{id});return}
  if(a==='editCandidate'&&(admin(s)||ownCandidate(s)?.id===id)){open(a,{id});return}
  if(a==='teacherTab'&&admin(s)){ui.teacherTab=['model','records','report'].includes(id)?id:'roster';if(id==='records'&&s.room)loadRecords();render();return}
  if(a==='loadRecords'){await loadRecords();return}
  if(a==='recordOpen'){ui.recordKey=id;render();return}
  if(a==='downloadRecords'&&ui.records){download('SchoolVote-'+s.room.code+'-학생기록.csv',recordsCsv(s,ui.records));return}
  if(a==='print'){window.print();return}
  if(a==='createClass'&&!s.room){ui.roomTab='create';open('class');return}
  if(['addParty','bulkRoster','renameParty'].includes(a)&&admin(s)){open(a,{id});return}
  if(a==='close'){close();return}
  if(a==='filter'){ui.field=id;render();return}
  if(a==='concept'){ui.concept=id;render();syncNoteFromCloud();return}
  if(a==='citizenDraw'){ui.citizen=sampleCitizen(s);if(!ui.citizen)toast('가상 유권자가 없습니다.');render();return}
  if(a==='citizenOpen'){ui.concept='citizens';ui.citizen=sampleCitizen(s);go('learn');syncNoteFromCloud();return}
  if(a==='popPreset'){await perform('population',{preset:id});ui.voterDraft=null;render();toast(id==='population'?'우리나라 주민등록인구로 설정했습니다.':'실제 선거인 수로 설정했습니다.');return}
  if(a==='sizesFill'){ui.sizesOpen=true;document.querySelectorAll('[data-size]').forEach(el=>{el.value=POPULATION_2026[areas[Number(el.dataset.size)][0]]});updateSizesSum();return}
  if(a==='quiz'){ui.quiz=id;render();return}
  if(a==='liveKind'){ui.liveKind=id;render();return}
  if(a==='voteKind'){ui.voteKind=id;paintDialog();return}
  if(a==='roomTab'){ui.roomTab=id;paintDialog();return}
  if(a==='preset'){
    ui.weights=({balanced:[34,33,33],exam:[15,70,15],lunch:[70,15,15],festival:[15,15,70]})[id];paintDialog();return;
  }
  if(a==='mmpAdd'){ui.mmp.parties.push({name:'새 정당',votes:0,district:0});render();return}
  if(a==='mmpExample'){ui.mmp={threshold:ui.mmp.threshold,others:9,parties:exampleParties()};render();return}
  if(a==='mmpClass'){const d=mmpDefaults(s);ui.mmp={...ui.mmp,others:0,parties:d.parties};render();toast('우리 반 정당 득표를 불러왔습니다. 지역구 당선인 수를 입력해 보세요.');return}
  if(a==='pollSize'){ui.poll.n=Number(id)||400;render();return}
  if(a==='pollDraw'||a==='pollDraw10'){
    if(!s.candidates.length){toast('후보를 먼저 등록해 주세요.');return}
    for(let i=0;i<(a==='pollDraw10'?10:1);i++)ui.poll.draws.push(drawPoll(s,ui.poll.n));
    ui.poll.draws=ui.poll.draws.slice(-15);render();return;
  }
  if(a==='pollClear'){ui.poll.draws=[];render();return}
  if(a==='like'){await perform('like',{id});if(dialog.open)paintDialog();return}
  if(a==='openVote'){confirmAction('공약 제안을 마감하고 투표를 열까요?','후보·정당 명단과 공약을 확정합니다. 학생들은 제공되는 각 투표용지에 한 표씩 행사할 수 있습니다.','투표 열기','doOpen');return}
  if(a==='doOpen'){await perform('openVote');close();toast('우리 반 투표를 열었습니다.');return}
  if(a==='start'){
    if(s.room){confirmAction('투표를 마감하고 개표할까요?',`${s.room.capacity}명 중 ${s.room.voted}명이 투표에 참여했습니다. 개표를 시작하면 추가 투표가 마감됩니다.`,'개표 시작','doStart');return}
    await onClick('doStart');return;
  }
  if(a==='doStart'){await perform('start');close();go('live');toast('개표를 시작했습니다.');return}
  if(a==='pause'){await perform('pause');return}
  if(a==='draw'){open('councilVote');return}
  if(a==='reset'){confirmAction('새 모의 투표를 시작할까요?','후보, 공약, 관심사 설정을 이어서 사용합니다. 이전 모의 투표와 개표 결과는 초기화됩니다.','새 모의 투표','doReset');return}
  if(a==='doReset'){await perform('reset');ui.planTarget=null;go('home');toast('새 모의 투표를 시작합니다.');return}
  if(a==='moveUp'||a==='moveDown'){
    const {plan,key}=planState(),i=plan.ids.indexOf(id),j=i+(a==='moveUp'?-1:1);
    if(i>=0&&j>=0&&j<plan.ids.length){[plan.ids[i],plan.ids[j]]=[plan.ids[j],plan.ids[i]];plan.result=null;write(key,plan);render()}return;
  }
  if(a==='runPlan'){
    const {plan,key,c}=planState();if(!plan.ids.length)return;
    for(const selector of ['#plan-budget','#plan-weeks'])if(!$(selector).reportValidity())return;
    plan.result=implement(s,c,plan);write(key,plan);render();toast('공약 이행 결과를 계산했습니다.');return;
  }
  if(a==='copyInvite'){
    const value=location.origin+location.pathname+'?room='+encodeURIComponent(s.room.code);
    try{await navigator.clipboard.writeText(value);toast('수업 참여 링크를 복사했습니다.')}catch{open('confirm',{title:'수업 참여 링크',message:value,label:'닫기',action:'close'})}return;
  }
  if(a==='downloadCodes'&&s.room?.host&&ui.manage){
    const rows=[['수업 코드','학생 번호','이름','모의 투표 지역','개인 참여 코드'],...ui.manage.cards.map((k,i)=>[s.room.code,String(i+1),ui.manage.names?.[k]||'',areaName(s.settings.kind==='president'?areas[i%areas.length][0]:s.settings.region),k])];
    download('SchoolVote-'+s.room.code+'-학생코드.csv','﻿'+rows.map(r=>r.join(',')).join('\r\n'));return;
  }
  if(a==='leave'){confirmAction('이 기기에서 수업을 나갈까요?',s.room?.host?'다시 입장하려면 수업 코드와 교사 관리 코드가 필요합니다. 수업 데이터는 보관됩니다.':'수업 코드와 개인 참여 코드로 다시 입장할 수 있습니다.','수업 나가기','doLeave');return}
  if(a==='doLeave'){
    leaveRoom();s=practice();ui.manage=null;ui.roomTab='join';ui.planTarget=null;ui.joinCode='';ui.records=null;close();history.replaceState(null,'',location.pathname+'#home');render();toast('개인 연습 화면으로 이동했습니다.');return;
  }
}
function download(name,text){
  const blob=new Blob([text],{type:'text/csv;charset=utf-8'});
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
async function syncNoteFromCloud(){
  if(!s.room||s.room.host||page!=='learn')return;
  const concept=ui.concept,text=await cloud.readNote(session.code,session.key,concept);
  if(text&&text!==read(noteKey(),'')&&ui.concept===concept){write(noteKey(),text);if(document.activeElement?.id!=='reflection')render()}
}
let noteTimer;
async function handleForm(f){
  const a=Object.fromEntries(new FormData(f));if(!f.reportValidity())return;
  if(f.id==='f-add-party'||f.id==='f-bulk-roster'){
    await perform(f.id==='f-add-party'?'addParty':'bulkRoster',a);close();toast('선거 명단에 추가했습니다.');return;
  }
  if(f.id==='f-edit-pledge'){
    await perform('editPledge',{...a,id:ownCandidate(s).id,pledgeId:modalOpts.id,previous:modalOpts.previous});
    open('myCampaign');toast('공약을 저장했습니다.');return;
  }
  if(f.id==='f-edit-candidate'){
    const previous=modalOpts.previous,changes={};
    for(const key of ['name','party','policy','ideology']){
      if(!Object.hasOwn(a,key))continue;
      const value=['policy','ideology'].includes(key)?Number(a[key]):a[key].trim();
      if(value!==previous[key])changes[key]=value;
    }
    const slot=f.elements.openSlot;
    if(slot&&slot.checked!==previous.openSlot)changes.openSlot=slot.checked;
    if(Object.keys(changes).length)await perform('editCandidate',{id:modalOpts.id,previous,changes});
    close();toast('후보 정보를 저장했습니다.');return;
  }
  if(f.id==='f-rename-party'){
    if(a.name.trim()!==modalOpts.previous)await perform('renameParty',{id:modalOpts.id,previous:modalOpts.previous,name:a.name});
    close();toast('정당명을 저장했습니다.');return;
  }
  if(f.id==='f-electorate'){
    const draft=ui.voterDraft,changes=draftChanges(draft);
    if(!Object.keys(changes).length){toast('현재 저장된 구성과 같습니다.');return}
    await perform('electorate',{region:draft.region,previous:draft.initial,changes});
    ui.voterDraft=null;render();toast('가상 유권자 구성을 저장했습니다.');return;
  }
  if(f.id==='f-sizes'){
    const sizes=[...f.querySelectorAll('[data-size]')].sort((x,y)=>x.dataset.size-y.dataset.size).map(el=>el.value);
    ui.sizesOpen=true;
    const total=sizes.reduce((n,v)=>n+(Number(v)||0),0);if(total>51064455){toast('시·도 인원 합계가 우리나라 주민등록인구(51,064,455명)를 넘습니다.');return}
    await perform('population',{preset:'custom',sizes});ui.voterDraft=null;render();toast('시·도별 인원을 저장했습니다.');return;
  }
  if(f.id==='f-turnout'){
    await perform('turnout',{mode:a.mode,rate:a.rate,basis:a.basis});render();toast('실제 통계 반영 설정을 저장했습니다.');return;
  }
  if(f.id==='f-propose'||f.id==='f-candidate'){
    const candidate=f.id==='f-candidate';await perform(candidate?'candidate':'propose',candidate?{...a,pledge:a}:a);
    close();if(!candidate){ui.field='all';ui.query='';go('pledges')}
    toast(candidate?'후보와 대표 공약을 등록했습니다.':'공약을 등록했습니다.');return;
  }
  if(f.id==='f-draw'){const votes=Object.fromEntries(Object.entries(a).filter(([k])=>k.startsWith('tie-')).map(([k,n])=>[k.slice(4),n]));await perform('draw',{members:a.members,present:a.present,votes});close();toast('모의 국회 표결 결과를 기록했습니다.');return}
  if(f.id==='f-comment'){await perform('comment',{id:modalOpts.id,text:a.text});paintDialog();toast('응원 댓글을 등록했습니다.');return}
  if(f.id==='f-vote'){await perform('vote',{kind:ui.voteKind,id:a.choice,region:a.voteRegion||s.voteRegion||s.room?.region||s.settings.region});if(s.room){await new Promise(r=>setTimeout(r,250));refreshRoom()}paintDialog();toast('한 표를 제출했습니다.');return}
  if(f.id==='f-interests'){await perform('weights',{weights:ui.weights,region:s.focus});close();toast('여론 설정을 적용했습니다.');return}
  if(f.id==='f-settings'){await perform('settings',a);close();toast('선거 설정을 저장했습니다.');return}
  if(f.id==='f-create'){
    const size=integer(a.size,2,150,'학생 수');
    const kind=Object.hasOwn(kinds,a.kind)?a.kind:'president',region=kind==='president'?'all':(validArea(a.region)?a.region:'seoul'),office=a.office==='council'?'council':'head';
    const st=initialState(kind,region,office);
    st.settings=settingsFrom({...a,kind,region,office});
    if(a.examples!=='on'){st.candidates=[];st.nextNo=1}
    st.phase='proposals';st.classSize=size;delete st.focus;
    toast('수업을 만드는 중입니다…');
    const v=await cloud.createRoom({title:st.settings.title,size,state:st});
    await cloud.publishKeyNumbers(v.code,v.cards);
    await enterRoom({code:v.code,key:v.key,host:true,capacity:size});
    close();history.replaceState(null,'',location.pathname+'#teacher');render();
    open('class');toast('수업이 개설되었습니다. 학생 참여 코드를 나누어 주세요.');return;
  }
  if(f.id==='f-join'){
    const code=a.code.trim().toUpperCase(),key=a.key.trim().toUpperCase(),name=(a.name||'').trim().slice(0,20);
    const r=await cloud.joinRoom(code,key,name);
    await enterRoom({code,key,host:r.host,name,capacity:r.capacity});
    if(!r.host)cloud.logActivity(code,key,'join',name?name+' 입장':'입장');
    close();history.replaceState(null,'',location.pathname+(r.host?'#teacher':'#home'));render();toast('수업에 입장했습니다.');return;
  }
}
async function task(fn,trigger){
  if(busy)return;busy=true;
  if(trigger)trigger.setAttribute('aria-busy','true');
  const err=$('#form-error');if(err)err.hidden=true;
  try{await fn()}catch(ex){console.error(ex);showError(ex.message||'다시 시도해 주세요.')}
  finally{busy=false;trigger?.removeAttribute('aria-busy')}
}
document.addEventListener('click',ev=>{
  const link=ev.target.closest('[data-concept-link]');if(link){ui.concept=link.dataset.conceptLink;return}
  const el=ev.target.closest('[data-act]');if(!el||el.disabled)return;
  ev.preventDefault();task(()=>onClick(el.dataset.act,el.dataset.id||''),el);
});
document.addEventListener('submit',ev=>{ev.preventDefault();task(()=>handleForm(ev.target),ev.submitter)});
document.addEventListener('input',ev=>{
  const el=ev.target;
  if(el.form?.id==='f-bulk-roster'){
    const data=new FormData(el.form);$('#roster-totals').textContent='등록 후 정당 '+(partiesOf(s).length+Number(data.get('parties')||0))+'개 · 후보 '+(s.candidates.length+Number(data.get('candidates')||0))+'명';return;
  }
  if(el.hasAttribute('data-mmp')){
    const [i,field]=el.dataset.mmp.split(':'),p=ui.mmp.parties[Number(i)];if(!p)return;
    p[field]=field==='name'?el.value:Math.max(0,Number(el.value)||0);$('#mmp-result').innerHTML=mmpResult(ui.mmp);return;
  }
  if(el.id==='mmp-others'){ui.mmp.others=Math.max(0,Number(el.value)||0);$('#mmp-result').innerHTML=mmpResult(ui.mmp);return}
  if(el.hasAttribute('data-size')){updateSizesSum();return}
  if(el.hasAttribute('data-mix')||el.id==='voter-population'){
    if(!ui.voterDraft||!el.validity.valid||el.value==='')return;
    const {values}=ui.voterDraft;
    if(el.id==='voter-population')values.population=Number(el.value);
    else{
      const key=el.dataset.mix;
      values[key]=setWeight(values[key],Number(el.dataset.index),Number(el.value));
      document.querySelectorAll('[data-mix="'+key+'"]').forEach((node,i)=>{
        if(node!==el)node.value=values[key][i];
        document.querySelector('[data-mix-bar="'+key+'-'+i+'"]').style.width=values[key][i]+'%';
      });
    }
    $('#model-preview').innerHTML=previewRows(s,ui.voterDraft);
  }else if(el.id==='search'){
    ui.query=el.value;const pos=el.selectionStart,temp=document.createElement('div');temp.innerHTML=pledges(s,ui);$('#filtered-policies').innerHTML=temp.querySelector('#filtered-policies').innerHTML;el.setSelectionRange(pos,pos);
  }else if(el.id==='reflection'){
    write(noteKey(),el.value);
    if(s.room&&!s.room.host){const concept=ui.concept,text=el.value;clearTimeout(noteTimer);noteTimer=setTimeout(()=>cloud.saveNote(session.code,session.key,concept,text).catch(()=>toast('분석 기록을 서버에 저장하지 못했습니다.')),900)}
  }
  else if(el.hasAttribute('data-weight')){
    ui.weights=setWeight(ui.weights,Number(el.dataset.weight),Number(el.value));
    document.querySelectorAll('[data-weight]').forEach((node,i)=>{node.value=ui.weights[i];$('#weight-value-'+i).textContent=ui.weights[i]+'%'});
    const vals=ui.previewWeights(s,ui.weights);$('#weight-preview').innerHTML=s.candidates.map((c,i)=>`<span>${e(c.name)} <b>${pct(vals[i])}%</b></span>`).join('');
  }else if(['cost','weeks'].includes(el.name)&&['candidate','propose'].includes(modal))draftBudget();
});
document.addEventListener('change',ev=>{
  const el=ev.target;
  if(el.id==='scope-region'){setRegion(el.value);return}
  if(el.id==='scope-office'){switchScenario('local',scope.region,el.value);return}
  if(el.id==='mmp-threshold'){ui.mmp.threshold=el.value;$('#mmp-result').innerHTML=mmpResult(ui.mmp);return}
  if(el.id==='turnout-mode'){$('#turnout-rate').hidden=el.value!=='custom';return}
  if(el.id==='create-kind'){
    $('#create-region-field').hidden=el.value==='president';$('#create-office-field').hidden=el.value!=='local';
    dialog.querySelector('[name=weeks]').value=el.value==='president'?60:48;return;
  }
  if(el.name==='slot'&&modal==='candidate'){
    const c=s.candidates.find(c=>c.id===el.value);el.form.elements.party.value=c?.party?partyName(s,c.party):'';
    if(c){
      const fields=el.form.elements;
      fields.policy.value=c.policy??1;fields.ideology.value=c.ideology??2;
      if(!fields.name.value&&!/^모의 후보 [0-9]+$/.test(c.name))fields.name.value=c.name;
      if(!fields.slogan.value)fields.slogan.value=c.slogan||'';
    }
    return;
  }
  if(el.name==='candidate'&&modal==='propose'){draftBudget();return}
  if(el.id==='speed'){task(()=>perform('speed',{speed:el.value}),el);return}
  if(el.id==='seats'){if(!el.reportValidity())return;ui.seats=Number(el.value);render();return}
  if(el.id==='plan-target'){ui.planTarget=el.value;render();return}
  if(el.hasAttribute('data-plan-check')||['plan-budget','plan-weeks','plan-condition'].includes(el.id)){
    const {plan,key}=planState();
    if(el.hasAttribute('data-plan-check')){const id=el.dataset.planCheck;plan.ids=plan.ids.filter(v=>v!==id);if(el.checked)plan.ids.push(id)}
    else if(el.id==='plan-condition')plan.condition=el.value;
    else{if(!el.reportValidity()||!el.value)return;plan[el.id==='plan-budget'?'budget':'weeks']=Number(el.value)}
    plan.result=null;write(key,plan);render();
  }
});
dialog.addEventListener('click',ev=>{if(ev.target===dialog){const r=dialog.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)close()}});
dialog.addEventListener('cancel',()=>{modal=null;modalOpts={}});
window.addEventListener('hashchange',()=>{close();render();window.scrollTo(0,0);if(page==='learn')syncNoteFromCloud();if(page==='teacher'&&ui.teacherTab==='records')loadRecords()});
window.addEventListener('storage',ev=>{if(ev.key===demoKey()&&!s.room){s=practice();render()}});
render();
if(session){
  try{
    const me=await cloud.whoAmI(session.code);
    if(!me)throw Error('저장된 수업에 다시 입장할 수 없습니다. 코드를 다시 입력해 주세요.');
    if(!ui.joinCode||ui.joinCode===session.code){await enterRoom({...session,host:me.host,key:me.key,capacity:me.capacity});render()}
  }catch(ex){toast(ex.message);leaveRoom()}
}
if(!s.room&&ui.joinCode)open('class');
setInterval(()=>{
  if(document.hidden||busy)return;
  if(s.room){
    if(s.count&&!s.count.finished){
      if(page==='live'&&!dialog.open&&document.activeElement?.id!=='speed')refreshRoom();
    }
    // 교사 화면이 개표 완료를 저장
    const stored=liveRoom.state&&JSON.parse(liveRoom.state.json);
    if(session?.host&&stored?.count&&!stored.count.finished&&elapsedMs(stored.count)>=COUNT_MS&&!busy){
      busy=true;cloud.mutateState(session.code,st=>{completeCount(st)}).catch(()=>{}).finally(()=>{busy=false});
    }
    return;
  }
  if(s.count&&!s.count.finished){
    completeCount(s);if(s.count.finished){localSave();render();toast('개표가 완료되었습니다.')}
    else if(page==='live'&&!dialog.open&&document.activeElement?.id!=='speed')render();
  }
},400);

function updateSizesSum(){const out=document.querySelector('#sizes-sum');if(!out)return;const sum=[...document.querySelectorAll('[data-size]')].reduce((n,el)=>n+(Math.max(0,Math.floor(Number(el.value)))||0),0);out.textContent=fmt(sum)+(sum>51064455?' (인구 초과)':'');out.classList.toggle('over',sum>51064455)}
