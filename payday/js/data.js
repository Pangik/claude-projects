// 월급날 서바이벌 — 게임에 쓰는 기준값과 카드
// 법·통계로 정해진 값은 SOURCES에 출처를 적었고, 그 밖의 금액(카드 속 물건값 등)은 '게임 예시 금액'입니다.

/* ---------- 2026년 공식 기준값 ---------- */
export const LAW = {
  minWage: [10320, 10700, 10700],      // 1년차 2026년, 2년차 2027년 최저임금(고시). 3년차는 아직 정해지지 않아 2027년 값을 그대로 씀
  pensionNps: 0.0475,                  // 국민연금 9.5% 중 근로자 절반
  pensionGov: 0.09,                    // 공무원연금 기여금 9%
  health: 0.03595,                     // 건강보험 7.19% 중 근로자 절반
  ltcOfHealth: 0.9448 / 7.19,          // 장기요양보험료 = 건강보험료 × (0.9448 ÷ 7.19) ≈ 13.14%
  employ: 0.009,                       // 고용보험(실업급여) 근로자 0.9%
  localTax: 0.1,                       // 지방소득세 = 소득세의 10%
  interestTax: 0.154,                  // 이자·배당소득세 14% + 지방소득세 1.4%
  otherIncomeTax: 0.22,                // 기타소득(상금) 원천징수 20% + 지방 2%
  bizIncomeTax: 0.033,                 // 사업소득(프리랜서 부업) 원천징수 3% + 지방 0.3%
  carAcqTax: 0.07,                     // 비영업용 승용차 취득세 7%
};

// 시작 금리(연). 교사가 기준금리를 바꾸면 함께 움직입니다.
export const START_RATES = {
  base: 3.25,      // 한국은행 기준금리(2026.11.26)
  deposit: 3.56,   // 예금은행 순수저축성예금 신규취급 평균(2026년 10월)
  credit: 6.43,    // 예금은행 일반신용대출 신규취급 평균(2026년 10월)
  student: 1.7,    // 한국장학재단 학자금대출(2026)
};

// 1인 가구 월평균 소비지출 168만 9천 원(2025 통계로 보는 1인 가구)과 항목 비중으로 나눈 생활비
export const LIVING = {
  total: 1689000,
  must: [
    { key: 'house', label: '주거·수도·광열', amt: 311000 },   // 18.4%
    { key: 'food', label: '식료품', amt: 230000 },            // 13.6%
    { key: 'move', label: '교통', amt: 179000 },              // 10.6%
  ],
  // 나머지(음식·숙박 18.2% 포함)는 선택 소비: 969,000원
  choice: 969000,
};
export const SPEND_LEVELS = [
  { key: 'save', label: '아껴 쓰기', icon: '🥗', ratio: 0.5, sat: -6, desc: '외식·쇼핑을 확 줄여요' },
  { key: 'normal', label: '보통', icon: '🙂', ratio: 1, sat: 1, desc: '1인 가구 평균만큼 써요' },
  { key: 'enjoy', label: '즐기기', icon: '🎉', ratio: 1.5, sat: 6, desc: '먹고 싶은 것, 하고 싶은 것!' },
];

