// 월급날 서바이벌 — 계산 엔진 (화면과 분리된 순수 함수)
import {
  LAW, START_RATES, LIVING, SPEND_LEVELS, JOBS, HOLIDAY_MONTHS, FUNDS, FUND_START, MOODS, CARDS, STRESS_CARD,
} from './data.js';

export const won = (n) => `${Math.round(n || 0).toLocaleString('ko-KR')}원`;
export const man = (n) => {
  const v = Math.round(n || 0);
  const a = Math.abs(v);
  const s = v < 0 ? '-' : '';
  if (a >= 100000000) return `${s}${(a / 100000000).toFixed(2).replace(/\.?0+$/, '')}억 원`;
  if (a >= 10000) return `${s}${(a / 10000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}만 원`;
  return `${s}${a.toLocaleString('ko-KR')}원`;
};
export const monthLabel = (m, total = 12) => (total > 12 ? `${Math.ceil(m / 12)}년차 ${((m - 1) % 12) + 1}월` : `${m}월`);
const r10 = (n) => Math.floor(n / 10) * 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- 난수 (같은 학생·같은 달이면 늘 같은 결과) ---------- */
export function hash(s) {
  let x = 2166136261;
  for (const c of String(s)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; }
  return x;
}
export function rng(seed) {
  let a = typeof seed === 'number' ? seed : hash(seed);
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const uni = (R, a, b) => a + (b - a) * R();
const randInt = (R, a, b) => Math.floor(uni(R, a, b + 1));

/* ---------- 방 설정에서 달별 값 ---------- */
// meta.months[m] = { mood, rateD, infl, econ, common, ret:{kr,us,bond} }
export function monthInfo(meta, m) { return meta?.months?.[m] || {}; }
export function ratesAt(meta, m) {
  let d = 0;
  for (let i = 1; i <= m; i++) d += Number(monthInfo(meta, i).rateD || 0);
  return {
    base: +(START_RATES.base + d).toFixed(2),
    deposit: +(START_RATES.deposit + d).toFixed(2),
    credit: +(START_RATES.credit + d).toFixed(2),
    student: START_RATES.student,
  };
}
export function priceIndex(meta, m) {
  let p = 1;
  for (let i = 1; i <= m; i++) p *= 1 + Number(monthInfo(meta, i).infl || 0) / 100;
  return p;
}
export function econAt(meta, m) {
  for (let i = m; i >= 1; i--) { const e = monthInfo(meta, i).econ; if (e) return e; }
  return 'normal';
}
// k월 말 기준 펀드 가격 (k=0이면 시작 가격)
export function fundPrices(meta, k) {
  const p = { kr: FUND_START, us: FUND_START, bond: FUND_START };
  for (let i = 1; i <= k; i++) {
    const r = monthInfo(meta, i).ret;
    if (!r) continue;
    for (const f of Object.keys(p)) p[f] *= 1 + Number(r[f] || 0) / 100;
  }
  return p;
}
export function lastPricedMonth(meta, upto) {
  let k = 0;
  for (let i = 1; i <= upto; i++) if (monthInfo(meta, i).ret) k = i;
  return k;
}

// 교사가 달을 넘길 때: 지난달 시장 결과 만들기
export function genReturns(mood, rateD, seed) {
  const R = rng(seed);
  const M = MOODS[mood] || MOODS.flat;
  const round1 = (v) => Math.round(v * 10) / 10;
  let bond;
  if (rateD > 0) bond = uni(R, -1.5, -0.8);
  else if (rateD < 0) bond = uni(R, 0.8, 1.5);
  else if (mood === 'crash' || mood === 'bear') bond = uni(R, 0.3, 0.8);
  else bond = uni(R, 0.1, 0.35);
  return { kr: round1(uni(R, ...M.kr)), us: round1(uni(R, ...M.us)), bond: round1(bond) };
}
export function pickMood(seed) {
  const R = rng(seed);
  const x = R();
  return x < 0.08 ? 'rally' : x < 0.33 ? 'bull' : x < 0.68 ? 'flat' : x < 0.92 ? 'bear' : 'crash';
}

/* ---------- 근로소득세 (연간 계산 ÷ 12) ---------- */
export function earnedDeduction(g) {
  if (g <= 5e6) return g * 0.7;
  if (g <= 15e6) return 3.5e6 + (g - 5e6) * 0.4;
  if (g <= 45e6) return 7.5e6 + (g - 15e6) * 0.15;
  if (g <= 100e6) return 12e6 + (g - 45e6) * 0.05;
  return 14.75e6 + (g - 100e6) * 0.02;
}
export function bracketTax(b) {
  const T = [[14e6, 0.06, 0], [50e6, 0.15, 0.84e6], [88e6, 0.24, 6.24e6], [150e6, 0.35, 15.36e6], [300e6, 0.38, 37.06e6], [500e6, 0.4, 94.06e6], [1e9, 0.42, 174.06e6], [Infinity, 0.45, 384.06e6]];
  let lo = 0;
  for (const [hi, rate, add] of T) { if (b <= hi) return add + (b - lo) * rate; lo = hi; }
  return 0;
}
export function incomeTaxAnnual(gross, pensionAnn, insAnn) {
  const earned = gross - earnedDeduction(gross);
  const base = Math.max(0, earned - 1.5e6 - pensionAnn - insAnn);
  const calc = bracketTax(base);
  let credit = calc <= 1.3e6 ? calc * 0.55 : 715000 + (calc - 1.3e6) * 0.3;
  let limit;
  if (gross <= 33e6) limit = 740000;
  else if (gross <= 70e6) limit = Math.max(660000, 740000 - (gross - 33e6) * 0.008);
  else if (gross <= 120e6) limit = Math.max(500000, 660000 - (gross - 70e6) * 0.5);
  else limit = Math.max(200000, 500000 - (gross - 120e6) * 0.5);
  credit = Math.min(credit, limit);
  return { base, calc, credit, tax: Math.max(0, calc - credit - 130000) };
}

/* ---------- 월급명세서 ---------- */
export function baseOf(jobKey, year) {
  const j = JOBS[jobKey];
  const y = clamp(year, 0, 2);
  return j.wage ? Math.round(LAW.minWage[y] * 209) : j.base[y];
}
export function hourlyOf(jobKey, year) {
  const j = JOBS[jobKey];
  return j.wage ? LAW.minWage[clamp(year, 0, 2)] : baseOf(jobKey, year) / 209;
}
function variablePay(jobKey, year, econ, R, expected) {
  const v = JOBS[jobKey].variable;
  if (!v) return { amt: 0, hours: 0 };
  const hr = hourlyOf(jobKey, year) * 1.5;
  if (v.kind === 'shift') {
    const amt = expected ? (v.min + v.max) / 2 : Math.round(uni(R, v.min, v.max) / 1000) * 1000;
    return { amt, hours: 0 };
  }
  const range = v.kind === 'econ' ? v.hours[econ] || v.hours.normal : v.hours;
  const hours = expected ? (range[0] + range[1]) / 2 : randInt(R, range[0], range[1]);
  return { amt: Math.round(hours * hr), hours };
}

export function payslip(jobKey, m, econ, seed) {
  const j = JOBS[jobKey];
  const year = Math.floor((m - 1) / 12);
  const moy = ((m - 1) % 12) + 1;
  const R = rng(seed);
  const base = baseOf(jobKey, year);
  const allow = j.allow.reduce((t, a) => t + a.amt, 0);
  const taxfree = j.taxfree.reduce((t, a) => t + a.amt, 0);
  const holidayName = j.holiday ? HOLIDAY_MONTHS[moy] : null;
  const holiday = holidayName ? Math.round(base * 0.6) : 0;
  const v = variablePay(jobKey, year, econ, R, false);
  const vExp = variablePay(jobKey, year, econ, R, true);
  // 세금·보험의 기준: 한 해 과세 급여를 12로 나눈 값(명절휴가비 포함)
  const annual = (base + allow + vExp.amt) * 12 + (j.holiday ? Math.round(base * 0.6) * 2 : 0);
  const insBase = annual / 12;
  const pension = r10(insBase * (j.pension === 'gov' ? LAW.pensionGov : LAW.pensionNps));
  const health = r10(insBase * LAW.health);
  const ltc = r10(health * LAW.ltcOfHealth);
  const employ = j.employ ? r10((base + allow + v.amt + holiday) * LAW.employ) : 0;
  const it = incomeTaxAnnual(annual, pension * 12, (health + ltc) * 12 + (j.employ ? insBase * LAW.employ * 12 : 0));
  const tax = r10(it.tax / 12);
  const local = r10(tax * LAW.localTax);
  const earn = [
    { label: j.wage ? `기본급 (시급 ${LAW.minWage[clamp(year, 0, 2)].toLocaleString()}원 × 209시간)` : '기본급(봉급)', amt: base },
    ...j.allow.map((a) => ({ label: a.label, amt: a.amt })),
    ...j.taxfree.map((a) => ({ label: `${a.label} (비과세)`, amt: a.amt })),
  ];
  if (j.variable) earn.push({ label: j.variable.label + (v.hours ? ` (${v.hours}시간 × 1.5배)` : ''), amt: v.amt });
  if (holiday) earn.push({ label: `${holidayName} 명절휴가비 (기본급의 60%)`, amt: holiday });
  const ded = [
    { label: j.pension === 'gov' ? '공무원연금 기여금 (9%)' : '국민연금 (4.75%)', amt: pension, kind: 'ins' },
    { label: '건강보험 (3.595%)', amt: health, kind: 'ins' },
    { label: '장기요양보험 (건강보험료의 13.14%)', amt: ltc, kind: 'ins' },
  ];
  if (j.employ) ded.push({ label: '고용보험 (0.9%)', amt: employ, kind: 'ins' });
  ded.push({ label: '근로소득세', amt: tax, kind: 'tax' }, { label: '지방소득세 (소득세의 10%)', amt: local, kind: 'tax' });
  const gross = earn.reduce((t, e) => t + e.amt, 0);
  const deduct = ded.reduce((t, e) => t + e.amt, 0);
  return { m, year, moy, earn, ded, gross, deduct, net: gross - deduct, ins: pension + health + ltc + employ, tax: tax + local, annual };
}

/* ---------- 학생 상태 ---------- */
export function newState(jobKey, opts = {}) {
  const student = Number(opts.studentLoan ?? 3000000);
  return {
    job: jobKey, m: 0, cash: Number(opts.startCash ?? 1000000), sat: 60,
    fixed: {}, inst: [], dep: [], sav: null,
    funds: { kr: { u: 0, cost: 0 }, us: { u: 0, cost: 0 }, bond: { u: 0, cost: 0 } },
    loans: { student, credit: 0 },
    studentPay: student ? amortPay(student, START_RATES.student / 100 / 12, 120) : 0,
    pend: [], flags: {}, used: [], stress: false,
    tot: { gross: 0, net: 0, tax: 0, ins: 0, living: 0, cards: 0, interest: 0, invTax: 0, loanInt: 0, otherTax: 0 },
    hist: [], cur: null, seq: 0,
  };
}
export function amortPay(P, r, n) { return Math.round(r ? (P * r) / (1 - (1 + r) ** -n) : P / n); }

export function depAccrued(d, m, rate) {
  const held = clamp(m - d.start + 1, 0, d.months);
  return d.amt * ((rate ?? d.rate) / 100) * (held / 12);
}
export function savAccrued(s, m, rate) {
  if (!s) return 0;
  // 납입한 각 회차가 m월 말까지 맡겨진 개월 수
  let tot = 0;
  for (let k = 0; k < s.paid; k++) tot += s.monthly * ((rate ?? s.rate) / 100 / 12) * clamp(m - (s.start + k) + 1, 0, s.months - k);
  return tot;
}

export function netWorth(st, prices, m) {
  const mm = m ?? st.m;
  const funds = Object.keys(st.funds).reduce((t, f) => t + st.funds[f].u * (prices?.[f] ?? FUND_START), 0);
  const dep = st.dep.reduce((t, d) => t + d.amt + depAccrued(d, mm) * (1 - LAW.interestTax), 0);
  const sav = st.sav ? st.sav.monthly * st.sav.paid + savAccrued(st.sav, mm) * (1 - LAW.interestTax) : 0;
  const inst = st.inst.reduce((t, i) => t + i.monthly * i.left, 0);
  const debt = st.loans.student + st.loans.credit + inst;
  return { cash: st.cash, dep: dep + sav, funds, debt, total: Math.round(st.cash + dep + sav + funds - debt) };
}

/* ---------- 돌발 카드 뽑기 ---------- */
export function eligible(card, st, moy) {
  if (card.jobs && !card.jobs.includes(st.job)) return false;
  if (card.months && !card.months.includes(moy)) return false;
  if (card.needFlag && !st.flags[card.needFlag]) return false;
  if (card.id === 'car' && st.flags.car) return false;
  if (card.id === 'pet' && st.flags.pet) return false;
  if (card.id === 'insure' && st.flags.insured) return false;
  if (card.id === 'donate' && st.fixed.donate) return false;
  return true;
}
export function drawCard(st, m, seed) {
  const moy = ((m - 1) % 12) + 1;
  const R = rng(seed);
  let pool = CARDS.filter((c) => eligible(c, st, moy));
  const fresh = pool.filter((c) => !st.used.includes(c.id));
  if (fresh.length >= 3) pool = fresh;
  const total = pool.reduce((t, c) => t + (c.weight || 1), 0);
  let x = R() * total;
  for (const c of pool) { x -= c.weight || 1; if (x <= 0) return c; }
  return pool[pool.length - 1];
}
export function cardById(id) { return id === 'stress' ? STRESS_CARD : CARDS.find((c) => c.id === id); }
export function optionBlocked(st, opt) {
  if (opt.needSide && (st.job === 'gov' || st.job === 'fire')) return '공무원은 겸직 허가가 필요해 이번엔 할 수 없어요';
  return '';
}

/* ---------- 한 달 시작 ---------- */
// ctx = { meta, seed } (seed: 방코드+학생 id)
export function beginMonth(st0, m, ctx) {
  const st = structuredClone(st0);
  const { meta, seed } = ctx;
  const moy = ((m - 1) % 12) + 1;
  const econ = econAt(meta, m);
  const rates = ratesAt(meta, m);
  const pi = priceIndex(meta, m);
  const items = []; // 이번 달 자동으로 오간 돈
  const add = (label, amt, kind) => { st.cash += amt; items.push({ label, amt, kind }); };

  // 1) 월급
  const pay = payslip(st.job, m, econ, `${seed}|pay|${m}`);
  add('월급 실수령액', pay.net, 'pay');
  st.tot.gross += pay.gross; st.tot.net += pay.net; st.tot.tax += pay.tax; st.tot.ins += pay.ins;

  // 2) 만기된 예금·적금
  for (const d of [...st.dep]) {
    if (m >= d.start + d.months) {
      const it = depAccrued(d, d.start + d.months - 1);
      const tax = Math.round(it * LAW.interestTax);
      add(`정기예금 만기 (원금 ${man(d.amt)} + 이자 ${won(it)} − 이자소득세 ${won(tax)})`, Math.round(d.amt + it - tax), 'save');
      st.tot.interest += it; st.tot.invTax += tax;
      st.dep = st.dep.filter((x) => x !== d);
    }
  }
  if (st.sav && st.sav.paid >= st.sav.months) {
    const end = st.sav.start + st.sav.months - 1;
    const it = savAccrued(st.sav, end);
    const tax = Math.round(it * LAW.interestTax);
    add(`적금 만기 (납입 ${man(st.sav.monthly * st.sav.paid)} + 이자 ${won(it)} − 세금 ${won(tax)})`, Math.round(st.sav.monthly * st.sav.paid + it - tax), 'save');
    st.tot.interest += it; st.tot.invTax += tax;
    st.sav = null;
  }

  // 3) 꼭 나가는 돈
  for (const l of LIVING.must) {
    const amt = Math.round((l.amt * pi) / 100) * 100;
    add(l.label, -amt, 'living'); st.tot.living += amt;
  }
  for (const f of Object.values(st.fixed)) { if (f.amt) { add(f.label, -f.amt, 'fixed'); st.tot.cards += f.amt; } }
  for (const i of st.inst) { add(`${i.label} (${i.left}회 남음)`, -i.monthly, 'inst'); st.tot.cards += i.monthly; i.left--; }
  st.inst = st.inst.filter((i) => i.left > 0);
  if (st.flags.car && (moy === 6 || moy === 12)) {
    const ct = Math.round((1598 * 140 * 1.3) / 2 / 10) * 10;
    add('자동차세 (1,598cc, 지방교육세 포함 반기분)', -ct, 'tax'); st.tot.otherTax += ct;
  }
  if (st.loans.student > 0) {
    const r = rates.student / 100 / 12;
    const interest = Math.round(st.loans.student * r);
    const payAmt = Math.min(st.studentPay, st.loans.student + interest);
    st.loans.student = Math.max(0, st.loans.student - (payAmt - interest));
    add(`학자금대출 상환 (이자 ${won(interest)} 포함)`, -payAmt, 'loan'); st.tot.loanInt += interest;
  }
  if (st.loans.credit > 0) {
    const interest = Math.round((st.loans.credit * rates.credit) / 100 / 12);
    add(`신용대출 이자 (연 ${rates.credit}%)`, -interest, 'loan'); st.tot.loanInt += interest;
  }
  if (st.sav && st.sav.paid < st.sav.months && st.sav.start < m) {
    add('적금 자동이체', -st.sav.monthly, 'save'); st.sav.paid++;
  }

  // 4) 예약된 일
  const news = [];
  for (const p of st.pend.filter((x) => x.due === m)) {
    if (p.gamble) {
      const R = rng(`${seed}|coin|${m}`);
      const x = R();
      const mult = x < 0.4 ? 0.3 : x < 0.75 ? 1.3 : 2.2;
      add(`코인 결과: ${mult < 1 ? '폭락 😱' : mult < 2 ? '조금 올랐어요' : '대박! 🎉'} (넣은 돈의 ${Math.round(mult * 100)}%)`, Math.round(1000000 * mult), 'card');
      st.sat = clamp(st.sat + (mult < 1 ? -8 : 4), 0, 100);
    } else if (p.chance != null) {
      const ok = rng(`${seed}|lend|${m}`)() < p.chance;
      if (ok) add(p.label, p.cash, 'card'); else { news.push(p.failLabel); if (!p.retried) st.pend.push({ ...p, due: m + 2, retried: true, chance: 0.5 }); }
    } else {
      let amt = p.cash;
      if (p.med && st.flags.insured && amt < 0) amt = Math.round(amt * 0.2);
      add(p.label + (p.med && st.flags.insured ? ' (실손보험으로 80% 돌려받음)' : ''), amt, 'card');
      st.tot.cards += Math.max(0, -amt);
    }
  }
  st.pend = st.pend.filter((x) => x.due !== m);

  // 5) 이번 달 카드
  const cards = [];
  const info = monthInfo(meta, m);
  if (st.stress) cards.push({ id: 'stress', choice: null });
  if (info.common && cardById(info.common)) cards.push({ id: info.common, choice: null, common: true });
  const pc = drawCard(st, m, `${seed}|card|${m}`);
  if (pc && !cards.some((c) => c.id === pc.id)) { cards.push({ id: pc.id, choice: null }); }
  for (const c of cards) if (c.id !== 'stress' && !st.used.includes(c.id)) st.used.push(c.id);
  if (st.used.length > 18) st.used = st.used.slice(-18);
  st.stress = false;

  st.cur = { m, pay, items, cards, spend: null, news, notes: [] };
  return st;
}

/* ---------- 카드 고르기 ---------- */
export function chooseCard(st0, idx, optIdx) {
  const st = structuredClone(st0);
  const c = st.cur.cards[idx];
  if (!c || c.choice != null) return st;
  const card = cardById(c.id);
  const opt = card.options[optIdx];
  if (!opt || optionBlocked(st, opt)) return st;
  c.choice = optIdx;
  const m = st.cur.m;
  const year = Math.floor((m - 1) / 12);
  const log = [];
  if (opt.cash) {
    let amt = opt.cash;
    if (opt.med && st.flags.insured && amt < 0) { amt = Math.round(amt * 0.2); log.push('실손보험으로 80%를 돌려받았어요'); }
    st.cash += amt; if (amt < 0) st.tot.cards += -amt;
    log.push(`${amt > 0 ? '+' : ''}${won(amt)}`);
  }
  if (opt.tax) {
    const rate = opt.tax.kind === 'other' ? LAW.otherIncomeTax : LAW.bizIncomeTax;
    const tax = Math.round(opt.tax.gross * rate);
    st.cash += opt.tax.gross - tax; st.tot.otherTax += tax;
    log.push(`+${won(opt.tax.gross - tax)} (세금 ${won(tax)} 원천징수)`);
  }
  if (opt.wageHours) {
    const pay = Math.round(opt.wageHours * hourlyOf(st.job, year) * 1.5);
    const tax = r10(pay * 0.1); // 근로소득 추가분에 대한 세금·보험 몫을 단순화(약 10%)
    st.cash += pay - tax; st.tot.gross += pay; st.tot.tax += tax;
    log.push(`+${won(pay - tax)} (수당 ${won(pay)}에서 세금·보험 약 10%)`);
  }
  if (opt.inst) { st.inst.push({ ...opt.inst, left: opt.inst.months }); log.push(`다음 달부터 매달 ${won(opt.inst.monthly)} × ${opt.inst.months}회`); }
  if (opt.fixed) {
    const cur = st.fixed[opt.fixed.key]?.amt || 0;
    st.fixed[opt.fixed.key] = { label: opt.fixed.label, amt: cur + opt.fixed.amt };
    log.push(`매달 ${opt.fixed.amt > 0 ? '+' : ''}${won(opt.fixed.amt)} (${opt.fixed.label})`);
  }
  if (opt.flag) st.flags[opt.flag] = true;
  if (opt.pending) st.pend.push({ ...opt.pending, due: m + opt.pending.after });
  if (opt.sat) st.sat = clamp(st.sat + opt.sat, 0, 100);
  c.log = log.join(' · ');
  if (opt.note) c.note = opt.note;
  return st;
}

/* ---------- 돈 굴리기 ---------- */
export function act(st0, action, ctx) {
  const st = structuredClone(st0);
  const { meta } = ctx;
  const m = st.cur?.m ?? st.m;
  const prices = fundPrices(meta, lastPricedMonth(meta, m - 1));
  const rates = ratesAt(meta, m);
  const amt = Math.round(Number(action.amt) || 0);
  const fail = (msg) => ({ st: st0, err: msg });
  switch (action.type) {
    case 'deposit': {
      if (amt < 100000) return fail('정기예금은 10만 원부터 넣을 수 있어요');
      if (amt > st.cash) return fail('통장 잔액보다 많아요');
      st.cash -= amt;
      st.dep.push({ id: ++st.seq, amt, rate: rates.deposit, start: m, months: Number(action.months) || 12 });
      return { st, msg: `정기예금 ${man(amt)} 가입 (연 ${rates.deposit}%, ${action.months || 12}개월)` };
    }
    case 'cancelDep': {
      const d = st.dep.find((x) => x.id === action.id);
      if (!d) return fail('예금을 찾지 못했어요');
      const it = depAccrued(d, m - 1, d.rate * 0.5);
      const tax = Math.round(it * LAW.interestTax);
      st.cash += Math.round(d.amt + it - tax); st.tot.interest += it; st.tot.invTax += tax;
      st.dep = st.dep.filter((x) => x !== d);
      return { st, msg: `중도해지: 이자가 절반으로 줄어 ${won(it - tax)}만 받았어요` };
    }
    case 'savings': {
      if (st.sav) return fail('적금은 하나만 들 수 있어요');
      if (amt < 10000) return fail('적금은 매달 1만 원부터 넣을 수 있어요');
      if (amt > st.cash) return fail('이번 달 첫 납입금이 부족해요');
      st.cash -= amt;
      st.sav = { monthly: amt, rate: rates.deposit, start: m, months: Number(action.months) || 12, paid: 1 };
      return { st, msg: `적금 가입: 매달 ${man(amt)} (연 ${rates.deposit}%)` };
    }
    case 'cancelSav': {
      if (!st.sav) return fail('적금이 없어요');
      const it = savAccrued(st.sav, m - 1, st.sav.rate * 0.5);
      const tax = Math.round(it * LAW.interestTax);
      st.cash += Math.round(st.sav.monthly * st.sav.paid + it - tax); st.tot.interest += it; st.tot.invTax += tax;
      st.sav = null;
      return { st, msg: '적금을 중도해지했어요 (이자 절반)' };
    }
    case 'buy': {
      const f = st.funds[action.fund];
      if (!f) return fail('상품을 찾지 못했어요');
      if (amt < 10000) return fail('1만 원부터 살 수 있어요');
      if (amt > st.cash) return fail('통장 잔액보다 많아요');
      st.cash -= amt; f.u += amt / prices[action.fund]; f.cost += amt;
      return { st, msg: `${FUNDS[action.fund].name} ${man(amt)} 매수` };
    }
    case 'sell': {
      const f = st.funds[action.fund];
      if (!f || f.u <= 0) return fail('가진 상품이 없어요');
      const value = f.u * prices[action.fund];
      const sellAmt = action.all ? value : Math.min(amt, value);
      if (sellAmt < 1) return fail('팔 금액을 적어 주세요');
      const frac = sellAmt / value;
      const cost = f.cost * frac;
      const gain = sellAmt - cost;
      const tax = FUNDS[action.fund].taxed && gain > 0 ? Math.round(gain * LAW.interestTax) : 0;
      f.u -= f.u * frac; f.cost -= cost;
      if (f.u < 1e-6) { f.u = 0; f.cost = 0; }
      st.cash += Math.round(sellAmt - tax); st.tot.invTax += tax;
      return { st, msg: `${FUNDS[action.fund].name} ${man(sellAmt)} 매도${gain >= 0 ? ` (이익 ${won(gain)}` : ` (손실 ${won(-gain)}`}${tax ? `, 세금 ${won(tax)})` : ')'}` };
    }
    case 'borrow': {
      if (amt < 100000) return fail('10만 원부터 빌릴 수 있어요');
      if (st.loans.credit + amt > 20000000) return fail('신용대출 한도(2,000만 원)를 넘어요');
      st.loans.credit += amt; st.cash += amt;
      return { st, msg: `신용대출 ${man(amt)} (연 ${rates.credit}%, 매달 이자)` };
    }
    case 'repay': {
      const kind = action.loan === 'student' ? 'student' : 'credit';
      const pay = Math.min(amt, st.loans[kind], st.cash);
      if (pay <= 0) return fail('갚을 돈이나 대출이 없어요');
      st.loans[kind] -= pay; st.cash -= pay;
      if (kind === 'student' && st.loans.student > 0) {
        const left = Math.max(1, 120 - st.m);
        st.studentPay = amortPay(st.loans.student, START_RATES.student / 100 / 12, left);
      }
      return { st, msg: `${kind === 'student' ? '학자금대출' : '신용대출'} ${man(pay)} 갚음` };
    }
    default: return fail('알 수 없는 동작');
  }
}

/* ---------- 한 달 마감 ---------- */
export function closeMonth(st0, ctx) {
  const st = structuredClone(st0);
  const { meta } = ctx;
  const m = st.cur.m;
  const pi = priceIndex(meta, m);
  // 고르지 않은 카드는 마지막 선택지로
  let tmp = st;
  tmp.cur.cards.forEach((c, i) => {
    if (c.choice == null) {
      const card = cardById(c.id);
      let oi = card.options.length - 1;
      while (oi > 0 && optionBlocked(tmp, card.options[oi])) oi--;
      tmp = chooseCard(tmp, i, oi);
    }
  });
  const s = tmp;
  const lvl = SPEND_LEVELS.find((l) => l.key === s.cur.spend) || SPEND_LEVELS[1];
  s.cur.spend = lvl.key;
  const spend = Math.round((LIVING.choice * lvl.ratio * pi) / 100) * 100;
  s.cash -= spend; s.tot.living += spend;
  s.sat = clamp(s.sat + lvl.sat, 0, 100);
  if (s.cash < 0) {
    const need = Math.ceil(-s.cash / 10000) * 10000;
    s.loans.credit += need; s.cash += need;
    s.cur.notes.push(`통장이 마이너스라 신용대출 ${man(need)}이 자동으로 생겼어요`);
    s.sat = clamp(s.sat - 3, 0, 100);
  }
  if (s.sat < 25) { s.stress = true; s.cur.notes.push('만족도가 너무 낮아요. 다음 달에 스트레스 카드가 나와요!'); }
  const prices = fundPrices(meta, lastPricedMonth(meta, m));
  const nw = netWorth(s, prices, m);
  const cardLog = s.cur.cards.map((c) => { const cd = cardById(c.id); return `${cd.title}: ${cd.options[c.choice]?.label || ''}`; }).join(' / ');
  s.hist.push({ m, nw: nw.total, cash: Math.round(s.cash), sat: s.sat, net: s.cur.pay.net, spend: lvl.key, card: cardLog });
  if (s.hist.length > 40) s.hist = s.hist.slice(-40);
  s.m = m;
  s.cur = null;
  return s;
}

// 접속하지 못한 달은 기본 선택(보통 소비, 카드는 마지막 선택지)으로 자동 처리
export function autoMonth(st, m, ctx) {
  let s = beginMonth(st, m, ctx);
  s.cur.spend = 'normal';
  s = closeMonth(s, ctx);
  s.hist[s.hist.length - 1].auto = true;
  return s;
}
