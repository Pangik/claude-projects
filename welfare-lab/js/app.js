// 복지 제도 설계실 — 가상 마을의 복지 제도를 정해진 재원 안에서 설계하고, 누가 도움을 받고 누가 빠지는지 확인한다.
// 근거: 사회와 문화(박윤경 외) Ⅳ-03 복지 국가와 사회 복지 제도 (180~189쪽) + 2026년 정부 공식 발표 수치
import { h, toast, bars, stat, present, tabs, parse, csv, download, nick, PALETTE } from './core.js';

export const app = {
  key: 'welfare',
  headline: '한정된 예산,<br>누구를 먼저<br><em>도와야 할까?</em>',
  lead: '가상의 ‘새솔 마을’에 사는 열 가구에게 필요한 복지 제도를 골라요. 대상을 모두에게 줄지(보편적 복지), 꼭 필요한 사람에게만 줄지(선별적 복지)도 직접 정해요. 결과를 보고 우리 반의 생각을 모아 토론해요.',
  teacherPoints: [['🏘️', '학생마다 정해진 재원 안에서 복지 제도를 설계해요'], ['🧾', '도움을 받은 가구, 사각지대, 낙인 가능성이 바로 계산돼요'], ['⚖️', '보편적·선별적 복지에 대한 반 전체 입장과 근거를 모아요']],
  listHint: '방 안에서 재원(예산) 크기를 바꿀 수 있어요. 비용은 비교를 위한 수업용 단위예요.',
  defaults: { budget: 80, share: false, raise: false, event: '' },
  toggles: [
    { key: 'share', label: '친구 설계 둘러보기 열기', hint: '켜면 학생들이 서로의 설계 결과를 익명으로 볼 수 있어요' },
    { key: 'raise', label: '재원 늘리기 허용', hint: '켜면 학생이 세금·보험료를 더 걷어 재원을 늘리고, 누가 부담할지 정해요' },
  ],
  features: [
    ['🏘️', '새솔 마을 열 가구', '노인, 한부모, 실직자, 자영업자, 장애인 등 수업용 가상 가구의 어려움을 살펴요.'],
    ['🛠️', '12가지 제도 설계', '사회 보험·공공 부조·사회 서비스·수당을 고르고, 보편으로 줄지 선별로 줄지 정해요.'],
    ['🧾', '바로 계산되는 결과', '채워진 필요, 사각지대, 소득·재산 조사(낙인 가능성), 보편 비중이 즉시 나와요.'],
    ['🌪️', '사회 변화 카드', '선생님이 고령화·경기 침체·난방비 폭등·플랫폼 노동 카드를 꺼내면 모두의 결과가 바뀌어요.'],
    ['💰', '재원 늘리기', '선생님이 허용하면 누진 소득세·보험료·부가 가치세 중 골라 재원을 늘리고 부담을 따져요.'],
    ['🎭', '그 사람이 되어 보기', '마을 사람 한 명의 입장에서 내 설계를 평가하는 글을 써요.'],
    ['🔁', '설계 전·후 입장 비교', '보편·선별에 대한 생각이 설계를 해 본 뒤 어떻게 바뀌었는지 모아 봐요.'],
    ['👀', '친구 설계 둘러보기', '선생님이 열면 친구들의 설계와 결과를 익명으로 비교해요.'],
    ['📊', '반 전체 모아 보기', '제도별 선택, 가구별 사각지대, 입장과 근거를 발표 화면으로 띄우고 CSV로 내려받아요.'],
    ['✉️', '개별 피드백', '선생님이 학생 이름을 눌러 그 학생에게만 보이는 피드백을 보내요.'],
  ],
  art() {
    const ex = { health: 'on', employ: 'basic', livelihood: 'on', basicPension: 'select', child: 'all', heating: 'select' };
    const r = evaluate(ex, 80);
    return h('div', { class: 'stack' },
      h('div', { class: 'row' }, h('b', { text: '새솔 마을 · 예시 설계' }), h('span', { class: 'sp' }), h('span', { class: 'tag', text: `재원 ${r.cost} / 80` })),
      h('div', { class: 'row', style: 'gap:6px' }, PEOPLE.map((p) => h('span', { title: p.name, style: `font-size:26px;filter:${r.byPerson[p.id].unmet.length ? 'grayscale(1) opacity(.45)' : 'none'}`, text: p.icon }))),
      bars([{ label: '채워진 필요', n: r.met, color: '#90dcca' }, { label: '사각지대', n: r.total - r.met, color: '#ff95a5' }], { total: r.total, unit: '개' }),
      h('p', { class: 'muted small', style: 'margin:0', text: '예시 화면' }));
  },
  teacher: teacherView,
  student: studentView,
};

/* ---------- 새솔 마을 사람들 (수업용 가상 인물) ---------- */
export const NEEDS = {
  medical: '병원비', injury: '일하다 다친 치료비', unemp: '일자리를 잃은 뒤 생계', oldIncome: '노후 소득', oldCare: '노인 돌봄·요양',
  poverty: '최저 생활비', childCost: '아이 키우는 비용', childCare: '아이 돌봄', disability: '장애로 인한 일상 지원', newborn: '출산 직후 산모·아기 돌봄', heating: '겨울 난방비',
};
export const PEOPLE = [
  { id: 'p1', icon: '👵', name: '김 할머니 (75세)', desc: '가족 없이 혼자 살아요. 몸이 좋지 않아 일할 수 없고, 젊을 때 국민 연금에 가입하지 못했어요.', low: true, old: true, needs: ['oldIncome', 'oldCare', 'poverty', 'heating'] },
  { id: 'p2', icon: '👷', name: '이 씨 (45세, 공장 근로자)', desc: '공장에서 일하다 손을 다쳐 치료를 받고 몇 달 쉬어야 해요.', worker: 'emp', needs: ['injury', 'medical'] },
  { id: 'p3', icon: '👨‍👩‍👧‍👦', name: '박 씨 부부 (맞벌이)', desc: '7살, 3살 아이를 키워요. 둘 다 늦게 퇴근해서 아이를 돌봐 줄 사람이 필요해요.', worker: 'emp', kids: true, needs: ['childCost', 'childCare'] },
  { id: 'p4', icon: '🧑‍💼', name: '최 씨 (50세)', desc: '다니던 회사가 구조 조정을 해서 일자리를 잃었어요. 새 일자리를 찾고 있어요.', worker: 'emp', needs: ['unemp'] },
  { id: 'p5', icon: '🧑‍🍳', name: '정 씨 (34세, 1인 자영업자)', desc: '혼자 운영하던 작은 가게를 닫았어요. 회사에 다닌 적이 없어서 고용 보험에 가입되어 있지 않아요.', worker: 'self', needs: ['unemp'] },
  { id: 'p6', icon: '🧑‍🦽', name: '한 씨 (27세)', desc: '지체 장애가 있어 외출과 집안일에 도움이 필요해요. 소득이 적어요.', low: true, needs: ['disability', 'heating'] },
  { id: 'p7', icon: '👩‍👦', name: '윤 씨 (한부모)', desc: '5살 아이를 혼자 키워요. 시간제로 일해서 소득이 적고, 일하는 동안 아이를 맡길 곳이 필요해요.', low: true, kids: true, needs: ['poverty', 'childCost', 'childCare', 'heating'] },
  { id: 'p8', icon: '🧓', name: '강 씨 (68세)', desc: '건물 임대 소득이 많고 건강해요. 지금은 특별히 도움이 필요하지 않아요.', rich: true, old: true, needs: [] },
  { id: 'p9', icon: '👴', name: '서 씨 부부 (70대)', desc: '국민 연금을 받지만 넉넉하지 않아요. 배우자가 치매 진단을 받아 돌봄이 필요해요.', old: true, pension: true, needs: ['oldIncome', 'oldCare', 'medical'] },
  { id: 'p10', icon: '🤰', name: '오 씨 부부 (30대)', desc: '다음 달에 첫아이가 태어나요. 출산 뒤 산모와 아기를 돌봐 줄 도움이 필요해요.', worker: 'emp', kids: true, needs: ['newborn', 'childCost'] },
];