/* ---------- 직업 ---------- */
// base: 연차별 월 기본급(봉급). taxfree: 비과세 수당. allow: 과세 수당. holiday: 설·추석 명절휴가비(기본급의 60%)
export const JOBS = {
  gov: {
    name: '행정직 공무원', sub: '9급 1호봉', icon: '🏛️', color: '#7c9cf5',
    base: [2133000, 2147600, 2168000], taxfree: [{ label: '정액급식비', amt: 160000 }], allow: [],
    holiday: true, pension: 'gov', employ: false,
    traits: ['월급이 매달 거의 같아요', '경기가 나빠져도 월급은 그대로', '설·추석에 명절휴가비(봉급의 60%)', '겸직 제한: 부업을 하기 어려워요'],
  },
  fire: {
    name: '소방관', sub: '소방사 1호봉', icon: '🚒', color: '#f28b82',
    base: [2133000, 2155600, 2187500], taxfree: [{ label: '정액급식비', amt: 160000 }], allow: [{ label: '위험근무수당', amt: 80000 }],
    holiday: true, pension: 'gov', employ: false,
    variable: { kind: 'shift', label: '야간·휴일 교대근무 수당', min: 100000, max: 250000 },
    traits: ['교대근무라 매달 수당이 달라져요', '설·추석에 명절휴가비(봉급의 60%)', '출동 중 다칠 위험이 있어요', '겸직 제한: 부업을 하기 어려워요'],
  },
  social: {
    name: '사회복지사', sub: '복지관 1호봉', icon: '🤝', color: '#81c995',
    base: [2281800, 2324300, 2366500], taxfree: [], allow: [],
    holiday: true, pension: 'nps', employ: true,
    variable: { kind: 'ot', label: '시간외근무수당', hours: [0, 8] },
    traits: ['정부 인건비 가이드라인대로 매년 호봉이 올라요', '행사·야근이 있으면 시간외수당(1.5배)', '설·추석에 명절휴가비(기본급의 60%)', '부업이 가능해요'],
  },
  factory: {
    name: '생산직 사원', sub: '제조업 교대근무', icon: '🏭', color: '#fbbc6b',
    wage: true, taxfree: [], allow: [],
    holiday: false, pension: 'nps', employ: true,
    variable: { kind: 'econ', label: '연장·야간근로 수당', hours: { boom: [24, 32], normal: [12, 20], slump: [0, 6] } },
    traits: ['기본급은 최저임금(2년차에 인상)', '경기가 좋으면 잔업이 늘어 수입 증가', '경기가 나빠지면 잔업이 확 줄어요', '명절상여는 회사마다 달라 게임에선 없어요'],
  },
};
export const JOB_KEYS = Object.keys(JOBS);

// 명절휴가비 달(설=2월, 추석=9월로 단순화)
export const HOLIDAY_MONTHS = { 2: '설', 9: '추석' };

/* ---------- 투자 상품(가상) ---------- */
export const FUNDS = {
  kr: { name: '국내 주식형 펀드', icon: '🇰🇷', taxNote: '국내 주식 매매차익은 세금이 없어요', taxed: false },
  us: { name: '해외 주식형 펀드', icon: '🌎', taxNote: '이익의 15.4%를 세금으로 떼요', taxed: true },
  bond: { name: '채권형 펀드', icon: '📜', taxNote: '이익의 15.4%를 세금으로 떼요', taxed: true },
};
export const FUND_START = 10000;

// 시장 분위기별 한 달 수익률 범위(%) — 게임 설정값
export const MOODS = {
  rally: { label: '급등', icon: '🚀', kr: [6, 12], us: [5, 10] },
  bull: { label: '강세', icon: '📈', kr: [2, 6], us: [2, 5] },
  flat: { label: '보합', icon: '➖', kr: [-2, 2.5], us: [-2, 2.5] },
  bear: { label: '약세', icon: '📉', kr: [-6, -2], us: [-5, -2] },
  crash: { label: '폭락', icon: '💥', kr: [-15, -8], us: [-12, -6] },
};
export const ECON = { boom: '호황', normal: '보통', slump: '침체' };

