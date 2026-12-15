export const kinds={president:'대통령 선거',assembly:'국회의원 선거',local:'지방선거'};
export const areas=[
  ['seoul','서울','서울특별시'],['busan','부산','부산광역시'],['daegu','대구','대구광역시'],['incheon','인천','인천광역시'],
  ['jngj','전남광주','전남광주통합특별시'],['daejeon','대전','대전광역시'],['ulsan','울산','울산광역시'],['sejong','세종','세종특별자치시'],
  ['gyeonggi','경기','경기도'],['gangwon','강원','강원특별자치도'],['chungbuk','충북','충청북도'],['chungnam','충남','충청남도'],
  ['jeonbuk','전북','전북특별자치도'],['gyeongbuk','경북','경상북도'],['gyeongnam','경남','경상남도'],['jeju','제주','제주특별자치도']
];
export const areaName=(id,full=false)=>areas.find(a=>a[0]===id)?.[full?2:1]||'전국';
export const validArea=id=>areas.some(a=>a[0]===id);
export const scopeKey=(kind,area,office='head')=>kind==='president'?'president':kind+'-'+area+(kind==='local'?'-'+office:'');
export const officeName=(kind,office)=>kind==='president'?'대통령':kind==='assembly'?'지역구 국회의원':office==='council'?'지역구 시·도의원':'시·도지사';
export function titleFor(kind,area,office='head'){
  if(kind==='president')return '대한민국 대통령 선거';
  if(kind==='assembly')return areaName(area)+' 모의 갑 국회의원 선거';
  if(office==='council')return areaName(area)+' 모의 제1선거구 시·도의원 선거';
  return areaName(area,true)+(areaName(area,true).endsWith('도')?'지사':'장')+' 선거';
}
const profiles=[
  ['김민준','생활미래당','생활의 기본을 튼튼하게','1976-05-16',1,0,1],
  ['이서윤','내일경제당','배움에서 일자리까지','1979-09-12',0,2,3],
  ['박지호','푸른동행당','가까운 곳부터 시작하는 녹색 전환','1981-02-04',2,1,2]
];
const program={
  president:[
    [['지역 돌봄 지원 확대','food',80,6,'돌봄 공백이 큰 지역부터 돌봄센터 운영비를 지원합니다.'],['청년 주거비 부담 완화','food',110,8,'소득 기준에 따라 주거비를 지원하고 수혜 규모와 집행 결과를 공개합니다.'],['복지 신청 창구 통합','rules',30,4,'여러 복지 서비스의 신청 절차를 한곳에 모읍니다.']],
    [['지역 청년 일자리 교육','study',150,8,'지역 산업과 연계한 직무 교육과 실습 기회를 제공합니다.'],['소상공인 디지털 전환 지원','study',90,6,'소규모 점포에 디지털 주문·정산 교육과 장비를 지원합니다.'],['공공 학습 공간 확충','facility',70,5,'공공시설을 활용해 성인과 청소년이 함께 이용하는 학습 공간을 늘립니다.']],
    [['친환경 대중교통 확대','event',180,10,'지역 노선 수요를 조사하고 친환경 버스 전환을 지원합니다.'],['주민 참여 에너지 사업','event',75,6,'주민이 제안한 공공건물 에너지 절감 사업을 선정합니다.'],['생활권 보행 환경 개선','facility',85,5,'이동이 불편한 구간을 조사해 보행로와 안내 시설을 정비합니다.']]
  ],
  assembly:[
    [['지역 돌봄 지원 법안','food',65,7,'돌봄 공백을 줄이는 법안을 발의하고 필요한 사업 예산을 심의합니다.'],['교통약자 지원 예산 심의','food',80,6,'지역의 접근성 조사 결과를 바탕으로 이동 지원 예산을 심의합니다.'],['복지 신청 절차 간소화','rules',25,5,'중복 서류를 줄이는 절차 개선안을 법안에 담습니다.']],
    [['청년 직업 훈련 지원 법안','study',120,9,'직업 훈련에 대한 국가 지원 근거를 마련하고 지역 의견을 수렴합니다.'],['지역 창업 지원 예산 심의','study',95,7,'창업 지원 사업의 효과를 점검하고 예산 심의에 반영합니다.'],['평생교육 접근성 개선','facility',60,5,'공공 학습 공간 확충을 위한 법적 근거를 제안합니다.']],
    [['대중교통 접근성 개선 법안','event',135,8,'교통 소외 지역의 수요 조사를 의무화하는 법안을 발의합니다.'],['지역 에너지 절감 예산 심의','event',70,6,'공공건물 에너지 개선 예산의 타당성을 검토합니다.'],['보행 안전 기준 강화','facility',60,4,'교통약자 보행 시설의 안전 기준을 개선하는 법안을 발의합니다.']]
  ],
  local:[
    [['동네 돌봄센터 운영','food',50,5,'돌봄 수요를 조사해 공공시설에 돌봄센터를 운영합니다.'],['찾아가는 생활 복지 상담','food',35,4,'교통이 불편한 생활권에 순회 상담 창구를 마련합니다.'],['문화 공간 이용 지원','rules',25,4,'지역 문화시설의 이용료를 지원하고 접근성을 높입니다.']],
    [['지역 청년 일자리 센터','study',85,7,'지역 사업장과 구직자를 연계하는 일자리 센터를 운영합니다.'],['전통시장 온라인 판로 지원','study',55,5,'지역 상인에게 판매 교육과 공동 배송을 지원합니다.'],['공유 학습 공간 조성','facility',40,6,'유휴 공공시설에 주민 학습 공간을 마련합니다.']],
    [['저상버스 노선 확대','event',120,8,'지역 이동 수요가 큰 노선부터 저상버스를 늘립니다.'],['동네 공원 그늘길 조성','event',55,6,'더위에 취약한 생활권을 조사해 나무와 쉼터를 조성합니다.'],['횡단보도 안전시설 개선','facility',40,4,'주민 제보를 받아 보행 위험 구간의 시설을 개선합니다.']]
  ]
};
export function makeCandidates(kind,area,office){
  return profiles.map(([name,party,slogan,born,avatar,policy,ideology],i)=>({id:'c'+(i+1),no:i+1,name,party,slogan,born,grade:'',color:i,avatar,policy,ideology,
    pledges:program[kind][i].map(([title,group,cost,weeks,description],j)=>({
      id:'p'+i+j,title:kind==='local'&&office==='council'?title+' 조례안':title,group,cost,weeks,
      description:(kind==='president'?'':areaName(area)+' 지역 모의 사업입니다. ')+(kind==='local'&&office==='council'?'이 사업을 뒷받침하는 조례를 발의하고 예산안을 심의합니다. ': '')+description,
      goal:`${weeks}개월 안에 「${title}」 사업을 시작하고 결과를 공개`,funding:['reallocate','reallocate','revenue'][j],
      likes:[[32,21,15],[27,19,12],[34,18,14]][i][j],liked:false,comments:j===0?[{id:'comment'+i,author:'가상 유권자',text:['돌봄 지원이 어느 지역부터 시작되는지 궁금해요.','교육을 마친 뒤 일자리까지 이어지면 좋겠어요.','이동이 불편한 주민의 의견도 들어 주세요.'][i]}]:[]
    }))
  }));
}
export const rosterLimit=150;
export const partiesOf=s=>s.partyIds||[...new Set(s.candidates.map(c=>c.party).filter(Boolean))];
export const hasChoices=s=>s.candidates.length||s.community.length||(s.settings.kind==='assembly'&&partiesOf(s).length);
export const ownCandidate=s=>s.candidates.find(c=>c.id===s.room?.ownCandidateId);
// Older ballots use the original party name as their key. Renaming changes only its label.
export function partyName(s,id) {
  if (!id) return '무소속';
  return s.partyLabels?.find(p=>p.id===id)?.name || id;
}
export const policyNames=['공공 지원 중심','혼합형','시장 자율 중심'];
export const ideologyNames=['진보','중도진보','중도','중도보수','보수'];
export const IDEOLOGY_MID=2;
export function canChangePlatform(s) {
  return !s.count && (s.room ? s.phase==='proposals' : !(s.vote||s.pledgeVote||s.partyVote));
}
export function candidateSettings(s,c){
  return {name:c.name,party:c.party?partyName(s,c.party):'',policy:c.policy??1,ideology:c.ideology??2,openSlot:!!c.openSlot};
}
export const voteKinds=s=>s.settings.kind==='assembly'?[['candidate','지역구 후보'],['party','정당 투표'],['pledge','공약 투표']]:[['candidate','후보 투표'],['pledge','공약 투표']];