/* ---------- 사회 변화 카드 (수업용 가상 상황) ---------- */
export const EVENTS = {
  aging: { icon: '👴', name: '고령화', desc: '마을에 돌봄이 필요한 80대 노인이 이사 왔어요. 노인 인구가 늘면 연금·돌봄 비용이 커져요.',
    add: [{ id: 'p11', icon: '👴', name: '문 할아버지 (82세)', desc: '혼자 지내며 거동이 불편해요. 국민 연금을 받지 못하고 소득이 적어요.', low: true, old: true, needs: ['oldIncome', 'oldCare', 'medical'] }] },
  recession: { icon: '📉', name: '경기 침체', desc: '경기가 나빠져 세금이 덜 걷혔어요(재원 -10). 박 씨 부부 중 한 명이 일자리를 잃었어요.', budget: -10, more: { p3: ['unemp'] } },
  heat: { icon: '🔥', name: '난방비 폭등', desc: '겨울 난방비가 크게 올라 박 씨 부부, 서 씨 부부, 오 씨 부부도 난방비가 부담돼요.', more: { p3: ['heating'], p9: ['heating'], p10: ['heating'] } },
  platform: { icon: '🛵', name: '플랫폼 노동 증가', desc: '배달 앱으로 일하는 사람이 마을에 왔어요. 회사에 고용된 근로자가 아니라서 기존 사회 보험에서 빠지기 쉬워요.',
    add: [{ id: 'p12', icon: '🛵', name: '조 씨 (29세, 배달 기사)', desc: '배달 앱으로 일감을 받아 일해요. 배달 중 사고로 다쳤고, 일감이 줄어 소득도 불안해요.', worker: 'self', needs: ['injury', 'unemp', 'medical'] }] },
};
export function peopleOf(ev) {
  const e = EVENTS[ev]; if (!e) return PEOPLE;
  return [...PEOPLE.map((p) => (e.more?.[p.id] ? { ...p, needs: [...new Set([...p.needs, ...e.more[p.id]])] } : p)), ...(e.add || [])];
}
/* ---------- 재원 늘리기 (선택) ---------- */
export const RAISE = {
  '': { label: '늘리지 않음', n: 0, who: '' },
  income: { label: '소득세를 누진적으로 더 걷기', n: 10, who: '소득이 많은 사람이 더 많이 부담해요(누진).' },
  premium: { label: '사회 보험료율 올리기', n: 10, who: '보험에 가입한 근로자와 사업주가 나눠 부담해요.' },
  vat: { label: '부가 가치세 올리기', n: 10, who: '물건을 사는 모든 사람이 부담해요. 소득이 적은 사람에게 상대적으로 부담이 클 수 있어요(역진성).' },
};

/* ---------- 복지 제도 카드 ----------
 * cost: 수업용 비교 단위(실제 예산이 아님). covers(p): 그 사람의 어떤 필요를 채우는지.
 * test: 소득·재산을 따져 대상자를 고르는지(자산 조사) → 낙인 가능성
 */