/* ---------- 돌발 카드 ---------- */
// options: cash(+/-), sat(+/-), inst{monthly,months,label}, fixed(월 고정지출 변화), pending{after,cash,label}, flag, tax{kind,gross}
// jobs: 이 직업에만 나옴 / notJobs: 이 직업엔 안 나옴 / months: 이 달에만 / weight: 뽑힐 확률 가중치
export const CARDS = [
  { id: 'phone', cat: '소비', icon: '📱', title: '새 스마트폰 출시!', text: '친구들이 다 바꿨대요. 최신 폰 가격은 135만 원.',
    options: [
      { label: '일시불로 산다', cash: -1350000, sat: 10 },
      { label: '24개월 무이자 할부', inst: { monthly: 56250, months: 24, label: '스마트폰 할부' }, sat: 10 },
      { label: '지금 폰을 계속 쓴다', sat: -3 }] },
  { id: 'wedding', cat: '관계', icon: '💒', title: '친구 결혼식', text: '고등학교 때 단짝이 결혼한대요.',
    options: [
      { label: '참석하고 축의금 10만 원', cash: -100000, sat: 4 },
      { label: '참석하고 축의금 5만 원', cash: -50000, sat: 1 },
      { label: '바빠서 못 간다고 한다', sat: -5 }] },
  { id: 'cold', cat: '건강', icon: '🤧', title: '감기 몸살', text: '목이 붓고 열이 나요. 병원에 가면 건강보험 덕분에 진료비·약값은 2만 원 정도.',
    options: [
      { label: '병원에 간다', cash: -20000, med: true, sat: 0 },
      { label: '참고 출근한다', sat: -6 }] },
  { id: 'screen', cat: '긴급', icon: '💔', title: '휴대폰 액정이 깨졌어요', text: '떨어뜨렸더니 화면에 금이…',
    options: [
      { label: '수리한다 (25만 원)', cash: -250000, sat: 1 },
      { label: '금 간 채로 쓴다', sat: -4 }] },
  { id: 'trip', cat: '소비', icon: '✈️', title: '휴가 여행 계획', text: '휴가가 생겼어요! 어디로 갈까요?', months: [6, 7, 8], weight: 3,
    options: [
      { label: '해외여행 (150만 원)', cash: -1500000, sat: 15 },
      { label: '국내 여행 (50만 원)', cash: -500000, sat: 8 },
      { label: '집에서 푹 쉰다', sat: -2 }] },
  { id: 'laptop', cat: '소비', icon: '💻', title: '노트북 특가 세일', text: '갖고 싶던 노트북이 오늘만 99만 원!',
    options: [
      { label: '산다', cash: -990000, sat: 7 },
      { label: '12개월 무이자 할부', inst: { monthly: 82500, months: 12, label: '노트북 할부' }, sat: 7 },
      { label: '참는다', sat: -1 }] },
  { id: 'prize', cat: '세금', icon: '🎁', title: '이벤트 당첨!', text: 'SNS 이벤트에서 상금 100만 원에 당첨됐어요. 상금은 기타소득이라 22%를 세금으로 먼저 떼요.',
    options: [
      { label: '받는다 (세금 22만 원 떼고 78만 원)', tax: { kind: 'other', gross: 1000000 }, sat: 6 },
      { label: '받고 10만 원은 기부한다', tax: { kind: 'other', gross: 1000000 }, cash: -100000, sat: 10 }] },
  { id: 'sidejob', cat: '기회', icon: '🧑‍💻', title: '주말 부업 제안', text: '지인이 주말 4번만 일을 도와 달래요. 보수 40만 원(사업소득이라 3.3%를 떼요).', notJobs: [],
    options: [
      { label: '한다 (3.3% 떼고 38만 6,800원)', tax: { kind: 'biz', gross: 400000 }, sat: -4, needSide: true },
      { label: '쉰다', sat: 1 }] },
  { id: 'car', cat: '소비', icon: '🚗', title: '중고차를 살까?', text: '1,000만 원짜리 중고차를 발견했어요. 차를 사면 취득세 7%(70만 원)를 내고, 매달 보험·기름값 15만 원과 6월·12월 자동차세가 생겨요.',
    options: [
      { label: '산다 (1,070만 원)', cash: -10700000, fixed: { key: 'car', label: '자동차 유지비', amt: 150000 }, flag: 'car', sat: 12 },
      { label: '대중교통을 탄다', sat: -1 }] },
  { id: 'rent', cat: '주거', icon: '🏠', title: '집주인의 월세 인상 통보', text: '다음 달부터 월세를 3만 원 올리겠대요.',
    options: [
      { label: '그냥 산다 (월 3만 원 더)', fixed: { key: 'rent', label: '월세 인상분', amt: 30000 }, sat: -1 },
      { label: '더 싼 방으로 이사 (이사비 60만 원, 월 2만 원 절약)', cash: -600000, fixed: { key: 'rent', label: '월세 절약', amt: -20000 }, sat: -5 }] },
  { id: 'parents', cat: '관계', icon: '🎂', title: '부모님 생신', text: '첫 월급 받고 맞는 부모님 생신이에요.',
    options: [
      { label: '선물 20만 원', cash: -200000, sat: 6 },
      { label: '케이크와 편지 (5만 원)', cash: -50000, sat: 3 }] },
  { id: 'gym', cat: '건강', icon: '🏋️', title: '헬스장 3개월 등록 할인', text: '3개월에 18만 원. 운동하면 기분도 좋아질 것 같아요.',
    options: [
      { label: '등록한다', cash: -180000, sat: 6 },
      { label: '집에서 홈트', sat: 0 }] },
  { id: 'phishing', cat: '금융', icon: '🎣', title: '수상한 문자', text: '[택배] 주소 확인이 필요합니다. 아래 링크를 눌러 주세요.',
    options: [
      { label: '링크를 눌러 본다', cash: -1000000, sat: -15, note: '스미싱이었어요! 계좌에서 100만 원이 빠져나갔어요.' },
      { label: '지우고 신고한다 (118)', sat: 2, note: '잘했어요! 모르는 링크는 누르지 않는 게 정답.' }] },
  { id: 'lend', cat: '관계', icon: '🤲', title: '친구가 돈을 빌려 달래요', text: '"50만 원만 빌려줘, 석 달 뒤에 꼭 갚을게."',
    options: [
      { label: '빌려준다', cash: -500000, pending: { after: 3, cash: 500000, chance: 0.6, label: '친구가 빌린 돈을 갚았어요', failLabel: '친구가 아직 돈을 못 갚는대요…' }, sat: 2 },
      { label: '정중히 거절한다', sat: -3 }] },
  { id: 'coin', cat: '투자', icon: '🪙', title: '"이 코인 무조건 오른대"', text: '단톡방에서 코인 소문이 돌아요. 100만 원을 넣어 볼까요? 결과는 다음 달에 알 수 있어요.',
    options: [
      { label: '100만 원 넣는다', cash: -1000000, pending: { after: 1, gamble: true, label: '코인 결과' }, sat: 3 },
      { label: '소문은 소문일 뿐', sat: 0 }] },
  { id: 'tooth', cat: '건강', icon: '🦷', title: '이가 시려요', text: '치과에 가 보니 충치래요. 지금 치료하면 15만 원.',
    options: [
      { label: '지금 치료한다', cash: -150000, med: true, sat: 1 },
      { label: '나중에 한다', pending: { after: 2, cash: -400000, med: true, label: '충치가 심해져 신경치료를 받았어요' }, sat: -2 }] },
  { id: 'insure', cat: '금융', icon: '🛡️', title: '실손보험 가입 권유', text: '매달 1만 5천 원을 내면 병원비의 대부분(게임에선 80%)을 돌려받아요.',
    options: [
      { label: '가입한다', fixed: { key: 'insure', label: '실손보험료', amt: 15000 }, flag: 'insured', sat: 2 },
      { label: '가입하지 않는다', sat: 0 }] },
  { id: 'bday', cat: '관계', icon: '🥳', title: '내 생일!', text: '친구들이 생일 파티를 하재요.',
    options: [
      { label: '내가 한턱 쏜다 (15만 원)', cash: -150000, sat: 9 },
      { label: '조촐하게 케이크만', cash: -30000, sat: 3 }] },
  { id: 'notebroke', cat: '긴급', icon: '🔧', title: '세탁기가 고장 났어요', text: '수리 기사님이 수리비 30만 원이래요. 새 제품은 80만 원.',
    options: [
      { label: '수리한다', cash: -300000, sat: 0 },
      { label: '새로 산다', cash: -800000, sat: 4 },
      { label: '빨래방을 다닌다 (월 3만 원)', fixed: { key: 'laundry', label: '빨래방', amt: 30000 }, sat: -3 }] },
  { id: 'luxury', cat: '소비', icon: '👜', title: '명품 지갑 할인', text: '60만 원짜리 지갑이 시즌오프 세일 중이에요.',
    options: [
      { label: '산다', cash: -600000, sat: 7 },
      { label: '구경만 한다', sat: -1 }] },
  { id: 'delivery', cat: '소비', icon: '🛵', title: '배달 앱의 유혹', text: '이번 달 야근이 많아 배달 음식이 당겨요.',
    options: [
      { label: '배달로 해결 (15만 원 더)', cash: -150000, sat: 4 },
      { label: '주말에 반찬을 만들어 둔다', cash: -30000, sat: -1 }] },
  { id: 'fine', cat: '세금', icon: '🚫', title: '주정차 위반 과태료', text: '잠깐 세운 사이에 과태료 4만 원 고지서가 왔어요. 의견 진술 기간에 자진 납부하면 20% 줄어요.',
    needFlag: 'car',
    options: [
      { label: '바로 낸다 (3만 2천 원)', cash: -32000, sat: -1 },
      { label: '나중에 낸다 (4만 원)', cash: -40000, sat: -2 }] },
  { id: 'yearend', cat: '관계', icon: '🍻', title: '송년회', text: '동기들과 송년회를 한대요. 회비 8만 원.', months: [12], weight: 3,
    options: [
      { label: '간다', cash: -80000, sat: 5 },
      { label: '안 간다', sat: -3 }] },
  { id: 'pet', cat: '소비', icon: '🐶', title: '유기견 입양', text: '보호소에서 만난 강아지가 눈에 밟혀요. 입양하면 처음에 30만 원, 그 뒤 사료·병원비로 매달 8만 원.',
    options: [
      { label: '입양한다', cash: -300000, fixed: { key: 'pet', label: '반려견 양육비', amt: 80000 }, sat: 15 },
      { label: '봉사만 한다', sat: 3 }] },
  { id: 'donate', cat: '관계', icon: '💝', title: '정기 기부 캠페인', text: '어려운 이웃을 돕는 정기 기부(매달 2만 원)를 권유받았어요.',
    options: [
      { label: '정기 기부를 시작한다', fixed: { key: 'donate', label: '정기 기부', amt: 20000 }, sat: 5 },
      { label: '다음에 한다', sat: 0 }] },
  { id: 'used', cat: '기회', icon: '♻️', title: '안 쓰는 물건 정리', text: '중고 거래로 안 쓰는 물건을 팔 수 있어요.',
    options: [
      { label: '판다 (+12만 원)', cash: 120000, sat: 2 },
      { label: '그냥 둔다', sat: 0 }] },
  { id: 'concert', cat: '소비', icon: '🎤', title: '좋아하는 가수의 콘서트', text: '티켓 예매가 열렸어요. 15만 4천 원.',
    options: [
      { label: '예매한다', cash: -154000, sat: 8 },
      { label: '영상으로 본다', sat: -2 }] },
  { id: 'quiet', cat: '평범', icon: '☕', title: '평범한 한 달', text: '특별한 일 없이 지나간 한 달. 이런 달이 고마워요.', weight: 2,
    options: [{ label: '좋아요', sat: 1 }] },
  // 직업 카드
  { id: 'fire-hurt', cat: '직업', icon: '🩹', title: '출동 중 부상', text: '화재 현장에서 손목을 다쳤어요. 공무상 부상이라 치료비는 국가가 부담하지만, 몸과 마음이 지쳤어요.', jobs: ['fire'], weight: 2,
    options: [
      { label: '푹 쉬며 회복한다', sat: -6 },
      { label: '상담 프로그램도 받는다', sat: -2 }] },
  { id: 'fire-holiday', cat: '직업', icon: '🎑', title: '명절 근무', text: '명절에도 누군가는 지켜야 하죠. 이번 명절엔 근무예요.', jobs: ['fire'], months: [2, 9], weight: 4,
    options: [{ label: '시민의 안전을 지킨다', sat: -3 }] },
  { id: 'factory-weekend', cat: '직업', icon: '⚙️', title: '주말 특근 요청', text: '이번 주말 이틀(16시간) 특근을 해 줄 수 있냐고 해요. 휴일근로는 시급의 1.5배.', jobs: ['factory'], weight: 3,
    options: [
      { label: '한다', wageHours: 16, sat: -5 },
      { label: '쉰다', sat: 1 }] },
  { id: 'social-event', cat: '직업', icon: '🎪', title: '복지관 후원의 밤', text: '후원 행사 준비로 6시간 야근을 했어요. 시간외근무는 1.5배.', jobs: ['social'], weight: 3,
    options: [{ label: '보람찬 야근', wageHours: 6, sat: -2 }] },
  { id: 'gov-complaint', cat: '직업', icon: '📑', title: '민원 폭주', text: '새 제도 시행으로 민원이 몰려 정신없는 한 달이었어요.', jobs: ['gov'], weight: 2,
    options: [
      { label: '동료와 맛있는 점심으로 힐링 (3만 원)', cash: -30000, sat: 1 },
      { label: '버틴다', sat: -4 }] },
];

