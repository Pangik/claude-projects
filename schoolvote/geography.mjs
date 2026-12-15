import {areas,areaName,kinds,officeName} from './elections.mjs';
import {countView} from './model.mjs';
import {sources} from './data.mjs';
import {icon} from './icons.mjs';
import {e,fmt,pct,btn,panelTitle} from './views.mjs';
export const areaOptions=(current,all=false)=>(all?`<option value="all" ${current==='all'?'selected':''}>전국</option>`:'')+areas.map(([id,n,full])=>`<option value="${id}" ${id===current?'selected':''}>${full}</option>`).join('');
export const kindOptions=kind=>Object.entries(kinds).map(([id,n])=>`<option value="${id}" ${id===kind?'selected':''}>${n}</option>`).join('');
export const offices=office=>`<option value="head" ${office!=='council'?'selected':''}>시·도지사</option><option value="council" ${office==='council'?'selected':''}>지역구 시·도의원</option>`;
export function scopeBar(s){
  const {kind,region,office}=s.settings;
  const picker=!s.room||kind==='president';
  return `<section class="election-toolbar" aria-label="선거 유형과 지역"><div class="election-kinds" aria-label="선거 유형">${s.room?`<span class="class-kind">${icon('landmark',17)} ${kinds[kind]}</span>`:Object.entries(kinds).map(([k,n])=>btn(n,'kind','','kind-tab'+(k===kind?' active':''),`data-id="${k}" aria-pressed="${k===kind}"`)).join('')}</div><div class="scope-right">${kind==='local'?(s.room?`<span>${officeName(kind,office)}</span>`:`<select id="scope-office" aria-label="지방선거 선출 대상">${offices(office)}</select>`):''}
  <label class="area-picker">${icon('pin',16)}<span class="sr-only">지역 선택</span>${picker?`<select id="scope-region" aria-label="지역 선택">${areaOptions(kind==='president'?s.focus:region,kind==='president')}</select>`:e(areaName(region,true))}</label></div></section>`;
}
export function regionalTable(s,loadDistrict){
  const {kind,region,office}=s.settings,cv=countView(s);
  if(kind!=='president'){
    if(s.room)return '';
    return `<section class="panel roomy region-results">${panelTitle('pin',kind==='assembly'?'지역구별 모의 선거 결과':'지역별 지방선거 결과')}<details class="explain"><summary>16개 시·도 선거 현황 보기</summary><div class="district-index">${areas.map(([id,n])=>{const data=id===region?s:loadDistrict(kind,id,office),w=data?.candidates.find(c=>c.id===data?.count?.winner);return `<button data-act="regionJump" data-id="${id}"><b>${n}</b><span>${w?e(w.name)+' 당선':data?.count?.finished?'개표 완료':data?.count?'개표 중':'개표 전'}</span></button>`}).join('')}</div></details></section>`;
  }
  const vt=Object.fromEntries((s.count?.virtual||[]).map(d=>[d.id,d])),showT=s.turnout?.mode&&s.turnout.mode!=='all'&&s.count;
  return `<section class="panel roomy region-results">${panelTitle('pin','지역별 대통령 선거 결과')}<p class="muted">시·도별 후보 득표율을 비교하세요. 대통령 당선인은 전국 합계로 결정합니다.</p>
  <div class="table-scroll"><table><thead><tr><th>지역</th>${showT?'<th>투표율</th>':''}<th>후보 유효표</th>${s.candidates.map(c=>`<th>${e(c.name)}</th>`).join('')}</tr></thead><tbody>${areas.map(([id,n,full])=>{const v=cv?.regions?.[id],d=vt[id];return `<tr><th>${btn(n,'regionJump','','text-btn',`data-id="${id}" aria-label="${full} 결과 보기"`)}</th>${showT?`<td>${d?.electors?pct(d.n/d.electors*100)+'%':'–'}</td>`:''}<td>${fmt(v?.candidateN||0)}표</td>${s.candidates.map(c=>`<td>${v?.candidateN?pct(100*v.totals[c.id]/v.candidateN)+'%':'–'}</td>`).join('')}</tr>`}).join('')}</tbody></table></div>
  <small class="help">가상 유권자는 ${s.electorate?.basis==='equal'?'16개 시·도에 균등 배정했습니다':'실제 시·도별 선거인 수 비율(2026.5.22 확정)로 배정했습니다'}. 교사 관리에서 지역별 인원·성향·투표율을 조정할 수 있습니다. 지역 구분은 2026년 7월 출범한 전남광주통합특별시를 반영했습니다. <a href="${sources.electors.url}" target="_blank" rel="noopener">${sources.electors.label}</a></small></section>`;
}
