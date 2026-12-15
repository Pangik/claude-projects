import {
  setup, $, h, toast, ROOM_RE, EMU, ROOT, brand, sparkline,
  signInAnonymously, ref, get, set, update, onValue, serverTimestamp,
} from './common.js';
import { JOBS, JOB_KEYS, LIVING, SPEND_LEVELS, FUNDS, MOODS, ECON, SOURCES, START_RATES } from './data.js';
import {
  won, man, newState, beginMonth, closeMonth, autoMonth, chooseCard, act, netWorth, fundPrices, lastPricedMonth,
  ratesAt, priceIndex, monthLabel, monthInfo, cardById, optionBlocked, payslip, baseOf, depAccrued, savAccrued, econAt,
} from './engine.js';

const root = $('#app');
const fb = setup();
const params = new URLSearchParams(location.search);
const saved = JSON.parse(localStorage.getItem('payday-student') || '{}');
let unsub = null;

joinView();

/* ---------- 입장 ---------- */
function joinView() {
  const room0 = (params.get('room') || saved.room || '').toUpperCase();
  const codeIn = h('input', { type: 'text', value: room0, maxlength: 5, autocomplete: 'off', placeholder: 'K7QM2', 'aria-label': '방 코드', style: 'text-transform:uppercase;font-family:ui-monospace,monospace;letter-spacing:.2em;font-size:24px;text-align:center;min-height:58px' });
  const nameIn = h('input', { type: 'text', value: saved.name || '', maxlength: 20, autocomplete: 'name', placeholder: '예: 홍길동' });
  const sidIn = h('input', { type: 'text', value: saved.sid || '', maxlength: 20, inputmode: 'numeric', placeholder: '예: 20315' });
  const sidField = h('label', { class: 'field hidden' }, h('span', { text: '학번' }), sidIn);
  const err = h('p', { class: 'notice warn hidden', role: 'alert' });
  const go = h('button', { class: 'btn primary big', type: 'submit', text: '입장하기' });
  const form = h('form', { class: 'login-card', style: 'width:min(440px,100%);margin:0 auto' },
    h('div', { style: 'font-size:40px;line-height:1;margin-bottom:10px', text: '💸' }),
    h('h2', { style: 'font-size:26px;font-weight:900;margin-bottom:6px', text: '게임방 들어가기' }),
    h('p', { class: 'muted', style: 'margin:0 0 20px', text: '선생님이 알려준 방 코드와 이름을 적어 주세요.' }),
    h('label', { class: 'field' }, h('span', { text: '방 코드' }), codeIn),
    h('label', { class: 'field' }, h('span', { text: '이름' }), nameIn),
    sidField, err, go);
  root.replaceChildren(h('div', { class: 'hero' },
    h('header', { class: 'hero-top' }, brand('', 'index.html' + (EMU ? '?emu=1' : ''))),
    h('main', { style: 'flex:1;display:grid;place-items:center;padding:10px 18px 60px' }, form)));

  async function peek() {
    const room = codeIn.value.trim().toUpperCase();
    if (!ROOM_RE.test(room)) return;
    try {
      if (!fb.auth.currentUser) await signInAnonymously(fb.auth);
      const meta = (await get(ref(fb.db, `${ROOT}/${room}/meta`))).val();
      sidField.classList.toggle('hidden', !meta?.askId);
    } catch (e) { console.error(e); }
  }
  codeIn.addEventListener('input', () => { if (codeIn.value.trim().length === 5) peek(); });
  if (room0.length === 5) peek();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const room = codeIn.value.trim().toUpperCase();
    const name = nameIn.value.trim();
    const sid = sidIn.value.trim();
    err.classList.add('hidden');
    const showErr = (m) => { err.textContent = m; err.classList.remove('hidden'); go.disabled = false; go.textContent = '입장하기'; };
    if (!ROOM_RE.test(room)) return showErr('방 코드 5자리를 확인해 주세요.');
    if (!name) return showErr('이름을 적어 주세요.');
    go.disabled = true; go.textContent = '연결 중…';
    try {
      const user = fb.auth.currentUser || (await signInAnonymously(fb.auth)).user;
      const meta = (await get(ref(fb.db, `${ROOT}/${room}/meta`))).val();
      if (!meta) return showErr('그런 방이 없어요. 방 코드를 다시 확인해 주세요.');
      const mine = (await get(ref(fb.db, `${ROOT}/${room}/players/${user.uid}`))).val();
      if (!meta.open && !mine) return showErr('선생님이 입장을 닫았어요.');
      if (meta.askId && !sid) { sidField.classList.remove('hidden'); return showErr('이 방은 학번도 적어야 해요.'); }
      localStorage.setItem('payday-student', JSON.stringify({ room, name, sid }));
      if (mine?.state) game(room, user.uid, mine);
      else jobView(room, user.uid, { name, sid }, meta);
    } catch (ex) { console.error(ex); showErr('연결하지 못했어요. 잠시 후 다시 시도해 주세요.'); }
  });
}