// 만족도가 너무 낮으면 다음 달에 나오는 카드
export const STRESS_CARD = { id: 'stress', cat: '스트레스', icon: '😵', title: '스트레스가 폭발했어요!', text: '너무 아끼고 참기만 했더니 마음이 지쳤어요.',
  options: [
    { label: '보복 소비 (40만 원)', cash: -400000, sat: 18 },
    { label: '병원 상담과 휴식 (5만 원)', cash: -50000, med: true, sat: 10 },
    { label: '그래도 참는다', sat: -5 }] };

/* ---------- 출처 ---------- */
export const SOURCES = [
  ['공무원·소방·군인 봉급(2026)', '인사혁신처 「2026년 공무원봉급표」', 'https://www.mpm.go.kr/mpm/info/resultPay/bizSalary/2026/'],
  ['정액급식비 16만 원·위험근무수당 8만 원·명절휴가비 60%', '인사혁신처 2026년 공무원 보수 보도자료, 「공무원수당 등에 관한 규정」 제18조의3', 'https://www.law.go.kr/'],
  ['사회복지사 기본급(2026)', '보건복지부 「2026년 사회복지시설 종사자 인건비 가이드라인」', 'https://www.mohw.go.kr/'],
  ['최저임금 10,320원(2026)·10,700원(2027)', '고용노동부 최저임금 고시', 'https://www.moel.go.kr/'],
  ['연장·야간·휴일근로 1.5배', '「근로기준법」 제56조', 'https://www.law.go.kr/'],
  ['국민연금 9.5%(근로자 4.75%)', '국민연금공단 2026년 보험료율', 'https://www.nps.or.kr/'],
  ['공무원연금 기여금 9%', '「공무원연금법」 제67조', 'https://www.law.go.kr/'],
  ['건강보험 7.19%·장기요양 0.9448%', '국민건강보험공단 「2026년 달라지는 건강·장기요양제도」', 'https://www.nhis.or.kr/'],
  ['고용보험 근로자 0.9%', '「고용보험 및 산업재해보상보험의 보험료징수 등에 관한 법률 시행령」', 'https://www.law.go.kr/'],
  ['근로소득세 계산(근로소득공제·세율·근로소득세액공제)', '「소득세법」 제47조·제55조·제59조', 'https://www.law.go.kr/'],
  ['이자소득세 15.4%·기타소득 22%·사업소득 3.3%', '「소득세법」 제129조, 「지방세법」', 'https://www.law.go.kr/'],
  ['기준금리 3.25%', '한국은행 금융통화위원회(2026.11.26)', 'https://www.bok.or.kr/'],
  ['예금금리 3.56%·신용대출 6.43%', '한국은행 「2026년 10월 금융기관 가중평균금리」', 'https://www.bok.or.kr/'],
  ['학자금대출 1.7%', '한국장학재단 2026학년도 학자금대출 금리', 'https://www.kosaf.go.kr/'],
  ['1인 가구 월 소비지출 168만 9천 원', '국가데이터처 「2025 통계로 보는 1인 가구」', 'https://kostat.go.kr/'],
  ['승용차 취득세 7%', '「지방세법」 제12조', 'https://www.law.go.kr/'],
  ['자동차세(1,600cc 이하 cc당 140원 + 지방교육세 30%)', '「지방세법」 제127조·제151조', 'https://www.law.go.kr/'],
];