const T = { ins: '사회 보험', aid: '공공 부조', svc: '사회 서비스', etc: '수당·지원금' };
export const PROGRAMS = [
  { id: 'health', type: 'ins', name: '국민 건강 보험', what: '질병·부상에 따른 병원비 부담을 덜어 줘요.',
    opts: { on: { label: '시행 (법이 정한 국민 모두 의무 가입)', cost: 16, covers: (p) => ['medical'], uni: true } } },
  { id: 'injury', type: 'ins', name: '산업 재해 보상 보험', what: '일하다 다친 근로자의 치료비와 쉬는 동안의 급여를 보상해요. 보험료는 사업주가 내요.',
    opts: { on: { label: '시행 (근로자)', cost: 4, covers: (p) => (p.worker === 'emp' ? ['injury'] : []) } } },
  { id: 'employ', type: 'ins', name: '고용 보험', what: '일자리를 잃은 사람에게 실업 급여를 주고 재취업을 도와요.',
    opts: { basic: { label: '시행 (근로자만)', cost: 5, covers: (p) => (p.worker === 'emp' ? ['unemp'] : []) },
      wide: { label: '가입 대상 확대 (자영업자·프리랜서까지)', cost: 8, covers: (p) => (p.worker ? ['unemp'] : []) } } },
  { id: 'pension', type: 'ins', name: '국민 연금', what: '보험료를 낸 사람이 나이 들어 소득이 줄면 연금을 받아요.',
    opts: { on: { label: '시행 (가입해 보험료를 낸 사람)', cost: 9, covers: (p) => (p.pension ? ['oldIncome'] : []) } } },
  { id: 'ltc', type: 'ins', name: '노인 장기 요양 보험', what: '혼자 생활하기 어려운 노인에게 요양·돌봄 서비스를 제공해요.',
    opts: { on: { label: '시행', cost: 6, covers: (p) => ['oldCare'] } } },
  { id: 'livelihood', type: 'aid', name: '국민 기초 생활 보장 (생계 급여)', what: '소득이 기준에 못 미치는 가구에 생계비를 지원해요.',
    opts: { on: { label: '시행 (소득·재산 조사로 대상 선정)', cost: 9, covers: (p) => (p.low ? ['poverty'] : []), test: true } } },
  { id: 'basicPension', type: 'aid', name: '기초 연금', what: '소득이 적은 노인에게 매달 일정 금액을 지원해요.',
    opts: { select: { label: '소득 하위 노인에게만 (선별)', cost: 6, covers: (p) => (p.old && !p.rich ? ['oldIncome'] : []), test: true },
      all: { label: '모든 노인에게 (보편)', cost: 9, covers: (p) => (p.old ? ['oldIncome'] : []), uni: true } } },
  { id: 'child', type: 'etc', name: '아동 수당', what: '아이를 키우는 가정에 매달 수당을 줘요.',
    opts: { all: { label: '아이가 있는 모든 가정에 (보편)', cost: 7, covers: (p) => (p.kids ? ['childCost'] : []), uni: true },
      select: { label: '소득이 적은 가정에만 (선별)', cost: 3, covers: (p) => (p.kids && p.low ? ['childCost'] : []), test: true } } },
  { id: 'childcare', type: 'svc', name: '아이 돌봄 서비스', what: '돌봄 인력이 집에 와서 아이를 돌봐 줘요.',
    opts: { select: { label: '소득이 적은 가정은 무료, 나머지는 이용자 부담', cost: 3, covers: (p) => (p.kids && p.low ? ['childCare'] : []), test: true },
      all: { label: '정부가 비용 대부분을 지원해 모든 가정이 싸게 이용', cost: 7, covers: (p) => (p.kids && !p.rich ? ['childCare'] : []), uni: true } } },
  { id: 'disability', type: 'svc', name: '장애인 활동 지원', what: '활동 지원 인력이 신체·가사 활동과 외출을 도와요.',
    opts: { on: { label: '시행', cost: 4, covers: (p) => ['disability'] } } },
  { id: 'newborn', type: 'svc', name: '산모·신생아 건강 관리 지원', what: '출산 뒤 건강 관리사가 집에 와서 산모와 아기를 돌봐요.',
    opts: { on: { label: '시행', cost: 3, covers: (p) => ['newborn'] } } },
  { id: 'heating', type: 'etc', name: '겨울 난방비 지원', what: '난방비가 크게 오른 겨울에 가구에 지원금을 줘요.',
    opts: { select: { label: '저소득 가구에만 (선별)', cost: 2, covers: (p) => (p.low ? ['heating'] : []), test: true },
      all: { label: '모든 가구에 같은 금액 (보편)', cost: 8, covers: (p) => ['heating'], uni: true } } },
];
// 실제 제도 정보 (정부 공식 발표·교과서에서 확인한 내용만)
const FACTS = {
  health: ['우리나라 5대 사회 보험의 하나예요. 법이 정한 기준에 해당하면 의무적으로 가입하고, 소득·재산에 따라 보험료를 차등해서 내요.', '교과서 182쪽'],
  injury: ['5대 사회 보험의 하나예요. 교과서 사례에서 공장 근로자는 사업주가 낸 보험료로 운영되는 보험에서 치료비(요양 급여)와 휴업 급여를 받았어요.', '교과서 182·185쪽'],
  employ: ['고용 형태가 다양해지면서 적용 대상이 넓어졌어요. 2020년 12월 예술인, 2021년 7월 택배 기사 등 12개 직종이 적용됐어요. 사각지대를 줄인다는 평가와 기금 재정 악화·보험료 부담을 걱정하는 목소리가 함께 있어요.', '교과서 185쪽'],
  pension: ['5대 사회 보험의 하나예요. 보험료를 내지 못하면 혜택을 받을 수 없다는 한계가 있어요.', '교과서 182쪽'],
  ltc: ['5대 사회 보험의 하나예요. 노인 복지 제도에도 들어가요.', '교과서 182·188쪽'],
  livelihood: ['2026년 생계 급여는 기준 중위소득의 32% 이하 가구가 대상이에요. 1인 가구 월 820,556원, 4인 가구 월 2,078,316원이에요. (의료 급여 40%, 주거 급여 48%, 교육 급여 50%)', '보건복지부 2026년 기준 중위소득 발표 (복지로)'],
  basicPension: ['2026년 만 65세 이상 중 소득 인정액이 단독 가구 월 247만 원, 부부 가구 월 395.2만 원 이하이면 받아요. 단독 가구는 최대 월 349,700원이에요.', '대한민국 정책브리핑(korea.kr) 2026년 기초연금 안내'],
  child: ['2026년부터 9세 미만 아동으로 대상이 넓어졌고 월 10만 원을 줘요. 비수도권·인구 감소 지역은 조금 더 받아요. 2030년까지 해마다 대상 연령이 1세씩 올라가요. 소득과 상관없이 주는 보편적 수당이에요.', '보건복지부 아동수당 확대 안내 (복지로, 2026년 4월)'],
  childcare: ['교과서가 소개하는 사회 서비스의 예예요. 사회 서비스는 이용자 부담이 원칙이지만, 일정 소득 이하 국민은 국가·지방 자치 단체가 비용의 전부나 일부를 부담해요.', '교과서 184쪽'],
  disability: ['교과서가 소개하는 사회 서비스의 예예요. 비금전적 지원이 원칙이에요.', '교과서 184쪽'],
  newborn: ['교과서가 소개하는 사회 서비스의 예예요.', '교과서 184쪽'],
  heating: ['교과서 사례: 2023년 난방비가 폭등하자 어떤 시는 자체 예산 442억 원으로 모든 가구에 20만 원씩 지급하겠다고 했고, 다른 지방 자치 단체들은 보편 지급에 부정적이었어요.', '교과서 187쪽 (《문화일보》, 2023. 2. 15.)'],
};
const TYPE_INFO = {
  ins: '사회적 위험(질병·실업·노령·상해 등)에 미리 대비하는 제도. 법이 정한 사람은 의무 가입하고 근로자·사용자가 보험료를 내요(국가가 일부 부담 가능). 보험료를 못 내면 혜택을 못 받는 한계가 있어요.',
  aid: '생활이 어려운 국민에게 국가·지방 자치 단체가 직접 돈과 물품을 지원하는 사후 처방적 제도. 비용은 세금으로, 소득 재분배 효과가 커요. 대상자를 고르는 과정에서 낙인이 생기거나 근로 의욕이 떨어질 수 있다는 한계가 있어요.',
  svc: '상담·재활·돌봄 등 비금전적 지원으로 삶의 질을 높이는 제도. 이용자 부담이 원칙이고 저소득층은 국가가 비용을 지원해요. 보조적 성격이고 소득 재분배 효과는 약해요.',
  etc: '아동 수당처럼 조건에 맞는 사람에게 주는 수당이나, 지방 자치 단체가 주는 지원금이에요.',
};

/* ---------- 계산 ---------- */
export function evaluate(sel, budget, ev = '') {
  const PEOPLE = peopleOf(ev);
  let cost = 0; const byType = { ins: 0, aid: 0, svc: 0, etc: 0 };
  const byPerson = Object.fromEntries(PEOPLE.map((p) => [p.id, { met: [], unmet: [], extra: [], tested: [], got: [] }]));
  let uniCost = 0;
  for (const pg of PROGRAMS) {
    const o = pg.opts[sel[pg.id]]; if (!o) continue;
    cost += o.cost; byType[pg.type] += o.cost; if (o.uni) uniCost += o.cost;
    for (const p of PEOPLE) {
      const c = o.covers(p); if (!c.length) continue;
      const r = byPerson[p.id];
      const useful = c.filter((n) => p.needs.includes(n));
      r.got.push(pg.name);
      if (useful.length) { r.met.push(...useful); if (o.test) r.tested.push(pg.name); }
      else if (pg.type !== 'ins') r.extra.push(pg.name);
    }
  }
  let met = 0, total = 0;
  for (const p of PEOPLE) { const r = byPerson[p.id]; r.met = [...new Set(r.met)]; r.unmet = p.needs.filter((n) => !r.met.includes(n)); met += r.met.length; total += p.needs.length; }
  const tested = PEOPLE.filter((p) => byPerson[p.id].tested.length).length;
  const extra = PEOPLE.filter((p) => byPerson[p.id].extra.length).length;
  const fullyMet = PEOPLE.filter((p) => p.needs.length && !byPerson[p.id].unmet.length).length;
  return { people: PEOPLE, cost, over: cost > budget, byType, byPerson, met, total, tested, extra, fullyMet, uniShare: cost ? uniCost / cost : 0 };
}
const STANCE = { 1: '선별적 복지를 넓혀야 한다', 2: '선별 쪽에 가깝다', 3: '반반·제도마다 다르다', 4: '보편 쪽에 가깝다', 5: '보편적 복지를 넓혀야 한다' };