/* ---------- 직업 고르기 ---------- */
function jobView(room, uid, me, meta) {
  let pick = null;
  const go = h('button', { class: 'btn primary big', type: 'button', text: '이 직업으로 시작하기', disabled: true });
  const cards = JOB_KEYS.map((k) => {
    const j = JOBS[k];
    const slip = payslip(k, 1, 'normal', 'preview');
    const b = h('button', { class: 'job', type: 'button', 'aria-pressed': 'false' },
      h('div', { class: 'hd' }, h('span', { class: 'ic', style: `background:${j.color}33`, text: j.icon }),
        h('div', {}, h('b', { style: 'font-size:19px', text: j.name }), h('div', { class: 'muted', style: 'font-size:13.5px', text: j.sub }))),
      h('div', { class: 'pay' }, '첫 달 세전 약 ', h('b', { text: man(slip.gross - (slip.earn.find((e) => e.label.includes('명절'))?.amt || 0)) }), ' · 기본급 ', h('b', { text: won(baseOf(k, 0)) })),
      h('ul', {}, j.traits.map((t) => h('li', { text: t }))));
    b.addEventListener('click', () => {
      pick = k;
      for (const x of cardsEl.children) x.setAttribute('aria-pressed', String(x === b));
      go.disabled = false;
    });
    return b;
  });
  const cardsEl = h('div', { class: 'jobs' }, cards);
  go.addEventListener('click', async () => {
    go.disabled = true;
    const st = newState(pick, { studentLoan: meta.studentLoan ?? 3000000, startCash: meta.startCash ?? 1000000 });
    try {
      await set(ref(fb.db, `${ROOT}/${room}/players/${uid}`), {
        name: me.name, sid: me.sid || '', job: pick, joinedAt: serverTimestamp(),
        state: JSON.stringify(st), m: 0, cm: 0, nw: netWorth(st).total, cash: st.cash, sat: st.sat,
      });
      game(room, uid, { name: me.name, sid: me.sid, job: pick, state: JSON.stringify(st) });
    } catch (e) { console.error(e); toast('저장하지 못했어요. 다시 눌러 주세요.'); go.disabled = false; }
  });
  root.replaceChildren(
    h('header', { class: 'top' }, brand(me.name)),
    h('main', { class: 'st-wrap', style: 'max-width:1000px' },
      h('h2', { style: 'font-size:26px;font-weight:900;margin:8px 0 4px', text: '어떤 직업으로 사회생활을 시작할까요?' }),
      h('p', { class: 'muted', style: 'margin:0 0 16px', text: '네 직업 모두 월급은 비슷해요. 대신 수당이 생기는 방식과 위험이 달라요. 게임 중에는 바꿀 수 없어요!' }),
      cardsEl,
      h('p', { class: 'muted', style: 'font-size:13px;margin:14px 0', text: '금액은 2026년 공무원 봉급표, 사회복지시설 인건비 가이드라인, 최저임금 고시를 따랐어요.' }),
      h('div', { style: 'max-width:440px;margin:0 auto' }, go)));
}

