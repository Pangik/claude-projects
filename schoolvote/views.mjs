import {areaName,canChangePlatform,ownCandidate,voteKinds,partiesOf,partyName,kinds} from './elections.mjs';
import {groups,fields,groupOf,colors,allPledges,requirements,forecast,displayForecast,weightsFor,regionPopulation,largestRemainder,countSize,countView,implement,tally,fundingTypes,wastedVotes,electorsOf,districts} from './model.mjs';
import {timeline} from './schedule.mjs';
import {icon} from './icons.mjs';
export const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmt=v=>Number(v||0).toLocaleString('ko-KR',{maximumFractionDigits:1});
export const btn=(label,act,ico='',kind='btn',extra='')=>`<button type="button" class="${kind}" data-act="${act}" ${extra}>${ico?icon(ico,17):''}${label}</button>`;
export const colorOf=c=>colors[c.color%colors.length];
export function partyColor(s,id,index){
  const member=s.candidates.find(c=>c.party===id);
  return member?colorOf(member):colors[index%colors.length];
}
export const theme=c=>`--accent:${colorOf(c).ink};--tint:${colorOf(c).tint};--deep:${colorOf(c).deep}`;
export const tag=id=>{const g=groupOf(id);return `<span class="category" style="--tag-bg:${g.tint}">${e(g.name)}</span>`};
export const phase=s=>s.count ? (s.count.finished?'개표 완료':s.count.running?'개표 진행 중':'개표 일시정지') : s.room ? (s.phase==='proposals'?'공약 제안 중':'수업 투표 중') : '모의 선거 진행 중';
export const pct=n=>Number(n||0).toFixed(1);
export const mutable=s=>!s.count&&(!s.room||s.phase==='proposals');
export const admin=s=>!s.room||s.room.host;
export const navs=[['home','대시보드','grid'],['pledges','후보·공약','users'],['live','개표 방송','radio'],['plan','공약 이행','flag'],['learn','개념 활동','study']];
export function header(s,page){
  return `<div class="header-wrap"><a class="brand" href="#home" aria-label="SchoolVote 대시보드"><img src="./assets/logo.svg" alt="">School<span>Vote</span></a>
  <nav aria-label="주 메뉴">${navs.map(([id,title,i])=>`<a href="#${id}" ${page===id?'aria-current="page"':''}>${icon(i,17)}${title}</a>`).join('')}</nav>
  <div class="head-actions">${admin(s)?`<a class="btn small teacher-launch" href="#teacher" ${page==='teacher'?'aria-current="page"':''}>${icon('sliders',16)}교사 관리</a>`:''}${btn(s.room?(s.room.host?'수업 정보':'내 수업'):'수업 입장','class','school','btn small header-class')}
  ${admin(s)?btn('','settings','settings','icon-btn','aria-label="선거 설정" title="선거 설정"'):''}</div></div>`;
}
const titles={home:'대시보드',pledges:'후보와 공약',live:'개표 방송',plan:'공약 이행 시뮬레이션',learn:'정치 개념 활동'};
export const pageTitle=(s,page,desc,acts='')=>`<div class="page-intro"><div><span class="page-context">${icon('school',15)} ${e(s.settings.title)}</span><h1>${titles[page]}</h1><p>${desc}</p></div><div class="actions">${acts}</div></div>`;
export const panelTitle=(i,t,act='')=>`<div class="panel-head"><h2><span class="title-icon">${icon(i,19)}</span>${t}</h2>${act}</div>`;
export const avatar=(c,cls='avatar')=>`<div class="${cls}" style="${theme(c)}"><img src="./assets/student-${Number(c.avatar)%3}.svg" alt=""></div>`;
export const empty=(i,title,desc,action='')=>`<div class="empty"><span>${icon(i,28)}</span><h3>${title}</h3><p>${desc}</p>${action}</div>`;
export function candidateCard(s,c){
  const first=c.pledges[0],likes=tally(c.pledges,p=>p.likes),comments=tally(c.pledges,p=>p.comments.length);
  return `<article class="candidate-card" style="${theme(c)}"><div class="candidate-cover">
    <div class="cover-orbit"></div><div class="candidate-id"><span class="ticket">기호 ${c.no}번</span><h3>${e(c.name)}</h3><small>${e(partyName(s,c.party))}</small></div>
    <img class="portrait" src="./assets/student-${Number(c.avatar)%3}.svg" alt=""></div>
    <div class="candidate-body">${first?tag(first.group):'<span class="muted">공약 등록 전</span>'}<h4>${e(first?.title||c.slogan||'첫 공약을 기다리고 있어요')}</h4>
    <div class="card-foot"><span title="공약 공감 수">${icon('heart',15)} ${fmt(likes)}</span><span title="응원 댓글 수">${icon('message',15)} ${fmt(comments)}</span>
    ${btn('공약 '+c.pledges.length+'개 보기','detail','','text-btn',`data-id="${e(c.id)}" aria-label="${e(c.name)} 공약 보기"`)}</div></div></article>`;
}
function donut(candidates,shares,num,label){
  const exact=fmt(num),value=exact.length>11?new Intl.NumberFormat('ko-KR',{notation:'compact',maximumFractionDigits:1}).format(num):exact;
  let off=0;const rings=candidates.map((c,i)=>{const percent=shares[i],dash=Math.max(0,percent-(candidates.length>1?Math.min(.75,percent*.12):0)),from=off;off+=percent;
    return dash ? `<circle cx="82" cy="82" r="65" fill="none" pathLength="100" stroke="${colorOf(c).ink}" stroke-width="20" stroke-dasharray="${dash} ${100-dash}" stroke-dashoffset="${-from}" transform="rotate(-90 82 82)"/>`:''}).join('');
  return `<div class="donut${exact.length>6?' dense-number':''}" style="--number-fit:${Math.min(21,Math.floor(146/value.length))}px" title="${label} ${exact}명" aria-label="후보별 비율 · ${label} ${exact}명"><svg viewBox="0 0 164 164" aria-hidden="true"><circle cx="82" cy="82" r="65" fill="none" stroke="#eff0f4" stroke-width="20"/>${rings}</svg><div class="donut-mid"><b>${value}<small>명</small></b><span>${label}</span></div></div>`;
}
export function forecastPanel(s){
  const shares=displayForecast(s);
  return `<section class="panel chart-panel">${panelTitle('pie','예상 득표율','<span class="live-badge"><i></i> '+(s.count?'개표 전 예측':'실시간 예측')+'</span>')}
  ${s.candidates.length?`<div class="forecast-content">${donut(s.candidates,shares,regionPopulation(s,s.focus),'가상 유권자')}<div class="legend">${s.candidates.map((c,i)=>`<div><i style="background:${colorOf(c).ink}"></i><span class="legend-no">기호 ${c.no}</span><b>${e(c.name)}</b><strong>${pct(shares[i])}<small>%</small></strong></div>`).join('')}</div></div>`:empty('pie','아직 등록된 후보가 없어요','후보를 등록하면 예상 득표율을 볼 수 있어요.')}
  </section>`;
}
export function interestPanel(s){
  const edit=admin(s)&&!s.count,w=weightsFor(s,s.focus);
  return `<section class="panel interest-panel">${panelTitle('sliders','유권자 관심사',btn(edit?'조정하기':'구성 보기','interests','sliders','quiet-btn'))}
  <div class="interests">${groups.map((g,i)=>`<div class="interest-row"><span class="interest-symbol" style="background:${g.tint};color:${['#8562bf','#68964a','#578eaf'][i]}">${icon(g.icon,17)}</span><b>${g.name}</b><div class="track"><i style="width:${w[i]}%;background:${g.color}"></i></div><strong>${w[i]}<small>%</small></strong></div>`).join('')}</div></section>`;
}
export const candidateActions=s=>btn('공약 비교표','compare','compare','btn small')+(canChangePlatform(s)&&!ownCandidate(s)?btn('후보 등록','candidate','plus','btn primary small'):'');
export const headRow=(t,n,acts='')=>`<div class="section-head"><h2>${t} ${n===null?'':`<span class="number-pill">${n}</span>`}</h2><div class="actions">${acts}</div></div>`;
function studentActivities(s){
  const c=ownCandidate(s),draft=mutable(s),done=!!s.count;
  const card=(action,id,ico,title,desc,tone)=>`<button type="button" class="student-action ${tone}" data-act="${action}" data-id="${e(id)}"><span class="activity-icon">${icon(ico,23)}</span><span><strong>${title}</strong><small>${e(desc)}</small></span></button>`;
  return `<section class="student-activities" aria-label="내 선거 활동"><div class="student-section-title"><h2>내 선거 활동</h2><span>${e(s.room.alias)} · ${areaName(s.room.region)} 모의 유권자</span></div><div class="student-action-grid">
    ${c?card('myCampaign',c.id,'users','내 후보 관리','기호 '+c.no+'번 · '+c.name,'run'):draft?card('candidate','','users','후보로 출마하기','내 이름과 대표 공약으로 후보 등록','run'):card('goto-pledges','','users','후보 살펴보기','우리 반 후보와 대표 공약 보기','run')}
    ${card(draft?'propose':'compare',c?.id||'','edit',draft?(c?'내 공약 작성':'공약 작성하기'):'공약 비교하기',draft?(c?'내 후보의 공약에 실행 계획 추가':'정책 아이디어와 필요한 예산 제안'):'후보별 정책과 예산 비교','write')}
    ${card(done?'goto-live':'vote','','vote',done?'개표 결과 보기':'내 투표용지',done?'득표수와 당선 결과 확인':draft?'투표가 열리면 직접 한 표 행사':s.vote?'제출 현황과 남은 투표 확인':'후보와 공약을 선택해 한 표 행사','cast')}
    </div></section>`;
}
export function home(s){
  const ps=allPledges(s),student=s.room&&!s.room.host;
  return `<section class="hero"><div class="hero-decoration" aria-hidden="true"></div><div class="hero-grid" aria-hidden="true"></div>
    <div class="hero-copy"><span class="status-pill"><i></i>${phase(s)}</span><h1>${e(s.settings.title)}</h1><p>${student?'우리 반 선거에서 후보로 출마하고, 유권자로 한 표를 행사하세요.':'직접 공약을 제안하고, 지역별 표심과 개표 결과를 비교해 보세요.'}</p>
    ${student?`<span class="student-hero-note">${icon('school',16)} 학생 참여 화면</span>`:`<div class="hero-buttons">${mutable(s)?btn('공약 제안하기','propose','plus','btn primary'):btn('공약 살펴보기','goto-pledges','list','btn primary')}${s.count?btn('개표 방송 보기','goto-live','radio','btn hero-secondary'):btn('직접 투표하기','vote','vote','btn hero-secondary')}</div>`}</div>
    <div class="hero-art" aria-hidden="true"><span class="orbit orbit-a"></span><span class="orbit orbit-b"></span><span class="art-spark sp1">✦</span><span class="art-spark sp2">✦</span><img src="./assets/ballot.svg" alt="" fetchpriority="high"></div></section>
    ${student?studentActivities(s):''}${s.room?roomStrip(s):''}${timeline(s)}<div class="overview-head"><h2>선거 한눈에 보기</h2><span>${icon('users',15)} 후보 ${s.candidates.length}명 <i></i> 공약 ${ps.length}개</span></div>
    <div class="overview-grid">${forecastPanel(s)}${interestPanel(s)}</div>

    <section>${headRow('후보자 공약',s.candidates.length,candidateActions(s))}
    ${s.candidates.length?`<div class="candidate-grid">${s.candidates.map(c=>candidateCard(s,c)).join('')}</div>`:empty('users','첫 후보를 등록해 보세요','모의 정당이나 무소속으로 출마하고 대표 공약을 등록할 수 있어요.',mutable(s)?btn('후보 등록','candidate','plus','btn primary'):'')}</section>
    ${s.community.length?`<section>${headRow('학생 공동 제안',s.community.length)}<div class="policy-list">${s.community.map(p=>policyCard(p,null)).join('')}</div></section>`:''}`;
}
function roomStrip(s){const r=s.room;return `<div class="room-strip">${icon('school',21)}<b>우리 반 참여 현황</b><span>입장 ${r.joined} / ${r.capacity}명</span><span>투표 참여 ${r.voted}명</span>${r.host?btn(s.phase==='proposals'?'투표 열기':'교사 관리',s.phase==='proposals'?'openVote':'goto-teacher','','text-btn'):''}</div>`;}
export function policyCard(p,c,rank){
  const fund=fundingTypes.find(([v])=>v===p.funding)?.[1];
  return `<article class="policy-card"> <div class="policy-top">${tag(p.group)}<small>${rank?rank+'순위 · ':''}${c?e(c.name)+' 후보':'학생 공동 제안'}</small></div>
    <h3>${e(p.title)}</h3>${p.goal?`<p class="pledge-goal"><b>목표</b> ${e(p.goal)}</p>`:''}${p.description?`<p>${e(p.description)}</p>`:''}${fund?`<p class="pledge-fund"><b>재원</b> ${e(fund)}${p.fundingNote?' · '+e(p.fundingNote):''}</p>`:''}
    <div class="policy-meta"><span>${icon('purse',15)} ${fmt(p.cost)}억 원</span><span>${icon('clock',15)} ${p.weeks}개월</span></div>
    <div class="policy-foot">${btn(fmt(p.likes),'like','heart','engage'+(p.liked?' liked':''),`data-id="${e(p.id)}" aria-label="${e(p.title)} 공감 ${p.likes}개" aria-pressed="${!!p.liked}"`)}
    ${btn('응원 댓글 '+p.comments.length,'comments','message','engage',`data-id="${e(p.id)}"`)}</div></article>`;
}
export function pledges(s,ui){
  const list=allPledges(s).filter(({p,c})=>(ui.field==='all'||p.group===ui.field)&&(!ui.query||(p.title+' '+p.description+' '+(c?.name||'학생 공동 제안')).includes(ui.query)));
  return pageTitle(s,'pledges','후보 공약과 학생 공동 제안을 비교하고, 마음에 드는 공약에 응원을 남겨 보세요.',mutable(s)?btn('공약 제안하기','propose','plus','btn primary'):'')+
    `<section>${headRow('후보자',s.candidates.length,candidateActions(s))}<div class="candidate-grid">${s.candidates.map(c=>candidateCard(s,c)).join('')}</div></section>
    <section>${headRow('전체 공약',allPledges(s).length)}<div class="filter-row"><div class="chips">${[{id:'all',name:'전체'},...fields].map(g=>btn(g.name,'filter','','chip'+(ui.field===g.id?' selected':''),`data-id="${g.id}" aria-pressed="${ui.field===g.id}"`)).join('')}</div><label class="search">${icon('search',16)}<input id="search" aria-label="공약 검색" placeholder="공약 검색" value="${e(ui.query)}"></label></div>
    <div class="policy-list" id="filtered-policies">${list.map(({p,c})=>policyCard(p,c)).join('')||empty('file','표시할 공약이 없어요','다른 분야를 선택하거나 새 공약을 제안해 보세요.')}</div></section>`;
}
function resultRows(items,total,breakdown=false){
  const sorted=[...items].sort((a,b)=>b.v-a.v || a.no-b.no);
  return sorted.map(it=>{const share=total?it.v/total*100:0;return `<div class="result-row"><div class="result-label"><b>${e(it.name)}</b><span>${fmt(it.v)}표 <strong>${pct(share)}%</strong></span></div>${breakdown?`<small class="vote-breakdown">학생 ${fmt(it.v-(it.sim||0))}표 · 모의 ${fmt(it.sim||0)}표</small>`:''}<div class="track"><i style="width:${share}%;background:${it.color}"></i></div></div>`}).join('');
}
export function live(s,ui){
  const c=s.count,global=countView(s),v=global&&s.focus&&s.focus!=='all'?global.regions[s.focus]||global:global,share=displayForecast(s),pol=ui.liveKind==='pledge',party=ui.liveKind==='party';
  const headline=c?.finished?(c.winner?s.candidates.find(o=>o.id===c.winner)?.name+' 후보 당선':c.decision==='threshold'?'단독 후보 당선 기준 미충족':global.leaders.length>1?'최다 득표 동률':'투표 개표 완료'):c?(c.running?'투표함을 열고 있습니다':'개표를 잠시 멈췄습니다'):'개표를 기다리고 있어요';
  const title=c?c.finished?'개표 완료':c.running?'실시간 개표 중':'개표 일시정지':'개표 대기';
  let controls='';
  if(!c && admin(s)) controls=s.room&&s.phase==='proposals'?btn('투표 열기','openVote','vote','btn light'):btn('개표 시작','start','play','btn light');
  if(c&&!c.finished&&admin(s)) controls=btn(c.running?'일시정지':'개표 재개','pause',c.running?'pause':'play','btn light')+`<select class="speed" id="speed" aria-label="개표 속도">${[1,2,4].map(n=>`<option value="${n}" ${n===c.speed?'selected':''}>${n}배속</option>`).join('')}</select>`;
  if(c?.finished) controls=c.winner||!global.leaders.length||c.decision==='threshold'?btn('이행 시뮬레이션','goto-plan','flag','btn light'):admin(s)?btn('모의 국회 표결','draw','vote','btn light'):'';
  const entries=party?partiesOf(s).map((p,i)=>({name:partyName(s,p),v:v?.partyTotals[p]||0,sim:v?.virtualParties?.[p]||0,no:i,color:partyColor(s,p,i).ink})):pol?allPledges(s).map(({p,c},i)=>({name:p.title,v:v?.pledgeTotals[p.id]||0,no:i,color:c?colorOf(c).ink:'#a38bd9'})):s.candidates.map(c=>({name:'기호 '+c.no+' · '+c.name,v:v?.totals[c.id]||0,sim:v?.virtualCandidates?.[c.id]||0,no:c.no,color:colorOf(c).ink}));
  const total=c?(v.candidateN||0):0;
  const electors=c?electorsOf(c):0,turnoutOn=s.turnout?.mode&&s.turnout.mode!=='all';
  const w=c?.finished&&c.winner&&!party&&!pol?wastedVotes(s,global,c.winner):null;
  const extra=(turnoutOn&&c&&electors?`<div class="metric-line">가상 유권자 투표율 <b>${pct(tally(c.virtual||[],d=>d.n)/electors*100)}% · 기권 ${fmt(electors-tally(c.virtual||[],d=>d.n))}명</b></div>`:'')
    +(w?`<div class="metric-line">사표(낙선 후보 득표) <b>${fmt(w.wasted)}표 · ${pct(w.rate)}%</b></div><div class="metric-line">당선인 득표율 <b>${pct(w.winnerShare)}% ${w.majority?'(과반)':'(과반 미달)'}</b></div>`:'');
  return pageTitle(s,'live',s.room?(s.settings.countMode==='combined'?'학생표와 모의 유권자 표를 합산해 당선인을 정합니다. 공약 투표는 학생이 직접 낸 표로 집계합니다.':'우리 반에서 제출한 실제 표를 집계하고 후보와 공약별 결과를 비교하세요.'):'가상 유권자의 투표와 내가 제출한 표를 모아 개표합니다.',!s.room&&c?.finished?btn('새 모의 투표','reset','reset'):'')+
    `<section class="broadcast"><div><span class="onair"><i></i> ${title}</span><h2>${e(headline)}</h2><p>${s.settings.kind==='president'?'전국 합산':areaName(s.settings.region)+' 지역'} · ${c?fmt(global.done)+' / '+fmt(countSize(c))+'명 개표'+(s.room&&s.settings.countMode==='combined'?' (학생 '+fmt(global.done-(global.virtualN||0))+'명 · 모의 '+fmt(global.virtualN)+'명)':''):s.room?fmt(s.room.voted)+'명 투표 참여':'가상 유권자 '+fmt(s.settings.voters)+'명'}${c&&turnoutOn&&electors?' · 선거인 '+fmt(electors)+'명 중 투표 '+fmt(tally(c.virtual||[],d=>d.n))+'명':''}</p><div class="actions">${controls}</div></div><div class="broadcast-meter"><b>${pct(global?.ratio||0)}<small>%</small></b><span>개표율</span><div class="track"><i style="width:${global?.ratio||0}%"></i></div></div></section>
    ${c?.finished&&global.leaders.length>1?`<div class="notice">${icon('info')} ${c.decision==='age'?'최다 득표가 같아 가상 후보 생년월일을 기준으로 연장자가 당선되었습니다.':c.decision==='assembly'?'모의 국회 표결로 대통령 당선인을 결정했습니다.':'대통령 최다 득표가 같습니다. 모의 국회 공개 표결 후 결과를 입력하세요.'}</div>`:''}
    ${c?.decision==='threshold'?'<div class="notice">단독 대통령 후보는 선거권자 총수의 3분의 1 이상을 득표해야 당선됩니다.</div>':''}
    <div class="analysis-grid"><section class="panel roomy">${panelTitle('chart',areaName(s.focus)+' 득표 현황')}<div class="seg">${voteKinds(s).map(([k,n])=>btn(n,'liveKind','','seg-btn'+(ui.liveKind===k?' on':''),`data-id="${k}"`)).join('')}</div>
    ${entries.length?resultRows(entries,party?v?.partyN:pol?v?.policyN:total,!!(s.room&&s.settings.countMode==='combined'&&!pol)):empty('vote','등록된 항목이 없어요','공약 제안 단계에서 후보나 공약을 등록해 주세요.')}</section>
    <section class="panel roomy">${panelTitle('pie','예측과 실제 득표율')}<p class="muted">${areaName(s.focus)} 관심사 모형의 예측값과 개표된 후보 표를 비교합니다.</p><div class="table-scroll"><table><thead><tr><th>후보</th><th>예측</th><th>실제</th><th>차이</th></tr></thead><tbody>${s.candidates.map((ca,i)=>{const actual=total?(v.totals[ca.id]||0)/total*100:0;const d=actual-share[i];return `<tr><th>${e(ca.name)}</th><td>${pct(share[i])}%</td><td>${total?pct(actual)+'%':'–'}</td><td>${total?(d>=0?'+':'')+pct(d)+'%p':'–'}</td></tr>`}).join('')}</tbody></table></div>${s.room?`<div class="metric-line">우리 반 투표 참여율 <b>${pct(100*s.room.voted/s.room.capacity)}%</b></div>`:''}${extra}${btn('선거 제도 비교하기','goto-learn','study','btn small')}</section></div>`;
}