const STANCE_SHORT = { 1: '선별 강하게', 2: '선별 쪽', 3: '반반', 4: '보편 쪽', 5: '보편 강하게' };
// 학생 한 명이 쓸 수 있는 재원 = 기본 재원 + 사회 변화 카드 + (허용 시) 재원 늘리기
export function budgetOf(meta, W = {}) {
  const base = Number(meta.budget) || 80;
  const ev = EVENTS[meta.event]?.budget || 0;
  const up = meta.raise ? (RAISE[W.raise || '']?.n || 0) : 0;
  return base + ev + up;
}
function eventBanner(meta) {
  const e = EVENTS[meta.event]; if (!e) return null;
  return h('div', { class: 'notice warn' }, h('b', { text: `${e.icon} 사회 변화 카드: ${e.name}` }), h('div', { style: 'margin-top:4px', text: e.desc }), h('div', { class: 'muted small', style: 'margin-top:4px', text: '수업을 위해 만든 가상 상황이에요.' }));
}

function resultPanel(sel, budget, { big = false, ev = '' } = {}) {
  const r = evaluate(sel, budget, ev);
  return h('div', { class: 'stack' },
    h('div', { class: 'stats' }, stat(`${r.cost} / ${budget}`, r.over ? '재원 초과!' : '쓴 재원'), stat(`${r.met} / ${r.total}`, '채워진 필요'), stat(`${r.fullyMet}가구`, '필요가 모두 채워진 가구'), stat(`${r.tested}가구`, '소득·재산 조사를 받은 가구 (낙인 가능성)'), stat(`${Math.round(r.uniShare * 100)}%`, '재원 중 보편적 제도 비중')),
    r.over ? h('p', { class: 'notice bad', text: `정해진 재원보다 ${r.cost - budget}만큼 더 써요. 세금이나 보험료를 더 걷거나 제도를 줄여야 해요.` }) : null,
    h('div', { class: big ? 'grid2' : 'stack' }, r.people.map((p) => {
      const x = r.byPerson[p.id];
      return h('div', { class: 'panel', style: `padding:12px 14px;${x.unmet.length ? 'border-color:#ff95a5' : ''}` },
        h('div', { class: 'row' }, h('span', { style: 'font-size:24px', text: p.icon }), h('b', { text: p.name }), h('span', { class: 'sp' }),
          p.needs.length ? h('span', { class: 'tag', style: x.unmet.length ? 'background:#fde9e7;color:#b4332b' : 'background:#e4f5ec;color:#1f7a55', text: x.unmet.length ? `사각지대 ${x.unmet.length}` : '모두 채워짐' }) : h('span', { class: 'tag', text: '필요 없음' })),
        h('div', { class: 'small', style: 'margin-top:6px' },
          x.met.map((n) => h('span', { class: 'tag', style: 'background:#e4f5ec;margin:2px', text: '✔ ' + NEEDS[n] })),
          x.unmet.map((n) => h('span', { class: 'tag', style: 'background:#fde9e7;margin:2px', text: '✘ ' + NEEDS[n] }))),
        x.tested.length ? h('div', { class: 'muted small', style: 'margin-top:4px', text: `🔍 소득·재산 조사를 받아요: ${x.tested.join(', ')}` }) : null,
        x.extra.length ? h('div', { class: 'muted small', style: 'margin-top:4px', text: `💸 꼭 필요하지 않은 지원도 받아요: ${x.extra.join(', ')}` }) : null);
    })),
    h('div', { class: 'panel' }, h('h3', { text: '재원을 어디에 썼나요?' }), bars(Object.entries(r.byType).map(([k, n], i) => ({ label: T[k], n, color: PALETTE[i] })), { total: r.cost || 1, unit: '' })));
}
function stanceRadios(name, val, onPick) {
  return h('div', { class: 'stack', style: 'gap:6px' }, Object.entries(STANCE).map(([k, v]) => h('label', { class: 'check', style: 'margin:0' }, h('input', { type: 'radio', name, checked: val === k, onchange: () => onPick(k) }), h('span', { text: v }))));
}