/* ---------- 게임 ---------- */
function game(room, uid, mine) {
  let st = JSON.parse(mine.state);
  let meta = null;
  let tab = 'now';
  let step = 0;
  let reflect = mine.reflect || '';
  const seed = `${room}|${uid}`;
  const ctx = () => ({ meta, seed });

  async function save() {
    const prices = fundPrices(meta, lastPricedMonth(meta, st.cur?.m ?? st.m));
    const nw = netWorth(st, prices, st.cur?.m ?? st.m);
    try {
      await update(ref(fb.db, `${ROOT}/${room}/players/${uid}`), {
        state: JSON.stringify(st), m: st.m, cm: st.cur?.m || 0, nw: nw.total, cash: Math.round(st.cash), sat: st.sat, at: serverTimestamp(),
      });
    } catch (e) { console.error(e); toast('저장이 잠시 안 됐어요. 인터넷 연결을 확인해 주세요.'); }
  }

  // 선생님 진행에 맞춰 밀린 달 처리
  function sync() {
    if (!meta) return false;
    const target = meta.month || 0;
    let changed = false;
    if (st.cur && (st.cur.m < target || meta.phase === 'end')) {
      st = closeMonth(st, ctx()); changed = true; toast(`${monthLabel(st.m, meta.total)}은 자동으로 마감했어요`);
    }
    while (!st.cur && st.m < target - 1) { st = autoMonth(st, st.m + 1, ctx()); changed = true; }
    if (!st.cur && st.m < target && meta.phase !== 'end') { st = beginMonth(st, target, ctx()); step = 0; changed = true; }
    if (meta.phase === 'end' && !st.cur && st.m < target) { st = autoMonth(st, target, ctx()); changed = true; }
    return changed;
  }

  if (unsub) unsub();
  unsub = onValue(ref(fb.db, `${ROOT}/${room}/meta`), (s) => {
    meta = s.val();
    if (!meta) { root.replaceChildren(h('div', { class: 'bigcenter' }, h('div', { class: 'emo', text: '🚪' }), h('h2', { text: '방이 사라졌어요' }))); return; }
    if (sync()) save();
    render();
  });

  function prices() { return fundPrices(meta, lastPricedMonth(meta, (st.cur?.m ?? st.m) - (st.cur ? 1 : 0))); }

  function render() {
    const job = JOBS[st.job];
    const m = st.cur?.m ?? st.m;
    const nw = netWorth(st, prices(), m);
    const total = meta.total || 12;
    const head = h('header', { class: 'top' }, brand(`${mine.name} · ${job.icon} ${job.name}`), h('span', { class: 'sp' }),
      h('span', { class: 'pill mint', text: meta.month ? `${Math.min(meta.month, total)} / ${total}개월` : '시작 전' }));
    const status = h('div', { class: 'status' }, h('div', { class: 'statbar' },
      h('div', { class: 'stat' }, h('small', { text: '통장 잔액' }), h('b', { class: st.cash < 0 ? 'minus' : '', text: man(st.cash) })),
      h('div', { class: 'stat' }, h('small', { text: '순자산' }), h('b', { class: nw.total < 0 ? 'minus' : '', text: man(nw.total) })),
      h('div', { class: 'stat' }, h('small', { text: `만족도 ${st.sat}` }), h('div', { class: 'satbar' }, h('i', { style: `width:${st.sat}%` })))));
    const tabs = [['now', meta.phase === 'end' ? '최종 결과' : '이번 달'], ['assets', '내 자산'], ['book', '가계부']];
    if (meta.showRank) tabs.push(['rank', '순위']);
    const tabBar = h('div', { class: 'tabs', role: 'tablist' }, tabs.map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === k), text: t, onclick: () => { tab = k; render(); } })));
    let body;
    if (tab === 'assets') body = assetsView(false);
    else if (tab === 'book') body = bookView();
    else if (tab === 'rank') body = rankView();
    else body = nowView();
    root.replaceChildren(head, h('main', { class: 'st-wrap' }, status, tabBar, body));
  }

  /* ----- 이번 달 ----- */
  function nowView() {
    if (meta.phase === 'end') return finalView();
    if (!meta.month) {
      const j = JOBS[st.job];
      return h('div', { class: 'card bigcenter' }, h('div', { class: 'emo', text: j.icon }),
        h('h2', { style: 'margin:10px 0 6px', text: `${j.name}로 취업 완료!` }),
        h('p', { class: 'muted', text: `통장 ${man(st.cash)}${st.loans.student ? `, 학자금대출 ${man(st.loans.student)}` : ''}으로 시작해요.` }),
        h('p', { class: 'notice info', text: '선생님이 게임을 시작하면 첫 월급날이 와요. 잠시 기다려 주세요!' }));
    }
    if (!st.cur) {
      const last = st.hist[st.hist.length - 1];
      return h('div', { class: 'card bigcenter' }, h('div', { class: 'emo', text: '✅' }),
        h('h2', { style: 'margin:10px 0 6px', text: `${monthLabel(st.m, meta.total)} 마감 완료!` }),
        last ? h('p', { class: 'muted', text: `이번 달 순자산 ${man(last.nw)} · 만족도 ${last.sat}` }) : null,
        h('p', { class: 'notice sun', text: '다른 친구들이 마감하면 선생님이 다음 달을 열어요. 기다리는 동안 내 자산과 가계부를 살펴보세요.' }));
    }
    const steps = ['월급날', '이번 달 사건', '생활비', '돈 굴리기'];
    const stepper = h('div', { class: 'stepper', 'aria-label': `${step + 1}단계 / 4단계` }, steps.map((_, i) => h('span', { class: i < step ? 'on' : i === step ? 'now' : '' })));
    const title = h('h2', { style: 'font-size:22px;font-weight:900;margin-bottom:4px' }, `${monthLabel(st.cur.m, meta.total)} · ${steps[step]}`);
    const views = [payView, eventView, spendView, () => assetsView(true)];
    const canNext = step !== 1 || st.cur.cards.every((c) => c.choice != null);
    const nextBtn = step < 3
      ? h('button', { class: 'btn primary', type: 'button', text: canNext ? '다음 →' : '카드를 골라 주세요', disabled: !canNext, onclick: () => { step++; render(); scrollTo(0, 0); } })
      : h('button', { class: 'btn peach', type: 'button', text: `✔ ${monthLabel(st.cur.m, meta.total)} 마감하기`, onclick: finish });
    const prevBtn = step > 0 ? h('button', { class: 'btn', type: 'button', style: 'flex:0 0 96px', text: '← 이전', onclick: () => { step--; render(); } }) : null;
    return h('div', {}, stepper, title, views[step](), h('div', { class: 'bottom' }, h('div', {}, prevBtn, nextBtn)));
  }

  async function finish() {
    if (!st.cur.spend) { step = 2; render(); return toast('생활비 수준을 먼저 골라 주세요'); }
    st = closeMonth(st, ctx());
    const last = st.hist[st.hist.length - 1];
    await save();
    tab = 'now'; step = 0; render(); scrollTo(0, 0);
    if (last) toast(`${monthLabel(last.m, meta.total)} 마감! 순자산 ${man(last.nw)}`);
  }

  function payView() {
    const p = st.cur.pay;
    const job = JOBS[st.job];
    const rows = [
      h('tr', { class: 'sec' }, h('td', { colspan: 2, text: '받은 돈 (지급)' })),
      ...p.earn.map((e) => h('tr', {}, h('td', { text: e.label }), h('td', { text: won(e.amt) }))),
      h('tr', { class: 'sum' }, h('td', { text: '지급 합계 (세전)' }), h('td', { text: won(p.gross) })),
      h('tr', { class: 'sec' }, h('td', { colspan: 2, text: '떼는 돈 (공제)' })),
      ...p.ded.map((e) => h('tr', {}, h('td', {}, e.label, ' ', h('span', { class: `pill ${e.kind === 'tax' ? 'peach' : 'sky'}`, style: 'font-size:11px;padding:1px 7px', text: e.kind === 'tax' ? '세금' : '사회보험' })), h('td', { class: 'minus', text: '-' + won(e.amt) }))),
      h('tr', { class: 'sum' }, h('td', { text: '공제 합계' }), h('td', { class: 'minus', text: '-' + won(p.deduct) })),
      h('tr', { class: 'net' }, h('td', { text: '💰 실수령액' }), h('td', { text: won(p.net) })),
    ];
    const items = st.cur.items.filter((i) => i.kind !== 'pay');
    const notes = [];
    if (p.moy === 1 && p.year > 0) notes.push(h('p', { class: 'notice ok', text: `🎉 ${p.year + 1}년차가 되어 ${job.wage ? '최저임금이 올라' : '호봉이 올라'} 기본급이 ${won(baseOf(st.job, p.year))}이 됐어요.` }));
    for (const n of st.cur.news || []) notes.push(h('p', { class: 'notice warn', text: n }));
    return h('div', {},
      ...notes,
      h('div', { class: 'card' }, h('h3', {}, '🧾 급여명세서', h('span', { class: 'pill', text: `${job.icon} ${job.name}` })),
        h('table', { class: 'slip' }, rows),
        h('p', { class: 'muted', style: 'font-size:12.5px;margin:10px 0 0', text: '근로소득세는 한 해 급여로 계산한 세금을 12로 나눈 값이에요. 실제 간이세액표와 조금 다를 수 있어요.' })),
      h('div', { class: 'card', style: 'margin-top:14px' }, h('h3', { text: '🏦 통장에서 자동으로 오간 돈' }),
        h('div', { class: 'list' },
          h('div', { class: 'li' }, h('span', { text: '월급 실수령액' }), h('b', { class: 'plus', text: '+' + won(p.net) })),
          items.map((i) => h('div', { class: 'li' }, h('span', { text: i.label }), h('b', { class: i.amt < 0 ? 'minus' : 'plus', text: (i.amt > 0 ? '+' : '') + won(i.amt) }))),
          h('div', { class: 'li' }, h('span', { style: 'font-weight:800', text: '지금 통장 잔액' }), h('b', { text: won(st.cash) }))),
        h('p', { class: 'muted', style: 'font-size:12.5px;margin:8px 0 0', text: `꼭 나가는 생활비는 1인 가구 평균 소비지출(월 168만 9천 원) 중 주거·식료품·교통 몫이에요.${priceIndex(meta, st.cur.m) > 1.0001 ? ` 물가가 올라 ${((priceIndex(meta, st.cur.m) - 1) * 100).toFixed(1)}% 더 들어요.` : ''}` })));
  }

  function eventView() {
    const m = st.cur.m;
    const info = monthInfo(meta, m);
    const prev = monthInfo(meta, m - 1);
    const rates = ratesAt(meta, m);
    const ev = [];
    if (prev.ret) {
      const mood = MOODS[prev.mood] || MOODS.flat;
      ev.push(['📊', `지난달 시장: ${mood.label}`, `국내 주식형 ${sign(prev.ret.kr)}%, 해외 주식형 ${sign(prev.ret.us)}%, 채권형 ${sign(prev.ret.bond)}%`]);
    }
    if (info.rateD) ev.push([info.rateD > 0 ? '⬆️' : '⬇️', `한국은행 기준금리 ${info.rateD > 0 ? '인상' : '인하'} → ${rates.base}%`, `새로 드는 예금·적금 금리 ${rates.deposit}%, 신용대출 금리 ${rates.credit}%로 바뀌어요.`]);
    if (info.infl) ev.push(['🛒', `물가 ${info.infl}% 상승`, '장바구니 물가가 올라 생활비가 더 들어요.']);
    if (info.econ) ev.push([info.econ === 'boom' ? '🌞' : info.econ === 'slump' ? '🌧️' : '⛅', `경기: ${ECON[info.econ]}`, info.econ === 'slump' ? '공장 잔업이 줄고 주식 시장 분위기가 가라앉을 수 있어요.' : info.econ === 'boom' ? '주문이 밀려 잔업이 늘어요.' : '경기가 평소 수준으로 돌아왔어요.']);
    if (info.mood && info.moodHint) ev.push([MOODS[info.mood].icon, '증권가 전망', `이번 달 주식 시장은 ${MOODS[info.mood].label}일 거라는 전망이 많아요.`]);
    return h('div', {},
      ev.length ? h('div', { class: 'card', style: 'margin-bottom:14px' }, h('h3', { text: '📰 이번 달 경제 뉴스' }),
        ev.map(([ic, t, d]) => h('div', { class: 'ev' }, h('span', { class: 'ic', text: ic }), h('div', {}, h('b', { text: t }), h('div', { class: 'muted', style: 'font-size:14.5px', text: d }))))) : null,
      st.cur.cards.map((c, i) => cardView(c, i)));
  }

  function cardView(c, i) {
    const card = cardById(c.id);
    const box = h('div', { class: `dcard${c.common ? ' common' : ''}${c.id === 'stress' ? ' stress' : ''}` },
      h('div', { class: 'cat', text: c.common ? '📣 반 전체 카드' : c.id === 'stress' ? '⚠️ 스트레스 카드' : `🎲 돌발 카드 · ${card.cat}` }),
      h('h4', {}, h('span', { class: 'ic', text: card.icon }), card.title),
      h('p', { text: card.text }));
    const opts = h('div', { class: 'opts' }, card.options.map((o, oi) => {
      const blocked = optionBlocked(st, o);
      const b = h('button', { class: 'opt', type: 'button', 'aria-pressed': String(c.choice === oi), disabled: c.choice != null || !!blocked },
        h('span', { text: o.label }), h('small', { text: blocked || effectHint(o) }));
      b.addEventListener('click', async () => {
        st = chooseCard(st, i, oi);
        await save();
        render();
      });
      return b;
    }));
    box.append(opts);
    if (c.choice != null) {
      box.append(h('div', { class: 'result' }, c.note ? h('div', { style: 'font-weight:700;margin-bottom:2px', text: c.note }) : null, h('span', { text: c.log || '변화 없음' })));
    }
    return box;
  }
  function effectHint(o) {
    const s = [];
    if (o.sat) s.push(`만족도 ${o.sat > 0 ? '+' : ''}${o.sat}`);
    return s.join(' · ');
  }

  function spendView() {
    const pi = priceIndex(meta, st.cur.m);
    const levels = h('div', { class: 'levels' }, SPEND_LEVELS.map((l) => h('button', {
      class: 'level', type: 'button', 'aria-pressed': String(st.cur.spend === l.key),
      onclick: async () => { st.cur.spend = l.key; await save(); render(); },
    }, h('span', { class: 'ic', text: l.icon }), h('b', { text: l.label }), h('span', { class: 'num', style: 'font-weight:700', text: man(LIVING.choice * l.ratio * pi) }), h('small', { text: `만족도 ${l.sat > 0 ? '+' : ''}${l.sat}` }), h('small', { text: l.desc }))));
    const fixed = Object.values(st.fixed).filter((f) => f.amt);
    return h('div', {},
      h('div', { class: 'card' }, h('h3', { text: '🛍️ 이번 달 쓰고 싶은 만큼 고르기' }),
        h('p', { class: 'muted', style: 'margin:0 0 12px;font-size:14.5px', text: '외식·카페·옷·여가 같은 선택 소비예요. 너무 아끼면 만족도가 떨어지고, 만족도가 25 아래로 내려가면 스트레스 카드가 나와요.' }),
        levels,
        h('p', { class: 'muted', style: 'font-size:12.5px;margin:10px 0 0', text: '"보통"은 1인 가구 평균 소비지출에서 주거·식료품·교통을 뺀 금액(월 96만 9천 원)이에요.' })),
      h('div', { class: 'card', style: 'margin-top:14px' }, h('h3', { text: '📌 매달 고정으로 나가는 돈' }),
        h('div', { class: 'list' },
          LIVING.must.map((l) => h('div', { class: 'li' }, h('span', { text: l.label }), h('b', { text: won(Math.round((l.amt * pi) / 100) * 100) }))),
          fixed.map((f) => h('div', { class: 'li' }, h('span', { text: f.label }), h('b', { text: won(f.amt) }))),
          st.inst.map((i) => h('div', { class: 'li' }, h('span', { text: `${i.label} (${i.left}회 남음)` }), h('b', { text: won(i.monthly) }))),
          st.loans.student > 0 ? h('div', { class: 'li' }, h('span', { text: '학자금대출 상환' }), h('b', { text: won(st.studentPay) })) : null)));
  }

  /* ----- 내 자산 (돈 굴리기) ----- */
  function assetsView(inMonth) {
    const m = st.cur?.m ?? st.m;
    const active = !!st.cur && meta.phase !== 'end';
    const p = prices();
    const nw = netWorth(st, p, m);
    const rates = ratesAt(meta, Math.max(1, m));
    const doAct = async (action) => {
      const r = act(st, action, ctx());
      if (r.err) return toast(r.err);
      st = r.st; await save(); toast(r.msg); render();
    };
    const amtBox = (ph, onGo, label, quick = []) => {
      const inp = h('input', { type: 'number', inputmode: 'numeric', min: 0, step: 10000, placeholder: ph, 'aria-label': ph });
      const btn = h('button', { class: 'btn small primary', type: 'button', text: label, disabled: !active, onclick: () => onGo(Number(inp.value)) });
      return h('div', {}, h('div', { class: 'amt' }, inp, btn),
        quick.length ? h('div', { class: 'quick' }, quick.map(([t, v]) => h('button', { type: 'button', text: t, onclick: () => { inp.value = Math.max(0, Math.floor(v() / 10000) * 10000); } }))) : null);
    };
    const summary = h('div', { class: 'card' }, h('h3', { text: '📒 내 자산 한눈에' }),
      h('div', { class: 'list' },
        h('div', { class: 'li' }, h('span', { text: '통장(현금)' }), h('b', { text: won(st.cash) })),
        h('div', { class: 'li' }, h('span', { text: '예금·적금 (세후 이자 포함)' }), h('b', { text: won(nw.dep) })),
        h('div', { class: 'li' }, h('span', { text: '투자 평가액' }), h('b', { text: won(nw.funds) })),
        h('div', { class: 'li' }, h('span', { text: '빚 (대출 + 남은 할부)' }), h('b', { class: 'minus', text: '-' + won(nw.debt) })),
        h('div', { class: 'li' }, h('span', { style: 'font-weight:900', text: '순자산' }), h('b', { style: 'font-size:18px', text: won(nw.total) }))),
      st.hist.length > 1 ? h('div', { style: 'margin-top:10px' }, h('div', { class: 'muted', style: 'font-size:13px', text: '순자산 변화' }), sparkline([0, ...st.hist.map((x) => x.nw)].slice(-37))) : null);

    const left = man(st.cash);
    const depCard = h('div', { class: 'prod' },
      h('div', { class: 'hd' }, h('span', { text: '🐷 정기예금' }), h('span', { class: 'pill mint', text: `연 ${rates.deposit}%` })),
      h('div', { class: 'sub', text: '목돈을 한 번에 맡기고 만기에 이자를 받아요. 이자에서 15.4%를 세금으로 떼요. 중도해지하면 이자가 절반(게임 설정)으로 줄어요.' }),
      st.dep.map((d) => h('div', { class: 'li' }, h('span', { text: `${man(d.amt)} · 연 ${d.rate}% · ${d.months}개월 (${monthLabel(d.start + d.months, meta.total)} 월급날 만기)` }),
        h('button', { class: 'btn small ghost', type: 'button', disabled: !active, text: '중도해지', onclick: () => confirm('중도해지하면 이자가 절반으로 줄어요. 해지할까요?') && doAct({ type: 'cancelDep', id: d.id }) }))),
      (() => {
        const sel = h('select', { 'aria-label': '예금 기간', style: 'flex:0 0 110px' }, h('option', { value: 12, text: '12개월' }), h('option', { value: 6, text: '6개월' }));
        const box = amtBox('맡길 금액(원)', (v) => doAct({ type: 'deposit', amt: v, months: Number(sel.value) }), '가입', [['절반', () => st.cash / 2], ['전부', () => st.cash]]);
        box.firstChild.prepend(sel);
        return box;
      })());
    const savCard = h('div', { class: 'prod' },
      h('div', { class: 'hd' }, h('span', { text: '🌱 적금' }), h('span', { class: 'pill mint', text: `연 ${rates.deposit}%` })),
      h('div', { class: 'sub', text: '매달 정한 금액이 월급날 자동으로 빠져나가 쌓여요. 첫 달에 넣은 돈은 이자를 가장 오래, 마지막 달에 넣은 돈은 한 달치만 받아요.' }),
      st.sav
        ? h('div', {}, h('div', { class: 'li' }, h('span', { text: `매달 ${man(st.sav.monthly)} · ${st.sav.paid}/${st.sav.months}회 납입 · 쌓인 돈 ${man(st.sav.monthly * st.sav.paid)} (+이자 ${won(savAccrued(st.sav, m))})` }),
          h('button', { class: 'btn small ghost', type: 'button', disabled: !active, text: '해지', onclick: () => confirm('적금을 해지하면 이자가 절반으로 줄어요. 해지할까요?') && doAct({ type: 'cancelSav' }) })))
        : (() => {
          const sel = h('select', { 'aria-label': '적금 기간', style: 'flex:0 0 110px' }, h('option', { value: 12, text: '12개월' }), h('option', { value: 6, text: '6개월' }));
          const box = amtBox('매달 넣을 금액(원)', (v) => doAct({ type: 'savings', amt: v, months: Number(sel.value) }), '가입', [['10만', () => 100000], ['20만', () => 200000], ['30만', () => 300000]]);
          box.firstChild.prepend(sel);
          return box;
        })());
    const prev = monthInfo(meta, lastPricedMonth(meta, m - (st.cur ? 1 : 0)));
    const fundCards = Object.entries(FUNDS).map(([k, f]) => {
      const hold = st.funds[k];
      const val = hold.u * p[k];
      const gain = val - hold.cost;
      return h('div', { class: 'prod' },
        h('div', { class: 'hd' }, h('span', { text: `${f.icon} ${f.name}` }), h('span', { class: 'num', text: `1좌 ${Math.round(p[k]).toLocaleString()}원` }),
          prev.ret ? h('span', { class: `pill ${prev.ret[k] >= 0 ? 'mint' : 'rose'}`, text: `지난달 ${sign(prev.ret[k])}%` }) : null),
        h('div', { class: 'sub', text: f.taxNote }),
        hold.u > 0 ? h('div', { class: 'li' }, h('span', { text: `보유 ${won(val)} (산 돈 ${won(hold.cost)})` }), h('b', { class: gain >= 0 ? 'plus' : 'minus', text: `${gain >= 0 ? '+' : ''}${won(gain)}` })) : null,
        amtBox('살 금액(원)', (v) => doAct({ type: 'buy', fund: k, amt: v }), '사기', [['10만', () => 100000], ['50만', () => 500000], ['절반', () => st.cash / 2]]),
        hold.u > 0 ? h('div', { style: 'margin-top:6px' }, amtBox('팔 금액(원)', (v) => doAct({ type: 'sell', fund: k, amt: v }), '팔기'),
          h('button', { class: 'btn small', type: 'button', style: 'margin-top:6px', disabled: !active, text: '전부 팔기', onclick: () => doAct({ type: 'sell', fund: k, all: true }) })) : null);
    });
    const loanCard = h('div', { class: 'prod' },
      h('div', { class: 'hd' }, h('span', { text: '💳 대출' })),
      h('div', { class: 'sub', text: `학자금대출 연 ${START_RATES.student}% (매달 원리금 자동 상환) · 신용대출 연 ${rates.credit}% (매달 이자만 내고, 원금은 직접 갚아요. 한도 2,000만 원)` }),
      h('div', { class: 'li' }, h('span', { text: `학자금대출 잔액 ${won(st.loans.student)}` }), h('b', { text: st.loans.student ? `월 ${won(st.studentPay)}` : '다 갚음 🎉' })),
      st.loans.student > 0 ? amtBox('미리 갚을 학자금(원)', (v) => doAct({ type: 'repay', loan: 'student', amt: v }), '갚기', [['전부', () => Math.min(st.cash, st.loans.student)]]) : null,
      h('div', { class: 'li', style: 'margin-top:8px' }, h('span', { text: `신용대출 잔액 ${won(st.loans.credit)}` }), h('b', { text: st.loans.credit ? `월 이자 약 ${won((st.loans.credit * rates.credit) / 1200)}` : '없음' })),
      st.loans.credit > 0 ? amtBox('갚을 신용대출(원)', (v) => doAct({ type: 'repay', loan: 'credit', amt: v }), '갚기', [['전부', () => Math.min(st.cash, st.loans.credit)]]) : null,
      h('div', { style: 'margin-top:6px' }, amtBox('빌릴 금액(원)', (v) => confirm(`${man(v)}을 연 ${rates.credit}%로 빌릴까요? 매달 이자가 나가요.`) && doAct({ type: 'borrow', amt: v }), '빌리기')));
    return h('div', {},
      inMonth ? h('p', { class: 'notice info', text: `남은 돈 ${left}을 어떻게 굴릴까요? 다 하면 아래 "마감하기"를 눌러요. 통장에 남긴 돈은 이자가 붙지 않아요.` }) : null,
      !active ? h('p', { class: 'notice sun', text: '사고팔기는 월급날(달이 열려 있을 때)에만 할 수 있어요.' }) : null,
      summary,
      h('div', { class: 'card', style: 'margin-top:14px' }, h('h3', { text: '🏦 저축' }), depCard, savCard),
      h('div', { class: 'card', style: 'margin-top:14px' }, h('h3', { text: '📈 투자 (가상 펀드)' }),
        h('p', { class: 'muted', style: 'margin:-4px 0 10px;font-size:13.5px', text: '가격은 이번 달이 끝나야 움직여요. 수익률은 선생님이 고른 시장 분위기에 따라 게임 규칙으로 정해져요.' }), fundCards),
      h('div', { class: 'card', style: 'margin-top:14px' }, h('h3', { text: '🧾 빚 관리' }), loanCard));
  }

  /* ----- 가계부 ----- */
  function bookView() {
    if (!st.hist.length) return h('div', { class: 'card bigcenter' }, h('div', { class: 'emo', text: '📔' }), h('p', { class: 'muted', text: '첫 달을 마감하면 여기에 기록이 쌓여요.' }));
    const t = st.tot;
    return h('div', {},
      h('div', { class: 'card' }, h('h3', { text: '📔 달별 기록' }), h('div', { class: 'scroll' }, h('table', { class: 'book' },
        h('thead', {}, h('tr', {}, ['달', '실수령', '소비', '통장', '순자산', '만족도'].map((x) => h('th', { text: x })))),
        h('tbody', {}, [...st.hist].reverse().flatMap((r) => [
          h('tr', {}, h('td', { text: `${monthLabel(r.m, meta.total)}${r.auto ? ' (자동)' : ''}` }), h('td', { text: man(r.net) }), h('td', { text: SPEND_LEVELS.find((l) => l.key === r.spend)?.label || '' }), h('td', { text: man(r.cash) }), h('td', { text: man(r.nw) }), h('td', { text: r.sat })),
          r.card ? h('tr', {}, h('td', { class: 'card', colspan: 6, text: '🎲 ' + r.card })) : null,
        ]))))),
      h('div', { class: 'card', style: 'margin-top:14px' }, h('h3', { text: '🧮 지금까지 모아 보면' }), totalsList(t)));
  }
  function accruedNote() {
    const it = st.dep.reduce((t, d) => t + depAccrued(d, st.m), 0) + savAccrued(st.sav, st.m);
    if (!it) return null;
    return h('p', { class: 'muted', style: 'font-size:13.5px;margin:8px 0 0', text: `아직 만기가 안 된 예금·적금에 이자 ${won(it)}이 쌓여 있어요. 세금 15.4%를 뺀 ${won(it * 0.846)}을 순자산에 넣어 계산했어요.` });
  }
  function totalsList(t) {
    return h('div', { class: 'list' },
      [['번 돈 (세전 급여)', t.gross], ['낸 세금 (소득세·지방소득세)', -t.tax], ['낸 사회보험료 (연금·건강·고용)', -t.ins], ['생활비', -t.living], ['카드·고정 지출', -t.cards], ['받은 예금·적금 이자 (세전)', t.interest], ['이자·투자에 붙은 세금', -t.invTax], ['그 밖의 세금 (상금·부업·자동차세)', -t.otherTax], ['낸 대출 이자', -t.loanInt]]
        .map(([k, v]) => h('div', { class: 'li' }, h('span', { text: k }), h('b', { class: v < 0 ? 'minus' : '', text: (v < 0 ? '-' : '') + won(Math.abs(v)) }))));
  }

  /* ----- 순위 ----- */
  function rankView() {
    const box = h('div', { class: 'card' }, h('h3', { text: '🏆 우리 반 순위' }), h('p', { class: 'muted', text: '불러오는 중…' }));
    get(ref(fb.db, `${ROOT}/${room}/players`)).then((s) => {
      const list = Object.entries(s.val() || {}).map(([id, p]) => ({ id, ...p })).sort((a, b) => (b.nw || 0) - (a.nw || 0));
      const my = list.findIndex((p) => p.id === uid);
      box.replaceChildren(h('h3', { text: '🏆 우리 반 순위' }),
        my >= 0 ? h('p', { class: 'notice ok', text: `나는 ${list.length}명 중 ${my + 1}등!` }) : null,
        h('table', { class: 'rank' }, h('tbody', {}, list.slice(0, 10).map((p, i) => h('tr', {},
          h('td', { class: 'medal', text: ['🥇', '🥈', '🥉'][i] || `${i + 1}` }),
          h('td', { text: p.id === uid ? `${p.name} (나)` : maskName(p.name) }),
          h('td', { text: JOBS[p.job]?.icon || '' }),
          h('td', { text: man(p.nw) }))))));
    }).catch(() => box.replaceChildren(h('p', { class: 'muted', text: '순위를 불러오지 못했어요.' })));
    return box;
  }

  /* ----- 최종 결과 ----- */
  function finalView() {
    const nw = netWorth(st, prices(), st.m);
    const refl = h('textarea', { rows: 3, maxlength: 300, placeholder: '예: 처음에 폰을 할부로 산 게 끝까지 부담이 됐다. 다음엔 비상금부터 모으겠다.', style: 'width:100%;border:1.5px solid var(--line);border-radius:12px;padding:10px' });
    refl.value = reflect;
    const rankBox = h('div');
    get(ref(fb.db, `${ROOT}/${room}/players`)).then((s) => {
      const list = Object.entries(s.val() || {}).map(([id, p]) => ({ id, ...p })).sort((a, b) => (b.nw || 0) - (a.nw || 0));
      const my = list.findIndex((p) => p.id === uid);
      if (my >= 0) rankBox.append(h('div', { class: 'pill lav', style: 'font-size:16px;padding:6px 14px', text: `🏆 ${list.length}명 중 ${my + 1}등` }));
    }).catch(() => {});
    return h('div', {},
      h('div', { class: 'card bigcenter' }, h('div', { class: 'emo', text: '🏁' }),
        h('h2', { style: 'margin:8px 0', text: `${st.m}개월의 사회생활 끝!` }),
        h('div', { class: 'muted', text: '최종 순자산' }),
        h('div', { style: 'font-size:38px;font-weight:900;letter-spacing:-.04em', class: nw.total < 0 ? 'minus' : '', text: won(nw.total) }),
        meta.showRank ? rankBox : null,
        h('div', { style: 'margin-top:8px', class: 'muted', text: `만족도 ${st.sat} · 통장 ${man(st.cash)} · 예적금 ${man(nw.dep)} · 투자 ${man(nw.funds)} · 빚 ${man(nw.debt)}` }),
        st.hist.length > 1 ? h('div', { style: 'margin-top:14px' }, sparkline([0, ...st.hist.map((x) => x.nw)])) : null),
      h('div', { class: 'card', style: 'margin-top:14px' }, h('h3', { text: '🧮 내 돈은 어디로 갔을까?' }), totalsList(st.tot),
        accruedNote()),
      h('div', { class: 'card', style: 'margin-top:14px' }, h('h3', { text: '✍️ 한 줄 돌아보기' }),
        h('p', { class: 'muted', style: 'margin:0 0 8px;font-size:14.5px', text: '가장 잘한 선택과 아쉬운 선택은 무엇이었나요? 선생님 화면에 함께 보여요.' }), refl,
        h('button', { class: 'btn primary', type: 'button', style: 'margin-top:8px', text: '저장', onclick: async () => {
          reflect = refl.value.trim().slice(0, 300);
          try { await update(ref(fb.db, `${ROOT}/${room}/players/${uid}`), { reflect }); toast('저장했어요'); } catch { toast('저장하지 못했어요'); }
        } })),
      h('details', { class: 'card', style: 'margin-top:14px' }, h('summary', { style: 'font-weight:800;cursor:pointer', text: '📚 게임에 쓴 숫자의 출처' }),
        h('ul', { class: 'sources' }, SOURCES.map(([k, s]) => h('li', {}, h('b', { text: k }), ' — ', s)))));
  }
}

function sign(v) { return `${v > 0 ? '+' : ''}${Number(v).toFixed(1)}`; }
function maskName(n = '') { return n.length <= 1 ? n : n.length === 2 ? n[0] + '*' : n[0] + '*'.repeat(n.length - 2) + n[n.length - 1]; }
