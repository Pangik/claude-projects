// 국회의원 비례대표 의석 배분 계산기 (공직선거법 제189조의 준연동형 방식)
// 연동배분의석수 = [(국회의원정수 − 의석할당정당이 아닌 쪽의 지역구 당선인 수) × 득표비율 − 해당 정당 지역구 당선인 수] ÷ 2
//  · 소수점 첫째 자리에서 반올림, 1 미만이면 0
//  · 합계가 비례대표 정수보다 적으면 남은 의석을 득표비율로 나눔(잔여배분의석)
//  · 합계가 비례대표 정수보다 많으면 비례대표 정수를 연동배분의석수 비율로 나눔(조정의석)
//  · 정수 부분을 먼저 배분하고 남은 의석은 소수점 이하가 큰 순서로 1석씩
function hare(values,seats){
  const sum=values.reduce((a,b)=>a+b,0);
  if(!sum||seats<=0)return values.map(()=>0);
  const exact=values.map(v=>v*seats/sum),out=exact.map(Math.floor);
  let rest=seats-out.reduce((a,b)=>a+b,0);
  exact.map((v,i)=>({i,r:v-out[i]})).sort((a,b)=>b.r-a.r||a.i-b.i).forEach(({i})=>{if(rest>0){out[i]++;rest--}});
  return out;
}
export function allocate({parties,total=300,pr=46,threshold='none',others=0}){
  const votes=parties.reduce((n,p)=>n+(Number(p.votes)||0),0);
  const rows=parties.map(p=>{
    const v=Number(p.votes)||0,d=Number(p.district)||0,share=votes?v/votes*100:0;
    const qualified=v>0&&(threshold==='none'||share>=3||d>=5);
    return {...p,votes:v,district:d,share,qualified};
  });
  const q=rows.filter(r=>r.qualified),qVotes=q.reduce((n,r)=>n+r.votes,0);
  const nonQualDistrict=(Number(others)||0)+rows.filter(r=>!r.qualified).reduce((n,r)=>n+r.district,0);
  const base=total-nonQualDistrict;
  for(const r of rows){
    r.ratio=r.qualified&&qVotes?r.votes/qVotes:0;
    r.raw=r.qualified?(base*r.ratio-r.district)/2:0;
    r.linked=r.raw<1?0:Math.round(r.raw);
  }
  const linkedSum=rows.reduce((n,r)=>n+r.linked,0);
  let mode='exact';
  if(linkedSum<pr){
    mode='residual';
    const extra=hare(rows.map(r=>r.ratio),pr-linkedSum);
    rows.forEach((r,i)=>{r.extra=extra[i];r.pr=r.linked+extra[i]});
  }else if(linkedSum>pr){
    mode='adjust';
    const adj=hare(rows.map(r=>r.linked),pr);
    rows.forEach((r,i)=>{r.extra=adj[i]-r.linked;r.pr=adj[i]});
  }else rows.forEach(r=>{r.extra=0;r.pr=r.linked});
  // 비교: 병립형(비례대표 의석을 득표비율로만 나눔)
  const parallel=hare(rows.map(r=>r.ratio),pr);
  rows.forEach((r,i)=>{r.parallel=parallel[i];r.seats=r.district+r.pr;r.parallelSeats=r.district+parallel[i];
    r.seatShare=r.seats/total*100;});
  return {rows,votes,base,nonQualDistrict,linkedSum,mode,total,pr};
}
export const exampleParties=()=>[
  {name:'가 정당',votes:400,district:150},{name:'나 정당',votes:350,district:90},
  {name:'다 정당',votes:150,district:5},{name:'라 정당',votes:60,district:0},{name:'마 정당',votes:25,district:0},{name:'바 정당',votes:15,district:0}
];