/* ---------- 학생 ---------- */
function studentView(ctx) {
  let W = { sel: {}, pre: '', stance: '', why: '', hardest: '', change: '', raise: '', role: '', voice: '' };
  let timer = null, shared = {}, unsubS = null, cur = 0;
  const saveNote = h('span', { class: 'muted small' });
  const ev = () => ctx.meta.event || '';
  const budget = () => budgetOf(ctx.meta, W);
  const save = () => {
    clearTimeout(timer); saveNote.textContent = '저장 중…';
    timer = setTimeout(async () => {
      try {
        const result = summary(W.sel, budget(), ev());
        await ctx.save(`work/${ctx.uid}`, { ...W, result });
        if (ctx.meta.share) await ctx.save(`shared/${ctx.uid}`, { sel: W.sel, stance: W.stance, why: W.why, raise: W.raise, result });
        saveNote.textContent = '자동 저장됨';
      } catch { saveNote.textContent = '저장하지 못했어요 (방이 닫혔을 수 있어요)'; }
    }, 600);
  };
  const area = h('div');
  const evBox = h('div');
  const t = tabs(['🏘️ 마을 사람들', '🛠️ 제도 설계', '🧾 결과 보기', '🎭 그 사람이 되어', '⚖️ 내 생각', '👀 친구 설계', '📖 개념 정리'], (i) => { cur = i; draw(); });
  ctx.root.replaceChildren(h('div', { class: 'row' }, h('span', { class: 'sp' }), saveNote), evBox, t.bar, area);
  let loaded = false, lastEv = null;
  ctx.load(`work/${ctx.uid}`).then((v) => { W = { ...W, ...(parse(v) || {}) }; W.sel = W.sel || {}; loaded = true; draw(); });
  ctx.onMeta((m) => {
    evBox.replaceChildren(eventBanner(m) || '');
    if (m.share && !unsubS) unsubS = ctx.sub('shared', (v) => { shared = v || {}; if (cur === 5) draw(); });
    if (!m.share && unsubS) { unsubS(); unsubS = null; shared = {}; }
    if (loaded && lastEv !== null && lastEv !== (m.event || '')) { toast('사회 변화 카드가 바뀌었어요. 결과를 다시 확인해 보세요'); save(); }
    lastEv = m.event || '';
    if (loaded && cur !== 3 && cur !== 4) draw();
  });
  function draw() { if (!loaded) return; [people, design, () => area.replaceChildren(resultPanel(W.sel, budget(), { ev: ev() })), role, opinion, friends, () => area.replaceChildren(conceptPanel())][cur](); }

  function people() {
    area.replaceChildren(h('p', { class: 'muted', text: `새솔 마을에는 ${peopleOf(ev()).length}가구가 살아요. (수업을 위해 만든 가상 인물이에요.) 누가 어떤 어려움을 겪고 있는지 먼저 살펴보세요.` }),
      h('div', { class: 'stack' }, peopleOf(ev()).map((p) => h('div', { class: 'panel', style: 'padding:14px' }, h('div', { class: 'row' }, h('span', { style: 'font-size:28px', text: p.icon }), h('b', { text: p.name })),
        h('p', { style: 'margin:6px 0', text: p.desc }), h('div', {}, p.needs.length ? p.needs.map((n) => h('span', { class: 'tag', style: 'margin:2px', text: NEEDS[n] })) : h('span', { class: 'muted small', text: '지금은 필요한 도움이 없어요' }))))),
      h('div', { class: 'panel', style: 'margin-top:14px' }, h('h3', { text: '설계하기 전, 지금 내 생각은?' }), h('p', { class: 'muted small', style: 'margin-top:-4px', text: '복지 혜택을 모두에게 주는 쪽(보편)과 꼭 필요한 사람에게 모아 주는 쪽(선별) 중 어느 쪽에 더 끌리나요? 설계를 마친 뒤 다시 물어볼게요.' }),
        stanceRadios('pre', W.pre, (k) => { W.pre = k; save(); })),
      h('div', { class: 'row', style: 'margin-top:14px' }, h('span', { class: 'sp' }), h('button', { class: 'btn primary', type: 'button', text: '제도 설계하러 가기 →', onclick: () => t.pick(1) })));
  }
  function design() {
    const meter = h('div', { class: 'panel', style: 'position:sticky;top:8px;z-index:3' });
    const drawMeter = () => {
      const r = evaluate(W.sel, budget(), ev());
      meter.replaceChildren(h('div', { class: 'row' }, h('b', { text: `재원 ${r.cost} / ${budget()}` }), h('span', { class: 'sp' }), h('span', { class: 'muted small', text: `채워진 필요 ${r.met}/${r.total} · 조사 받는 가구 ${r.tested}` })),
        h('div', { class: 'bar-track', style: 'margin-top:6px' }, h('span', { class: 'bar-fill', style: `width:${Math.min(100, (r.cost / budget()) * 100)}%;background:${r.over ? '#ff95a5' : '#90dcca'}` })),
        r.over ? h('p', { class: 'muted small', style: 'margin:4px 0 0;color:var(--bad)', text: '재원을 넘었어요. 제도를 빼거나 대상 범위를 바꿔 보세요.' }) : null);
    };
    drawMeter();
    const raiseBox = ctx.meta.raise ? h('div', { class: 'panel' }, h('h3', { text: '💰 재원 늘리기' }), h('p', { class: 'muted small', style: 'margin-top:-4px', text: '복지에 쓸 돈을 더 걷을 수 있어요. 대신 누군가는 그만큼 더 부담해요. 어떤 방법을 고를까요?' }),
      h('div', { class: 'stack', style: 'gap:6px' }, Object.entries(RAISE).map(([k, o]) => h('label', { class: 'check', style: 'margin:0' },
        h('input', { type: 'radio', name: 'raise', checked: (W.raise || '') === k, onchange: () => { W.raise = k; drawMeter(); save(); } }),
        h('span', { style: 'flex:1' }, h('b', { text: o.label }), o.who ? h('span', { class: 'muted small', text: ' · ' + o.who }) : null), h('b', { class: 'small', text: o.n ? `+${o.n}` : '' })))),
      h('p', { class: 'src', text: '세금·보험료 종류와 부담 방식은 이해를 돕기 위한 단순화예요. 늘어나는 재원 크기는 수업용 단위예요.' })) : null;
    const groups = Object.keys(T).map((ty) => h('div', { style: 'margin-top:16px' },
      h('h3', { style: 'margin-bottom:4px', text: T[ty] }), h('p', { class: 'muted small', style: 'margin:0 0 8px', text: TYPE_INFO[ty] }),
      h('div', { class: 'stack' }, PROGRAMS.filter((pg) => pg.type === ty).map((pg) => {
        const fact = FACTS[pg.id];
        const details = h('details', { class: 'small', style: 'margin-top:8px' }, h('summary', { style: 'cursor:pointer;color:var(--accent)', text: '실제 우리나라에서는?' }), h('p', { style: 'margin:6px 0 0', text: fact[0] }), h('p', { class: 'src', style: 'margin:2px 0 0', text: '출처: ' + fact[1] }));
        return h('div', { class: 'panel', style: 'padding:14px' },
          h('div', { class: 'row' }, h('b', { text: pg.name }), h('span', { class: 'tag', text: T[pg.type] })), h('p', { class: 'muted small', style: 'margin:4px 0 8px', text: pg.what }),
          h('div', { class: 'stack', style: 'gap:6px' }, [['', { label: '시행하지 않음', cost: 0 }], ...Object.entries(pg.opts)].map(([k, o]) => h('label', { class: 'check', style: 'margin:0' },
            h('input', { type: 'radio', name: pg.id, checked: (W.sel[pg.id] || '') === k, onchange: () => { if (k) W.sel[pg.id] = k; else delete W.sel[pg.id]; drawMeter(); save(); } }),
            h('span', { style: 'flex:1' }, o.label, o.test ? h('span', { class: 'tag', style: 'margin-left:6px', text: '🔍 소득·재산 조사' }) : null, o.uni ? h('span', { class: 'tag', style: 'margin-left:6px', text: '보편' }) : null),
            h('b', { class: 'small', text: o.cost ? `재원 ${o.cost}` : '' })))),
          details);
      }))));
    area.replaceChildren(h('p', { class: 'notice', text: '재원은 수업용 단위예요(실제 예산 금액이 아님). 정해진 재원 안에서 제도를 고르고, 대상을 모두에게 할지 필요한 사람에게만 할지 정해요.' }), meter, raiseBox, ...groups,
      h('div', { class: 'row', style: 'margin-top:14px' }, h('button', { class: 'btn', type: 'button', text: '모두 지우기', onclick: () => { if (!confirm('고른 제도를 모두 지울까요?')) return; W.sel = {}; save(); design(); } }), h('span', { class: 'sp' }), h('button', { class: 'btn primary', type: 'button', text: '결과 보기 →', onclick: () => t.pick(2) })));
  }
  function role() {
    const ps = peopleOf(ev()).filter((p) => p.needs.length);
    if (!W.role || !ps.find((p) => p.id === W.role)) W.role = ps[Math.floor(Math.random() * ps.length)].id;
    const p = ps.find((x) => x.id === W.role);
    const r = evaluate(W.sel, budget(), ev()).byPerson[p.id];
    area.replaceChildren(
      h('div', { class: 'panel' }, h('div', { class: 'row' }, h('span', { style: 'font-size:40px', text: p.icon }), h('div', {}, h('b', { text: `나는 지금 ${p.name}이에요` }), h('p', { class: 'muted small', style: 'margin:2px 0 0', text: p.desc })), h('span', { class: 'sp' }),
        h('select', { style: 'width:auto', 'aria-label': '다른 사람 고르기', onchange: (e) => { W.role = e.target.value; save(); role(); } }, ps.map((x) => h('option', { value: x.id, selected: x.id === W.role, text: `${x.icon} ${x.name}` })))),
        h('div', { class: 'small', style: 'margin-top:10px' }, h('b', { text: '내 설계에서 이 사람은: ' }),
          r.met.map((n) => h('span', { class: 'tag', style: 'background:#e4f5ec;margin:2px', text: '✔ ' + NEEDS[n] })), r.unmet.map((n) => h('span', { class: 'tag', style: 'background:#fde9e7;margin:2px', text: '✘ ' + NEEDS[n] })),
          r.tested.length ? h('div', { class: 'muted', style: 'margin-top:4px', text: `🔍 소득·재산 조사를 받아야 해요: ${r.tested.join(', ')}` }) : null)),
      h('div', { class: 'panel' }, h('h3', { text: '이 사람의 목소리로 써 보세요' }), h('p', { class: 'muted small', style: 'margin-top:-4px', text: '이 사람이 마을 회의에서 내 복지 설계에 대해 말한다면? 고마운 점, 아쉬운 점, 조사를 받을 때의 마음 등을 넣어 보세요.' }),
        h('textarea', { maxlength: 600, placeholder: '예: 생계 급여 덕분에 겨울을 날 수 있었어요. 그런데 신청할 때 이웃이 알까 봐 망설였어요…', oninput: (e) => { W.voice = e.target.value; save(); } }, W.voice || '')));
    save();
  }
  function opinion() {
    const r = evaluate(W.sel, budget(), ev());
    const ta = (k, ph) => h('textarea', { maxlength: 600, placeholder: ph, oninput: (e) => { W[k] = e.target.value; save(); } }, W[k] || '');
    area.replaceChildren(
      h('div', { class: 'panel' }, h('h3', { text: '내 설계 요약' }), h('p', { style: 'margin:0', text: `재원 ${r.cost}/${budget()} · 채워진 필요 ${r.met}/${r.total} · 소득·재산 조사를 받는 가구 ${r.tested} · 보편적 제도 비중 ${Math.round(r.uniShare * 100)}%` }),
        W.pre ? h('p', { class: 'muted small', style: 'margin:6px 0 0', text: `설계 전 내 생각: ${STANCE[W.pre]}` }) : null),
      h('div', { class: 'panel' }, h('h3', { text: '설계를 해 본 지금, 보편적 복지와 선별적 복지 중 어느 쪽을 넓혀야 할까요?' }),
        stanceRadios('stance', W.stance, (k) => { W.stance = k; save(); }),
        h('label', { class: 'field', style: 'margin-top:12px' }, h('span', { text: '근거 (설계하면서 알게 된 점을 넣어 보세요)' }), ta('why', '예: 난방비를 모든 가구에 주니 강 씨에게도 갔지만, 조사를 받지 않아도 되니 김 할머니가 신청을 망설일 일이 없다.'))),
      h('div', { class: 'panel' }, h('h3', { text: '더 생각하기' }),
        h('label', { class: 'field' }, h('span', { text: '내 설계에서 가장 아쉬운 사람은 누구이고, 왜 그렇게 됐나요?' }), ta('hardest', '예: 정 씨는 고용 보험에 가입하지 않아서 도움을 못 받았다.')),
        h('label', { class: 'field' }, h('span', { text: '재원이 더 생긴다면 무엇을 바꾸고 싶나요? 그 재원은 누가 부담해야 할까요?' }), ta('change', '예: 고용 보험 대상을 넓히고, 보험료를 소득에 따라 더 걷는다.'))),
      h('div', { class: 'row no-print' }, h('span', { class: 'sp' }), h('button', { class: 'btn', type: 'button', text: '내 설계 보고서 인쇄', onclick: () => present('내 복지 설계 보고서', h('div', { style: 'max-width:900px;margin:0 auto' }, report(W, budget(), ev(), ctx.name))) })));
  }
  function friends() {
    if (!ctx.meta.share) return area.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '선생님이 ‘친구 설계 둘러보기’를 열면 여기에서 친구들의 설계를 익명으로 볼 수 있어요.' })));
    const list = Object.entries(shared).filter(([u]) => u !== ctx.uid).map(([u, v]) => [u, parse(v)]).filter(([, v]) => v?.sel && Object.keys(v.sel).length);
    if (!list.length) return area.replaceChildren(h('p', { class: 'muted', text: '아직 공유된 친구 설계가 없어요.' }));
    const mine = evaluate(W.sel, budget(), ev());
    area.replaceChildren(h('p', { class: 'muted', text: `친구 ${list.length}명의 설계예요. 이름은 가려져 있어요. 내 설계(채워진 필요 ${mine.met}/${mine.total}, 조사 ${mine.tested}가구)와 비교해 보세요.` }),
      h('div', { class: 'grid2' }, list.map(([u, v]) => { const r = evaluate(v.sel, budget(), ev()); return h('div', { class: 'panel', style: 'padding:14px' },
        h('div', { class: 'row' }, h('b', { text: nick(u) }), h('span', { class: 'sp' }), v.stance ? h('span', { class: 'tag', text: STANCE_SHORT[v.stance] }) : null),
        h('div', { class: 'small', style: 'margin:6px 0' }, `채워진 필요 ${r.met}/${r.total} · 조사 ${r.tested}가구 · 보편 ${Math.round(r.uniShare * 100)}% · 재원 ${r.cost}`),
        h('div', {}, PROGRAMS.filter((pg) => v.sel[pg.id]).map((pg) => h('span', { class: 'tag', style: 'margin:2px', text: pg.name.replace(/ \(.+\)$/, '') + (pg.opts[v.sel[pg.id]]?.uni ? '·보편' : pg.opts[v.sel[pg.id]]?.test ? '·선별' : '') }))),
        v.why ? h('p', { class: 'small', style: 'margin:8px 0 0', text: '“' + v.why + '”' }) : null,
        h('button', { class: 'btn small', type: 'button', style: 'margin-top:8px', text: '이 설계 결과 자세히', onclick: () => present(`${nick(u)}의 설계`, h('div', { style: 'max-width:1100px;margin:0 auto' }, resultPanel(v.sel, budget(), { big: true, ev: ev() }))) })); })));
  }
}
function report(w, budget, ev, nameFn) {
  const roleP = peopleOf(ev).find((p) => p.id === w.role);
  return h('div', { class: 'stack' },
    eventBanner({ event: ev }),
    h('div', { class: 'panel' }, h('h3', { text: '고른 제도' }), h('ul', { style: 'margin:0;padding-left:20px' }, PROGRAMS.filter((pg) => w.sel?.[pg.id]).map((pg) => h('li', { text: `${pg.name}: ${pg.opts[w.sel[pg.id]].label}` }))),
      w.raise ? h('p', { class: 'small', style: 'margin:8px 0 0', text: `재원 늘리기: ${RAISE[w.raise]?.label}` }) : null),
    resultPanel(w.sel || {}, budget, { big: true, ev }),
    h('div', { class: 'panel' }, h('h3', { text: '내 생각' }),
      h('p', {}, h('b', { text: '설계 전 → 후: ' }), `${STANCE[w.pre] || '-'} → ${STANCE[w.stance] || '-'}`),
      h('p', {}, h('b', { text: '근거: ' }), w.why || '-'), h('p', {}, h('b', { text: '가장 아쉬운 사람: ' }), w.hardest || '-'), h('p', {}, h('b', { text: '재원이 더 생긴다면: ' }), w.change || '-'),
      roleP ? h('p', { style: 'margin:0' }, h('b', { text: `${roleP.icon} ${roleP.name}의 목소리: ` }), w.voice || '-') : null),
    h('div', { class: 'row no-print' }, h('span', { class: 'sp' }), h('button', { class: 'btn primary', type: 'button', text: '인쇄하기', onclick: () => window.print() })));
}
function summary(sel, budget, ev) { const r = evaluate(sel, budget, ev); return { cost: r.cost, met: r.met, total: r.total, tested: r.tested, uni: Math.round(r.uniShare * 100), fully: r.fullyMet }; }
function conceptPanel() {
  return h('div', { class: 'stack' },
    ...['ins', 'aid', 'svc'].map((k) => h('div', { class: 'panel' }, h('h3', { text: T[k] }), h('p', { style: 'margin:0', text: TYPE_INFO[k] }))),
    h('div', { class: 'panel' }, h('h3', { text: '보편적 복지와 선별적 복지' }),
      h('p', { style: 'margin:0 0 6px' }, h('b', { text: '보편적 복지: ' }), '자격과 조건을 가리지 않고 국민이면 누구나 대상이 돼요. 대상자를 고르는 행정 절차가 간단하고 낙인이 생기지 않지만, 한정된 예산을 효율적으로 쓰지 못할 수 있어요. (예: 무상 의무 교육)'),
      h('p', { style: 'margin:0' }, h('b', { text: '선별적 복지: ' }), '특정 자격이나 조건에 맞는 국민만 대상이 돼요. 도움이 필요한 사람에게 혜택을 모을 수 있어 효율적이지만, 받는 사람에게 사회적 낙인이 생길 수 있어요. (예: 저소득층 긴급 생활 지원금)')),
    h('div', { class: 'panel' }, h('h3', { text: '실제 제도 한눈에 보기 (2026년)' }), h('ul', { style: 'margin:0;padding-left:20px' }, PROGRAMS.map((pg) => h('li', { style: 'margin-bottom:6px' }, h('b', { text: pg.name + ': ' }), FACTS[pg.id][0], h('span', { class: 'src', text: ` (${FACTS[pg.id][1]})` }))))),
    h('p', { class: 'src', text: '출처: 사회와 문화(박윤경 외) Ⅳ-03 복지 국가와 사회 복지 제도의 내용을 바탕으로 정리. 마을 사람, 사회 변화 카드, 재원 단위는 수업을 위해 만든 가상 설정이에요.' }));
}

