import {kinds,validArea,rosterLimit,hasChoices,partiesOf,partyName,canChangePlatform,candidateSettings} from './elections.mjs';
import {POPULATION_2026,POPULATION_TOTAL,POPULATION_MONTH,ELECTORS_2026,ELECTORS_TOTAL} from './data.mjs';
import {areas} from './elections.mjs';
import {uid,fields,groups,colors,fundingTypes,requirements,allPledges,virtualTally,countSize,countView,elapsedMs,COUNT_MS,forecast,districts,applyElectorate,electorateSettings,regionPopulation} from './model.mjs';
export class InputError extends Error {}
export const ensure=(condition,message)=>{if(!condition) throw new InputError(message)};
function str(value,n,label,optional=false) {
  const t=typeof value==='string'?value.trim():'';
  ensure((optional||t.length>0)&&t.length<=n,`${label} 입력 내용을 확인해 주세요.`);return t;
}
const normalized=name=>name.trim().normalize('NFKC').replace(/\s+/gu,' ').toLocaleLowerCase('ko');
function setPartyLabel(s,id,name){
  s.partyLabels=(s.partyLabels||[]).filter(p=>p.id!==id);
  if(name!==id)s.partyLabels.push({id,name});
}
function addParty(s,name){
  const ids=s.partyIds??=[...partiesOf(s)];
  ensure(ids.length<rosterLimit,`정당은 선거당 ${rosterLimit}개까지 등록할 수 있습니다.`);
  ensure(normalized(name)!=='무소속','무소속은 정당 이름으로 사용할 수 없습니다.');
  ensure(!ids.some(id=>normalized(partyName(s,id))===normalized(name)),'같은 이름의 정당이 이미 있습니다.');
  const id=uid();ids.push(id);setPartyLabel(s,id,name);return id;
}
function partyFor(s,value){
  const label=str(value,25,'모의 정당',true);
  const ids=s.partyIds??=[...partiesOf(s)];
  if(!label||normalized(label)==='무소속')return '';
  return ids.find(id=>normalized(partyName(s,id))===normalized(label))||addParty(s,label);
}
function baseCandidate(s){
  const no=s.nextNo;
  return {id:uid(),no,born:(1968+(no*7)%17)+'-06-'+String(1+(no%27)).padStart(2,'0'),
    name:'모의 후보 '+no,party:'',grade:'',slogan:'',policy:1,ideology:2,color:(no-1)%colors.length,avatar:(no-1)%3,pledges:[]};
}
function bulkRoster(s,a){
  const currentParties=partiesOf(s),nc=integer(a.candidates,0,rosterLimit-s.candidates.length,'추가 후보 수');
  const np=integer(a.parties,0,rosterLimit-currentParties.length,'추가 정당 수');
  ensure(nc+np>0,'추가할 정당 또는 후보 수를 입력해 주세요.');
  const used=new Set(currentParties.map(id=>normalized(partyName(s,id))));let number=1;
  for(let i=0;i<np;i++){
    while(used.has('모의 정당 '+number))number++;
    addParty(s,'모의 정당 '+number++);
  }
  const ids=partiesOf(s),members=ids.map(id=>s.candidates.filter(c=>c.party===id).length);
  for(let i=0;i<nc;i++){
    const c=baseCandidate(s);c.openSlot=true;
    if(a.affiliation==='even'&&ids.length){
      const least=members.indexOf(Math.min(...members));c.party=ids[least];members[least]++;
    }
    s.candidates.push(c);s.nextNo++;
  }
}
function currentOrUnchanged(current,previous,next){
  ensure(previous===undefined||current===previous||current===next,'다른 화면에서 같은 항목을 수정했습니다. 창을 다시 열어 최신 내용을 확인해 주세요.');
}
function updateCandidate(s,a,ctx){
  const c=s.candidates.find(c=>c.id===a.id);
  ensure(c,'후보를 찾을 수 없습니다.');
  const changes=a.changes||{},current=candidateSettings(s,c),next={};
  for(const [key,value] of Object.entries(changes)){
    ensure(Object.hasOwn(current,key),'수정할 항목을 확인해 주세요.');
    if(key==='name')next.name=str(value,25,'후보 이름');
    else if(key==='party')next.party=str(value,25,'소속 정당',true);
    else if(key==='openSlot'){
      ensure(ctx.host&&s.room&&!c.studentOwned&&typeof value==='boolean','학생이 맡은 후보는 출마 자리로 다시 지정할 수 없습니다.');
      next[key]=value;
    }else next[key]=integer(value,0,key==='ideology'?4:2,'후보 성향');
    currentOrUnchanged(current[key],a.previous?.[key],next[key]);
    if(key!=='name'&&next[key]!==current[key])ensure(canChangePlatform(s),'소속과 성향은 투표 전에 설정할 수 있습니다.');
  }
  if(Object.hasOwn(next,'party'))next.party=partyFor(s,next.party);
  Object.assign(c,next);
}
function updateElectorate(s,a){
  ensure(!s.count,'개표 시작 전까지 유권자 모형을 변경할 수 있습니다.');
  const region=a.region;
  const validScope=s.settings.kind==='president'?(region==='all'||validArea(region)):region===s.settings.region;
  ensure(validScope,'설정할 지역을 확인해 주세요.');
  const current={...electorateSettings(s,region),population:regionPopulation(s,region)};
  const changes=a.changes||{};
  for(const [key,value] of Object.entries(changes)){
    if(key==='population'){
      ensure(s.settings.kind==='president'&&validArea(region),'시·도를 선택해 배정 인원을 조정해 주세요.');
      changes.population=integer(value,0,POPULATION_TOTAL,'지역 배정 인원');
      const others=districts(s).filter(x=>x.id!==region).reduce((n,x)=>n+x.n,0);
      ensure(others+changes.population<=POPULATION_TOTAL,`전국 가상 유권자 합계는 우리나라 주민등록인구(${POPULATION_MONTH} ${POPULATION_TOTAL.toLocaleString('ko-KR')}명)를 넘을 수 없습니다.`);
    }else {
      ensure(['issues','policy','ideology','decision'].includes(key),'분포 항목을 확인해 주세요.');
      ensure(Array.isArray(value)&&value.length===({issues:groups.length,policy:3,ideology:5,decision:4})[key]&&value.every(n=>Number.isInteger(n)&&n>=0&&n<=100)&&value.reduce((a,b)=>a+b,0)===100,'각 분포의 합이 100%여야 합니다.');
    }
    if(a.previous&&Object.hasOwn(a.previous,key))currentOrUnchanged(JSON.stringify(current[key]),JSON.stringify(a.previous[key]),JSON.stringify(changes[key]));
  }
  applyElectorate(s,region,changes);
}
export function integer(value,min,max,label) {
  const n=Number(value);
  ensure(value!=='' && Number.isInteger(n) && n>=min && n<=max,`${label}은(는) ${min}~${max} 사이의 정수로 입력해 주세요.`);
  return n;
}
export function settingsFrom(a) {
  const kind=Object.hasOwn(kinds,a.kind)?a.kind:'president';
  const region=kind==='president'?'all':a.region;
  ensure(region==='all'||validArea(region),'지역을 선택해 주세요.');
  const voters=Number(a.voters);
  ensure(a.voters!==''&&a.voters!=null&&Number.isSafeInteger(voters)&&voters>=0,'가상 유권자 수에는 0 이상의 정수를 입력해 주세요.');
  ensure(voters<=POPULATION_TOTAL,`가상 유권자 수는 우리나라 주민등록인구(${POPULATION_MONTH} ${POPULATION_TOTAL.toLocaleString('ko-KR')}명)를 넘을 수 없습니다.`);
  return {title:str(a.title,48,'선거 이름'),kind,region,office:a.office==='council'?'council':'head',type:kinds[kind],
    voters, countMode:a.countMode==='combined'?'combined':'students',budget:integer(a.budget,1,10000,'예산'),weeks:integer(a.weeks,1,60,'공약 계획 기간')};
}
function newPledge(a,s) {
  ensure(fields.some(g=>g.id===a.group),'공약 분야를 선택해 주세요.');
  return {id:uid(),title:str(a.title,80,'공약 제목'),description:str(a.description,400,'실행 방법',true),
    group:a.group,cost:integer(a.cost,0,s.settings.budget,'공약 예산'),weeks:integer(a.weeks,1,s.settings.weeks,'공약 기간'),
    goal:str(a.goal,160,'목표',true),funding:fundingTypes.some(([v])=>v===a.funding)?a.funding:'',fundingNote:str(a.fundingNote,120,'재원 설명',true),
    comments:[],likes:0,liked:false};
}
export function completeCount(s, now=Date.now()) {
  const e=s.count;
  if(e && !e.finished && elapsedMs(e,now)>=COUNT_MS) {
    e.finished=true;e.running=false;e.elapsed=COUNT_MS;
    const v=countView(s,now);e.winner=v.leaders.length===1?v.leaders[0]:null;
    if(s.settings.kind==='president' && s.candidates.length===1 && v.candidateN*3<(s.classSize?s.classSize+(s.count.virtual||[]).reduce((n,d)=>n+d.n,0):s.settings.voters+(s.vote?1:0))){
      e.winner=null;e.decision='threshold';
    }else if(v.leaders.length>1 && s.settings.kind!=='president'){
      const oldest=s.candidates.filter(c=>v.leaders.includes(c.id)).sort((a,b)=>a.born.localeCompare(b.born));
      e.winner=oldest[0].id;e.decision='age';
    }
  }
}
export function act(s,action,a,ctx={host:true,student:true}) {
  completeCount(s);
  const mutable=!s.count && (!ctx.shared || s.phase==='proposals');
  const canVote=!s.count && (!ctx.shared || s.phase==='voting');
  if(['settings','weights','openVote','start','pause','speed','draw','reset','addParty','bulkRoster','renameParty','electorate','turnout','population'].includes(action))ensure(ctx.host,'수업을 개설한 선생님만 변경할 수 있습니다.');
  if(['settings','candidate','propose','editPledge','bulkRoster','addParty'].includes(action))ensure(mutable,'공약 제안 기간이 끝났습니다.');
  if(['bulkRoster','addParty','candidate'].includes(action))ensure(canChangePlatform(s),'명단은 투표를 시작하기 전에 구성해 주세요.');
  if(action==='editCandidate'||action==='editPledge'){
    ensure(ctx.host||(ctx.shared&&ctx.ownCandidateId===a.id&&mutable),'자신이 출마한 후보의 공약 제안 기간에 수정할 수 있습니다.');
  }
  if(action==='settings') s.settings=settingsFrom({...s.settings,...a,kind:s.settings.kind,region:s.settings.region,office:s.settings.office});
  else if(action==='addParty')addParty(s,str(a.name,25,'정당 이름'));
  else if(action==='bulkRoster')bulkRoster(s,a);
  else if(action==='editPledge'){
    const c=s.candidates.find(c=>c.id===a.id),p=c?.pledges.find(p=>p.id===a.pledgeId);
    ensure(p,'수정할 공약을 찾을 수 없습니다.');
    const updated=newPledge(a,s);
    const need=requirements(c.pledges.map(old=>old===p?updated:old));
    ensure(need.cost<=s.settings.budget&&need.weeks<=s.settings.weeks,'전체 공약의 예산 또는 기간 한도를 확인해 주세요.');
    for(const key of ['title','description','group','cost','weeks']){if(a.previous&&!Object.hasOwn(a.previous,key))continue;currentOrUnchanged(p[key],a.previous?.[key],updated[key]);}
    for(const key of ['title','description','group','cost','weeks','goal','funding','fundingNote'])p[key]=updated[key];
  }
  else if(action==='editCandidate')updateCandidate(s,a,ctx);
  else if(action==='electorate')updateElectorate(s,a);
  else if(action==='turnout'){
    ensure(!s.count,'개표 시작 전까지 투표율 설정을 바꿀 수 있습니다.');
    ensure(['all','real','president','custom'].includes(a.mode),'투표율 방식을 선택해 주세요.');
    s.turnout={mode:a.mode,rate:a.mode==='custom'?integer(a.rate,1,100,'투표율'):null};
    if(['equal','real','population'].includes(a.basis)){s.electorate??={};if(s.electorate.basis!==a.basis){s.electorate.basis=a.basis;delete s.electorate.sizes}}
  }
  else if(action==='population'){
    ensure(!s.count,'개표 시작 전까지 유권자 수를 바꿀 수 있습니다.');
    const national=s.settings.kind==='president';s.electorate??={};
    if(a.preset==='population'||a.preset==='electors'){
      const pop=a.preset==='population';
      s.settings.voters=national?(pop?POPULATION_TOTAL:ELECTORS_TOTAL):((pop?POPULATION_2026:ELECTORS_2026)[s.settings.region]||0);
      if(national){s.electorate.basis=pop?'population':'real';delete s.electorate.sizes}
    }else if(a.preset==='custom'){
      ensure(national,'시·도별 인원은 대통령 선거에서 설정합니다.');
      ensure(Array.isArray(a.sizes)&&a.sizes.length===areas.length,'모든 시·도의 인원을 입력해 주세요.');
      const sizes=a.sizes.map((v,i)=>integer(v,0,POPULATION_TOTAL,areas[i][1]+' 인원'));
      const sum=sizes.reduce((x,y)=>x+y,0);
      ensure(sum>0,'가상 유권자를 1명 이상 배정해 주세요.');
      ensure(sum<=POPULATION_TOTAL,`시·도 인원의 합계(${sum.toLocaleString('ko-KR')}명)가 우리나라 주민등록인구(${POPULATION_MONTH} ${POPULATION_TOTAL.toLocaleString('ko-KR')}명)를 넘습니다.`);
      s.electorate.basis='custom';s.electorate.sizes=sizes;s.settings.voters=sum;
    }else throw new InputError('설정 방식을 선택해 주세요.');
  }
  else if(action==='renameParty'){
    const ids=partiesOf(s),label=str(a.name,25,'정당 이름');
    ensure(ids.includes(a.id),'정당을 찾을 수 없습니다.');
    currentOrUnchanged(partyName(s,a.id),a.previous,label);
    ensure(normalized(label)!=='무소속','정당 이름에 무소속을 사용할 수 없습니다.');
    ensure(!ids.some(id=>id!==a.id&&normalized(partyName(s,id))===normalized(label)),'같은 이름의 정당이 이미 있습니다.');
    setPartyLabel(s,a.id,label);
  }
  else if(action==='weights') {
    ensure(!s.count,'개표 시작 전까지 여론 설정을 바꿀 수 있습니다.');
    ensure(Array.isArray(a.weights)&&a.weights.length===groups.length&&a.weights.every(w=>Number.isInteger(w)&&w>=0&&w<=100)&&a.weights.reduce((v,w)=>v+w,0)===100,'관심사 비율의 합이 100%여야 합니다.');
    if(s.settings.kind==='president'&&validArea(a.region))s.areaWeights[a.region]=[...a.weights];
    else{s.weights=[...a.weights];s.areaWeights={}}
  } else if(action==='candidate') {
    ensure(!(ctx.shared&&!ctx.host&&ctx.ownCandidateId),'이 참여 코드로 이미 출마했습니다. 내 후보에서 공약을 작성해 주세요.');
    const slot=a.slot?s.candidates.find(c=>c.id===a.slot):null;
    ensure(!a.slot||(slot?.openSlot&&ctx.shared&&!ctx.host),'이미 등록된 후보 자리입니다. 다른 자리를 선택해 주세요.');
    ensure(slot||s.candidates.length<rosterLimit,`후보는 선거당 ${rosterLimit}명까지 등록할 수 있습니다.`);
    const c=slot||baseCandidate(s),p=newPledge(a.pledge||{},s),need=requirements([...c.pledges,p]);
    ensure(need.cost<=s.settings.budget&&need.weeks<=s.settings.weeks,'전체 공약의 예산 또는 기간 한도를 확인해 주세요.');
    const fields={name:str(a.name,25,'후보 이름'),grade:str(a.grade,25,'모둠명',true),slogan:str(a.slogan,80,'슬로건',true),
      policy:integer(a.policy??1,0,2,'정책 기조'),ideology:integer(a.ideology??2,0,4,'정치 성향'),avatar:integer(a.avatar??0,0,2,'아바타')};
    Object.assign(c,fields,{party:partyFor(s,a.party),openSlot:false});
    c.pledges.push(p);
    if(!slot){s.candidates.push(c);s.nextNo++}
    if(ctx.shared&&!ctx.host){ctx.ownCandidateId=c.id;c.studentOwned=true;c.ownerKey=ctx.key||null}
  } else if(action==='propose') {
    ensure(allPledges(s).length<200,'이 수업에 등록할 수 있는 공약 수에 도달했습니다.');
    const p=newPledge(a,s),c=s.candidates.find(c=>c.id===a.candidate);
    ensure(!a.candidate||c,'후보 정보를 다시 확인해 주세요.');
    if(c){
      const need=requirements([...c.pledges,p]);
      ensure(need.cost<=s.settings.budget && need.weeks<=s.settings.weeks,'후보의 전체 공약이 예산 또는 임기를 넘습니다. 소요량을 줄이거나 학생 공동 제안으로 등록해 주세요.');
      c.pledges.push(p);
    }else s.community.push(p);
  } else if(action==='like'||action==='comment') {
    const p=allPledges(s).find(o=>o.p.id===a.id)?.p;
    ensure(p,'공약을 찾을 수 없습니다.');
    if(action==='like') {
      const old=ctx.shared ? ctx.liked.includes(p.id) : p.liked;
      p.likes=Math.max(0,p.likes+(old?-1:1));
      if(ctx.shared) {if(old)ctx.liked.splice(ctx.liked.indexOf(p.id),1);else ctx.liked.push(p.id)} else p.liked=!old;
    } else {
      ensure(p.comments.length<200,'이 공약의 댓글이 가득 찼습니다.');
      p.comments.push({id:uid(),author:ctx.alias||'나',text:str(a.text,200,'댓글')});
    }
  } else if(action==='vote'){
    ensure(canVote,'현재는 투표 기간이 아닙니다.');ensure(ctx.student,'학생 참여 코드로 입장해 투표해 주세요.');
    const keys={pledge:'pledgeVote',party:'partyVote',candidate:'vote'};
    ensure(Object.hasOwn(keys,a.kind)&&(a.kind!=='party'||s.settings.kind==='assembly'),'투표 종류를 확인해 주세요.');
    const v=ctx.shared?ctx.ballot:s,key=keys[a.kind];
    ensure(!v[key],'이미 투표한 항목입니다.');
    const choices=a.kind==='party'?partiesOf(s):a.kind==='pledge'?allPledges(s).map(o=>o.p.id):s.candidates.map(c=>c.id);
    ensure(choices.includes(a.id),'투표할 항목을 선택해 주세요.');
    const region=ctx.region||v.voteRegion||v.region||(s.settings.kind==='president'?a.region:s.settings.region);
    ensure(validArea(region),'투표할 모의 지역을 선택해 주세요.');v[key]=a.id;
    if(ctx.shared)v.region=region;else v.voteRegion=region;
  } else if(action==='openVote') {
    ensure(mutable && hasChoices(s),'투표할 후보, 공약 또는 모의 정당을 먼저 등록해 주세요.');s.phase='voting';
  } else if(action==='start'){
    ensure(canVote,'투표를 연 뒤 개표를 시작할 수 있습니다.');
    const ballots=ctx.shared?(ctx.classBallots||[]):s.vote||s.partyVote||s.pledgeVote?[{vote:s.vote,partyVote:s.partyVote,pledgeVote:s.pledgeVote,region:s.voteRegion||s.settings.region}]:[];
    const virtual=!ctx.shared||s.settings.countMode==='combined'?virtualTally(s):[];
    const size=countSize({ballots,virtual});
    ensure(Number.isSafeInteger(size),'학생과 가상 유권자의 합이 정확히 계산할 수 있는 정수 범위를 넘습니다.');
    ensure(size>0,'개표할 투표가 없습니다.');
    s.count={id:uid(),ballots,virtual,elapsed:0,since:Date.now(),speed:1,running:true,finished:false,winner:null,drawn:false};
    s.frozenForecast=forecast(s);
    s.count.forecasts=Object.fromEntries(districts(s).map(d=>[d.id,forecast(s,d.id)]));
    s.count.forecasts.all=s.frozenForecast;
  } else if(action==='pause'||action==='speed'){
    const e=s.count;ensure(e&&!e.finished,'진행 중인 개표가 없습니다.');
    e.elapsed=elapsedMs(e);e.since=Date.now();
    if(action==='pause')e.running=!e.running;else e.speed=[1,2,4].includes(Number(a.speed))?Number(a.speed):1;
  } else if(action==='draw'){
    const v=countView(s);ensure(s.settings.kind==='president'&&s.count?.finished&&!s.count.winner&&v.leaders.length>=2,'대통령 선거 최다 득표 동률일 때만 모의 국회 표결을 기록합니다.');
    const members=integer(a.members,1,1000,'재적 의원 수'),present=integer(a.present,1,members,'출석 의원 수');
    ensure(present>members/2,'재적 의원 과반수가 출석해야 합니다.');
    const results=v.leaders.map(id=>({id,n:integer(a.votes?.[id],0,present,'표결 득표수')})).sort((a,b)=>b.n-a.n);
    ensure(results.reduce((n,x)=>n+x.n,0)<=present&&results[0].n>results[1].n,'출석 인원 범위에서 최다 득표 후보가 한 명이 되도록 표결해 주세요.');
    s.count.winner=results[0].id;s.count.decision='assembly';s.count.decisionVotes={members,present,results};
  } else if(action==='reset'){
    ensure(!ctx.shared,'새 선거는 새 수업으로 개설해 주세요.');
    s.count=null;s.vote=null;s.pledgeVote=null;s.partyVote=null;s.voteRegion=null;s.plan=null;s.frozenForecast=null;
  } else throw new InputError('지원하지 않는 작업입니다.');
  if(['editCandidate','renameParty','candidate','addParty','bulkRoster'].includes(action))s.rosterRevision=(s.rosterRevision||0)+1;
}