/* ---------- 선생님 ---------- */
function teacherView(ctx) {
  let works = {};
  let cur = 0;
  const ev = () => ctx.meta.event || '';
  const B = (w) => budgetOf(ctx.meta, w);
  const statsBox = h('div', { class: 'stats' });
  const budgetSel = h('select', { style: 'width:auto', 'aria-label': '재원 크기', onchange: (e) => ctx.setMeta({ budget: Number(e.target.value) }) }, [50, 60, 70, 80, 100].map((n) => h('option', { value: n, text: `재원 ${n}` })));
  const evSel = h('select', { style: 'width:auto', 'aria-label': '사회 변화 카드', onchange: (e) => ctx.setMeta({ event: e.target.value || null }).then(() => toast(e.target.value ? '학생 화면에 사회 변화 카드를 띄웠어요' : '사회 변화 카드를 내렸어요')) },
    [h('option', { value: '', text: '사회 변화 카드 없음' }), ...Object.entries(EVENTS).map(([k, e]) => h('option', { value: k, text: `${e.icon} ${e.name}` }))]);
  const evBox = h('div');
  const area = h('div');
  const t = tabs(['📊 반 전체 설계', '⚖️ 입장과 근거', '🔁 입장 변화', '🎭 그 사람의 목소리', '🧑‍🎓 학생별', '📖 개념 정리'], (i) => { cur = i; draw(); });
  ctx.root.replaceChildren(h('div', { class: 'row', style: 'margin-bottom:12px;flex-wrap:wrap' }, h('h2', { style: 'font-size:22px', text: '새솔 마을 복지 제도 설계' }), h('span', { class: 'sp' }), h('span', { class: 'muted small', text: '학생 재원' }), budgetSel, evSel),
    evBox, statsBox, t.bar, area);
  ctx.onMeta((m) => { budgetSel.value = String(m.budget || 80); evSel.value = m.event || ''; evBox.replaceChildren(eventBanner(m) || ''); draw(); });
  ctx.sub('work', (v) => { works = Object.fromEntries(Object.entries(v || {}).map(([k, x]) => [k, parse(x)]).filter(([, x]) => x)); draw(); });
  ctx.onMembers(() => draw());
  ctx.studentSummary = (uid) => { const w = works[uid]; if (!w?.sel) return null; const r = evaluate(w.sel, B(w), ev()); return h('p', { class: 'small', text: `설계: 재원 ${r.cost}/${B(w)} · 채워진 필요 ${r.met}/${r.total} · 조사 ${r.tested}가구 · 입장 ${STANCE_SHORT[w.pre] || '-'} → ${STANCE_SHORT[w.stance] || '-'}` }); };
  function draw() {
    const ws = Object.entries(works).filter(([, w]) => Object.keys(w.sel || {}).length);
    const rs = ws.map(([, w]) => evaluate(w.sel, B(w), ev()));
    const total = peopleOf(ev()).reduce((t2, p) => t2 + p.needs.length, 0);
    const avg = (f) => (rs.length ? (rs.reduce((t2, r) => t2 + f(r), 0) / rs.length).toFixed(1) : '-');
    statsBox.replaceChildren(stat(ws.length, '설계한 학생'), stat(avg((r) => r.met), `평균 채워진 필요 (/${total})`), stat(avg((r) => r.cost), `평균 쓴 재원 (기본 ${B({})})`), stat(rs.filter((r) => r.over).length, '재원 초과 학생'), stat(avg((r) => r.uniShare * 100) + '%', '평균 보편 비중'));
    [whole, stance, shift, voices, each, () => area.replaceChildren(conceptPanel())][cur](ws, rs);
  }
  function whole(ws, rs) {
    if (!ws.length) return area.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '학생들이 제도를 고르면 여기에 모여요.' })));
    const progBox = () => h('div', { class: 'grid2' }, PROGRAMS.map((pg) => h('div', { class: 'panel', style: 'padding:14px' }, h('div', { class: 'row', style: 'margin-bottom:6px' }, h('b', { text: pg.name }), h('span', { class: 'tag', text: T[pg.type] })),
      bars([...Object.entries(pg.opts).map(([k, o], i) => ({ label: o.label.replace(/ \(.+\)$/, '') + (o.uni ? ' · 보편' : o.test ? ' · 선별' : ''), n: ws.filter(([, w]) => w.sel[pg.id] === k).length, color: PALETTE[i] })), { label: '시행 안 함', n: ws.filter(([, w]) => !w.sel[pg.id]).length, color: '#d5dae3' }], { total: ws.length }))));
    const unmetBox = () => bars(peopleOf(ev()).filter((p) => p.needs.length).map((p) => ({ label: `${p.icon} ${p.name}`, n: rs.filter((r) => r.byPerson[p.id].unmet.length).length, color: '#ff95a5' })).sort((a, b) => b.n - a.n), { total: ws.length, unit: '명' });
    const raised = Object.entries(RAISE).filter(([k]) => k).map(([k, o], i) => ({ label: o.label, n: ws.filter(([, w]) => w.raise === k).length, color: PALETTE[i] }));
    area.replaceChildren(
      h('div', { class: 'row no-print', style: 'margin-bottom:10px' }, h('button', { class: 'btn small', type: 'button', text: '발표 모드 · 제도', onclick: () => present('우리 반이 고른 복지 제도', h('div', { style: 'max-width:1200px;margin:0 auto' }, progBox())) }),
        h('button', { class: 'btn small', type: 'button', text: '발표 모드 · 사각지대', onclick: () => present('우리 반 설계에서 사각지대에 남은 가구', h('div', { style: 'max-width:1000px;margin:0 auto;font-size:20px' }, unmetBox())) }),
        h('button', { class: 'btn small', type: 'button', text: 'CSV 내려받기', onclick: exportCsv })),
      h('div', { class: 'panel' }, h('h3', { text: '사각지대에 남은 학생 설계 수 (가구별)' }), h('p', { class: 'muted small', style: 'margin-top:-4px', text: '필요가 하나라도 채워지지 않은 설계가 몇 개인지 보여 줘요.' }), unmetBox()),
      ctx.meta.raise ? h('div', { class: 'panel' }, h('h3', { text: '💰 재원을 늘린 방법' }), bars(raised, { total: ws.length, unit: '명' })) : null,
      h('h3', { style: 'margin:16px 0 8px', text: '제도별 선택' }), progBox());
  }
  function stance() {
    const all = Object.entries(works).filter(([, w]) => w.stance);
    const body = (big) => h('div', { class: 'stack' }, bars(Object.entries(STANCE).map(([k, v], i) => ({ label: v, n: all.filter(([, w]) => w.stance === k).length, color: ['#ff95a5', '#ffc29a', '#d5dae3', '#a6d8f0', '#99c2ff'][i] }))),
      h('div', { class: 'grid2' }, ['선별 쪽 근거', '보편 쪽 근거'].map((ttl, side) => h('div', { class: 'panel' }, h('h3', { text: ttl }),
        h('ul', { style: `margin:0;padding-left:20px;font-size:${big ? 19 : 15}px` }, all.filter(([, w]) => (side ? Number(w.stance) >= 4 : Number(w.stance) <= 2) && w.why).map(([uid, w]) => h('li', { style: 'margin-bottom:6px' }, w.why, big ? null : h('span', { class: 'muted small', text: ` · ${ctx.name(uid)}` }))))))));
    area.replaceChildren(h('div', { class: 'row', style: 'margin-bottom:10px' }, h('span', { class: 'muted', text: `입장을 고른 학생 ${all.length}명` }), h('span', { class: 'sp' }), h('button', { class: 'btn small', type: 'button', text: '발표 모드 (이름 숨김)', onclick: () => present('보편적 복지 vs 선별적 복지 · 우리 반의 생각', h('div', { style: 'max-width:1200px;margin:0 auto' }, body(true))) })),
      body(false), h('p', { class: 'notice', text: '이어서 토론 보드에서 ‘난방비 지원금을 모든 가구에 줘야 한다’ 같은 쟁점으로 찬반 토론을 할 수 있어요. (교과서 187쪽 사례)' }));
  }
  function shift() {
    const both = Object.entries(works).filter(([, w]) => w.pre && w.stance);
    const n = (f) => both.filter(([, w]) => f(Number(w.stance) - Number(w.pre))).length;
    const grid = (big) => h('table', { class: 't', style: big ? 'font-size:20px' : '' },
      h('thead', {}, h('tr', {}, h('th', { text: '설계 전 ↓ / 후 →' }), Object.keys(STANCE).map((k) => h('th', { text: STANCE_SHORT[k] })))),
      h('tbody', {}, Object.keys(STANCE).map((a) => h('tr', {}, h('th', { text: STANCE_SHORT[a] }), Object.keys(STANCE).map((b) => { const c = both.filter(([, w]) => w.pre === a && w.stance === b).length; return h('td', { style: `text-align:center;${c ? `background:rgba(95,143,90,${Math.min(0.15 + c * 0.12, 0.8)})` : ''}${a === b ? ';outline:1px dashed #aaa' : ''}`, text: c || '' }); })))));
    const body = (big) => h('div', { class: 'stack' }, h('div', { class: 'stats' }, stat(n((d) => d > 0), '보편 쪽으로 이동'), stat(n((d) => d === 0), '그대로'), stat(n((d) => d < 0), '선별 쪽으로 이동')), grid(big));
    area.replaceChildren(h('div', { class: 'row', style: 'margin-bottom:10px' }, h('span', { class: 'muted', text: `설계 전·후 입장을 모두 고른 학생 ${both.length}명` }), h('span', { class: 'sp' }), h('button', { class: 'btn small', type: 'button', text: '발표 모드', onclick: () => present('설계를 해 보고 생각이 바뀌었나요?', h('div', { style: 'max-width:900px;margin:0 auto' }, body(true))) })),
      body(false), h('p', { class: 'muted small', text: '점선 칸은 입장이 그대로인 학생이에요. 색이 진할수록 학생 수가 많아요.' }));
  }
  function voices() {
    const list = Object.entries(works).filter(([, w]) => w.role && w.voice);
    const ps = peopleOf(ev());
    const body = (big) => h('div', { class: 'grid2' }, ps.filter((p) => list.some(([, w]) => w.role === p.id)).map((p) => h('div', { class: 'panel' }, h('h3', { text: `${p.icon} ${p.name}` }),
      h('ul', { style: `margin:0;padding-left:20px;font-size:${big ? 18 : 15}px` }, list.filter(([, w]) => w.role === p.id).map(([uid, w]) => h('li', { style: 'margin-bottom:6px' }, w.voice, big ? null : h('span', { class: 'muted small', text: ` · ${ctx.name(uid)}` })))))));
    if (!list.length) return area.replaceChildren(h('p', { class: 'muted', text: '학생들이 ‘그 사람이 되어’ 글을 쓰면 인물별로 모여요.' }));
    area.replaceChildren(h('div', { class: 'row', style: 'margin-bottom:10px' }, h('span', { class: 'muted', text: `글을 쓴 학생 ${list.length}명` }), h('span', { class: 'sp' }), h('button', { class: 'btn small', type: 'button', text: '발표 모드 (이름 숨김)', onclick: () => present('마을 사람들의 목소리', h('div', { style: 'max-width:1200px;margin:0 auto' }, body(true))) })), body(false));
  }
  function each(ws) {
    if (!ws.length) return area.replaceChildren(h('p', { class: 'muted', text: '아직 설계한 학생이 없어요.' }));
    const pick = h('select', { style: 'max-width:300px' }, ws.map(([uid]) => h('option', { value: uid, text: ctx.name(uid) })));
    const box = h('div');
    const show = () => { const w = works[pick.value]; box.replaceChildren(report(w, B(w), ev(), ctx.name)); };
    pick.onchange = show;
    area.replaceChildren(h('div', { class: 'row', style: 'margin-bottom:10px' }, pick, h('button', { class: 'btn small', type: 'button', text: '✉ 피드백 보내기', onclick: () => ctx.feedback && ctx.feedback(pick.value) })), box); show();
  }
  function exportCsv() {
    const rows = [['학생', ...PROGRAMS.map((p) => p.name), '재원 늘리기', '쓸 수 있는 재원', '쓴 재원', '채워진 필요', '조사 받는 가구', '보편 비중(%)', '설계 전 입장', '설계 후 입장', '근거', '가장 아쉬운 사람', '바꾸고 싶은 점', '맡은 인물', '인물의 목소리']];
    for (const [uid, w] of Object.entries(works)) {
      const r = evaluate(w.sel || {}, B(w), ev());
      rows.push([ctx.name(uid), ...PROGRAMS.map((p) => p.opts[w.sel?.[p.id]]?.label || '시행 안 함'), RAISE[w.raise || '']?.label || '', B(w), r.cost, `${r.met}/${r.total}`, r.tested, Math.round(r.uniShare * 100), STANCE[w.pre] || '', STANCE[w.stance] || '', w.why, w.hardest, w.change, peopleOf(ev()).find((p) => p.id === w.role)?.name || '', w.voice]);
    }
    download(`복지설계실-${ctx.room}.csv`, csv(rows));
  }
}
