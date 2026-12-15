import {
  setup, $, h, toast, newRoomCode, copyText, EMU, ROOT, brand, GOOGLE_SVG, sparkline,
  onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut,
  ref, get, set, update, remove, onValue, serverTimestamp,
} from './common.js';
import { JOBS, CARDS, MOODS, ECON, SOURCES, SPEND_LEVELS } from './data.js';
import {
  won, man, genReturns, pickMood, ratesAt, priceIndex, monthInfo, netWorth, fundPrices, lastPricedMonth, econAt, cardById, monthLabel,
} from './engine.js';
import qrcode from './qr.js';

const root = $('#app');
const fb = setup();
let unsubs = [];
const clearSubs = () => { unsubs.forEach((u) => u()); unsubs = []; };

onAuthStateChanged(fb.auth, (u) => {
  clearSubs();
  if (u && !u.isAnonymous) {
    const code = new URLSearchParams(location.search).get('room');
    code ? roomView(u, code) : roomList(u);
  } else loginView();
});

function nav(code) {
  const p = new URLSearchParams(location.search);
  code ? p.set('room', code) : p.delete('room');
  history.pushState(null, '', '?' + p.toString());
  clearSubs();
  const u = fb.auth.currentUser;
  code ? roomView(u, code) : roomList(u);
}
window.addEventListener('popstate', () => {
  const u = fb.auth.currentUser;
  if (!u || u.isAnonymous) return;
  clearSubs();
  const code = new URLSearchParams(location.search).get('room');
  code ? roomView(u, code) : roomList(u);
});
function studentUrl(code) {
  const u = new URL('student.html', location.href);
  u.search = `?room=${code}${EMU ? '&emu=1' : ''}`;
  return u.toString();
}
const top = (user, extra = []) => h('header', { class: 'top' }, brand('선생님', 'teacher.html' + (EMU ? '?emu=1' : '')), ...extra, h('span', { class: 'sp' }),
  h('span', { class: 'muted', style: 'font-size:14px', text: user.email || '' }),
  h('button', { class: 'btn small', type: 'button', text: '로그아웃', onclick: () => signOut(fb.auth) }));

/* ---------- 로그인 ---------- */
function loginView() {
  const err = h('p', { class: 'notice warn hidden', role: 'alert', style: 'margin:14px 0 0' });
  const btn = h('button', { class: 'gbtn', type: 'button' });
  btn.innerHTML = GOOGLE_SVG; // 고정 SVG
  btn.append(h('span', { text: 'Google 계정으로 시작하기' }));
  btn.addEventListener('click', async () => {
    err.classList.add('hidden');
    try {
      if (EMU) await signInWithCredential(fb.auth, GoogleAuthProvider.credential('{"sub":"teacher1","email":"teacher@example.com","email_verified":true}'));
      else await signInWithPopup(fb.auth, new GoogleAuthProvider());
    } catch (e) {
      console.error(e);
      err.textContent = e.code === 'auth/unauthorized-domain'
        ? '이 주소가 Firebase에 등록되지 않았어요. Authentication > 설정 > 승인된 도메인에 이 사이트 주소를 추가해 주세요.'
        : '로그인하지 못했어요. 잠시 후 다시 시도해 주세요.';
      err.classList.remove('hidden');
    }
  });
  root.replaceChildren(h('div', { class: 'hero' },
    h('header', { class: 'hero-top' }, brand('선생님', 'index.html' + location.search)),
    h('main', { class: 'hero-main' },
      h('section', {},
        h('span', { class: 'eyebrow', text: '🧑‍🏫 선생님 대시보드' }),
        h('h1', {}, '한 달씩 넘기며', h('br'), h('em', { text: '월급 생활' }), '을 함께.'),
        h('p', { class: 'lead', text: '방을 만들고 QR을 띄우면 학생들이 로그인 없이 들어와요. 선생님이 "다음 달"을 누를 때마다 모두에게 월급날이 와요.' }),
        h('div', { class: 'row', style: 'flex-direction:column;align-items:flex-start;gap:10px;font-size:16px' },
          h('span', { text: '📣 금리·물가·경기·시장 분위기를 선생님이 정해요' }),
          h('span', { text: '🏆 실시간 순자산 순위와 학생별 가계부' }),
          h('span', { text: '📺 큰 화면 발표 모드, 결과 CSV' }))),
      h('section', {},
        h('div', { class: 'login-card' },
          h('h2', { style: 'font-size:24px;font-weight:800;margin-bottom:6px', text: '로그인' }),
          h('p', { class: 'muted', style: 'margin:0 0 20px', text: '만든 게임방과 학생 기록은 이 계정에 저장돼요.' }),
          btn, err)))));
}

/* ---------- 방 목록 ---------- */
function roomList(user) {
  const titleIn = h('input', { type: 'text', maxlength: 40, placeholder: '방 이름 (예: 2학년 3반 금융과 경제생활)', 'aria-label': '방 이름' });
  const monthsSel = h('select', { 'aria-label': '게임 기간' }, [12, 24, 36].map((n) => h('option', { value: n, text: `${n}개월` })));
  const loanSel = h('select', { 'aria-label': '학자금대출' }, [[3000000, '학자금 300만'], [6000000, '학자금 600만'], [0, '학자금 없음']].map(([v, t]) => h('option', { value: v, text: t })));
  const make = h('button', { class: 'btn primary', type: 'submit', text: '＋ 게임방 만들기' });
  const list = h('div', {}, h('p', { class: 'muted', text: '불러오는 중…' }));
  root.replaceChildren(top(user),
    h('main', { class: 'dash' },
      h('h2', { style: 'font-size:26px;font-weight:800', text: '월급날 서바이벌 게임방' }),
      h('p', { class: 'muted', style: 'margin:4px 0 0', text: '기간과 학자금대출만 정하면 바로 시작할 수 있어요. 모두 통장 100만 원으로 출발해요.' }),
      h('form', { class: 'create', onsubmit: create },
        h('label', { class: 'field', style: 'margin:0' }, h('span', { text: '방 이름' }), titleIn),
        h('label', { class: 'field', style: 'margin:0' }, h('span', { text: '기간' }), monthsSel),
        h('label', { class: 'field', style: 'margin:0' }, h('span', { text: '출발 빚' }), loanSel),
        make),
      list));

  async function create(e) {
    e.preventDefault();
    make.disabled = true;
    try {
      let code;
      for (let i = 0; i < 6; i++) {
        code = newRoomCode();
        if (!(await get(ref(fb.db, `${ROOT}/${code}/meta`))).exists()) break;
      }
      const title = titleIn.value.trim() || '월급날 ' + new Date().toLocaleDateString('ko-KR');
      const total = Number(monthsSel.value);
      await set(ref(fb.db, `${ROOT}/${code}/meta`), {
        owner: user.uid, title, open: true, askId: false, showRank: true, total, month: 0, phase: 'wait',
        studentLoan: Number(loanSel.value), startCash: 1000000, createdAt: serverTimestamp(),
      });
      await set(ref(fb.db, `teachers/${user.uid}/payday/${code}`), { title, createdAt: serverTimestamp() });
      nav(code);
    } catch (ex) { console.error(ex); toast('방을 만들지 못했어요'); make.disabled = false; }
  }

  unsubs.push(onValue(ref(fb.db, `teachers/${user.uid}/payday`), (s) => {
    const rooms = Object.entries(s.val() || {}).sort((a, b) => (b[1].createdAt || 0) - (a[1].createdAt || 0));
    if (!rooms.length) return list.replaceChildren(h('div', { class: 'card bigcenter' }, h('div', { class: 'emo', text: '💸' }), h('p', { style: 'font-weight:800', text: '아직 만든 게임방이 없어요' }), h('p', { class: 'muted', text: '위에서 첫 방을 만들어 보세요.' })));
    list.replaceChildren(h('h3', { style: 'margin:6px 0 10px', text: `내 게임방 ${rooms.length}개` }),
      h('div', { class: 'room-grid' }, rooms.map(([code, r]) => {
        const del = h('button', { class: 'btn small danger', type: 'button', text: '삭제' });
        del.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          if (!confirm(`"${r.title}" 방과 학생 기록을 모두 지울까요? 되돌릴 수 없어요.`)) return;
          try { await remove(ref(fb.db, `${ROOT}/${code}`)); await remove(ref(fb.db, `teachers/${user.uid}/payday/${code}`)); toast('삭제했어요'); }
          catch (ex) { console.error(ex); toast('삭제하지 못했어요'); }
        });
        return h('div', { class: 'room', role: 'button', tabindex: 0, onclick: () => nav(code), onkeydown: (ev) => ev.key === 'Enter' && nav(code) },
          h('b', { style: 'font-size:17px', text: r.title }),
          h('span', { class: 'code', text: code }),
          h('span', { class: 'muted', style: 'font-size:13px', text: r.createdAt ? new Date(r.createdAt).toLocaleDateString('ko-KR') : '' }),
          h('div', {}, del));
      })));
  }));
}

/* ---------- 게임방 ---------- */
function roomView(user, code) {
  let meta = null;
  let players = {};
  let presenting = false;
  let maskNames = false;
  const form = { mood: 'random', rateD: 0, infl: 0, econ: '', common: '', hint: false };
  const side = h('aside', { class: 'side' });
  const main = h('section', { style: 'display:flex;flex-direction:column;gap:14px' });
  const pres = h('div', { class: 'present hidden' });
  root.replaceChildren(top(user, [h('button', { class: 'btn small', type: 'button', text: '← 방 목록', onclick: () => nav(null) })]), h('main', { class: 't-wrap' }, side, main), pres);

  unsubs.push(onValue(ref(fb.db, `${ROOT}/${code}/meta`), (s) => {
    meta = s.val();
    if (!meta) { main.replaceChildren(h('p', { class: 'notice warn', text: '방을 찾을 수 없어요.' })); side.replaceChildren(); return; }
    if (meta.owner !== user.uid) { main.replaceChildren(h('p', { class: 'notice warn', text: '이 방을 만든 선생님 계정이 아니에요.' })); return; }
    renderSide(); renderMain();
  }, (e) => { console.error(e); main.replaceChildren(h('p', { class: 'notice warn', text: '방을 불러오지 못했어요.' })); }));
  unsubs.push(onValue(ref(fb.db, `${ROOT}/${code}/players`), (s) => { players = s.val() || {}; if (meta) { renderSide(); renderMain(); } }));

  const priced = () => fundPrices(meta, lastPricedMonth(meta, meta.month || 0));
  function rows() {
    const p = priced();
    return Object.entries(players).map(([id, pl]) => {
      let nw = pl.nw || 0, st = null;
      try { st = JSON.parse(pl.state); nw = netWorth(st, p, st.cur?.m ?? st.m).total; } catch { /* 기록이 깨졌으면 저장된 값 */ }
      return { id, ...pl, nw, st };
    }).sort((a, b) => b.nw - a.nw);
  }
  const doneCount = () => Object.values(players).filter((p) => (p.m || 0) >= (meta.month || 0) && meta.month > 0).length;

  function renderSide() {
    const total = meta.total || 12;
    const m = meta.month || 0;
    const n = Object.keys(players).length;
    const done = doneCount();
    const qr = h('div', { class: 'qrbig', style: 'width:180px;margin:6px auto 0' });
    qr.innerHTML = makeQr(studentUrl(code)).createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    qr.firstElementChild?.setAttribute('style', 'width:100%;height:100%;display:block');
    qr.firstElementChild?.setAttribute('aria-label', '학생 접속 QR 코드');
    const joinCard = h('div', { class: 'card', style: 'text-align:center' },
      h('div', { class: 'muted', style: 'font-size:13px;font-weight:700', text: '학생 입장 코드' }),
      h('div', { style: 'font-family:ui-monospace,monospace;font-size:38px;font-weight:800;letter-spacing:.18em;color:#25694d', text: code }), qr,
      h('div', { class: 'row', style: 'justify-content:center;margin-top:10px' },
        h('button', { class: 'btn small', type: 'button', text: '크게 보기', onclick: () => showQr() }),
        h('button', { class: 'btn small', type: 'button', text: '주소 복사', onclick: () => copyText(studentUrl(code)) })));

    const ctrl = h('div', { class: 'card ctrl' });
    if (meta.phase === 'end') {
      ctrl.append(h('h3', { text: '🏁 게임 끝' }), h('p', { class: 'muted', text: `${total}개월을 모두 마쳤어요. 학생들은 최종 결과와 돌아보기를 보고 있어요.` }),
        h('button', { class: 'btn lav', type: 'button', text: '📺 최종 순위 발표', onclick: () => { presenting = true; renderPresent(); } }));
    } else {
      const seg = (key, opts) => h('div', { class: 'seg' }, opts.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(form[key] === v), text: t, onclick: () => { form[key] = v; renderSide(); } })));
      const cardSel = h('select', { 'aria-label': '반 전체 카드' }, h('option', { value: '', text: '없음 (각자 돌발 카드만)' }),
        CARDS.filter((c) => !c.jobs && !c.needFlag).map((c) => h('option', { value: c.id, text: `${c.icon} ${c.title}`, selected: form.common === c.id })));
      cardSel.addEventListener('change', () => { form.common = cardSel.value; });
      const curEcon = econAt(meta, m);
      const nextLabel = m === 0 ? `▶ ${monthLabel(1, total)} 시작하기` : m >= total ? '🏁 마지막 달 마감하고 게임 끝내기' : `▶ ${monthLabel(m + 1, total)}로 넘기기`;
      ctrl.append(
        h('div', { class: 'row', style: 'justify-content:space-between' }, h('span', { class: 'monthbig', text: m ? monthLabel(m, total) : '시작 전' }), h('span', { class: 'muted', text: `${m || 0} / ${total}개월` })),
        m ? h('div', {}, h('div', { class: 'row', style: 'justify-content:space-between;font-size:14px;margin:4px 0' }, h('span', { text: `${monthLabel(m, total)} 마감한 학생` }), h('b', { text: `${done} / ${n}명` })),
          h('div', { class: 'prog' }, h('i', { style: `width:${n ? (done / n) * 100 : 0}%` }))) : h('p', { class: 'muted', style: 'margin:4px 0', text: `입장한 학생 ${n}명` }),
        m < total ? h('div', { style: 'margin-top:14px' },
          h('div', { style: 'font-weight:800;margin-bottom:8px', text: `📣 ${monthLabel(m + 1, total)}에 일어날 일` }),
          h('label', {}, '주식 시장 분위기', seg('mood', [['random', '🎲 랜덤'], ...Object.entries(MOODS).map(([k, v]) => [k, `${v.icon} ${v.label}`])])),
          h('label', { style: 'flex-direction:row;align-items:center;gap:6px;font-weight:700' }, h('input', { type: 'checkbox', checked: form.hint, onchange: (e) => { form.hint = e.target.checked; } }), '학생에게 전망으로 미리 알려 주기'),
          h('label', {}, `기준금리 (지금 ${ratesAt(meta, m).base}%)`, seg('rateD', [[0, '유지'], [0.25, '+0.25%p'], [0.5, '+0.5%p'], [-0.25, '−0.25%p'], [-0.5, '−0.5%p']])),
          h('label', {}, '물가', seg('infl', [[0, '그대로'], [1, '+1%'], [2, '+2%'], [3, '+3%']])),
          h('label', {}, `경기 (지금 ${ECON[curEcon]})`, seg('econ', [['', '유지'], ['boom', '🌞 호황'], ['normal', '⛅ 보통'], ['slump', '🌧️ 침체']])),
          h('label', {}, '반 전체 카드 (모두에게 같은 사건)', cardSel)) : null,
        h('button', { class: 'btn big primary', type: 'button', style: 'margin-top:8px', text: nextLabel, onclick: advance }),
        m > 0 && done < n ? h('p', { class: 'muted', style: 'font-size:13px;margin:8px 0 0', text: '아직 마감하지 않은 학생은 넘기면 기본 선택(보통 소비)으로 자동 마감돼요.' }) : null);
    }

    const opts = h('div', { class: 'card' }, h('h3', { text: '⚙️ 설정' }),
      toggle('학생 입장 허용', meta.open, (v) => update(ref(fb.db, `${ROOT}/${code}/meta`), { open: v })),
      toggle('학번도 받기', meta.askId, (v) => update(ref(fb.db, `${ROOT}/${code}/meta`), { askId: v })),
      toggle('학생에게 순위 보여 주기', meta.showRank, (v) => update(ref(fb.db, `${ROOT}/${code}/meta`), { showRank: v })),
      h('p', { class: 'muted', style: 'font-size:13px;margin:6px 0 0', text: `출발: 통장 ${man(meta.startCash ?? 1000000)} · 학자금대출 ${man(meta.studentLoan ?? 0)}` }),
      h('div', { class: 'row', style: 'margin-top:10px' },
        h('button', { class: 'btn small', type: 'button', text: '📺 발표 모드', onclick: () => { presenting = true; renderPresent(); } }),
        h('button', { class: 'btn small', type: 'button', text: '⬇ CSV', onclick: csv }),
        h('button', { class: 'btn small', type: 'button', text: '📚 출처', onclick: sources })));
    side.replaceChildren(joinCard, ctrl, opts);
  }

  async function advance() {
    const m = meta.month || 0;
    const total = meta.total || 12;
    const n = Object.keys(players).length;
    if (m === 0 && !n && !confirm('아직 입장한 학생이 없어요. 그래도 시작할까요?')) return;
    if (m > 0 && doneCount() < n && !confirm(`${n - doneCount()}명이 아직 ${monthLabel(m, total)}을 마감하지 않았어요. 넘길까요?`)) return;
    const upd = {};
    if (m > 0) {
      const cur = monthInfo(meta, m);
      upd[`months/${m}/ret`] = genReturns(cur.mood || 'flat', cur.rateD || 0, `${code}|ret|${m}`);
    }
    if (m >= total) {
      if (!confirm('게임을 끝낼까요? 학생 화면에 최종 결과가 나와요.')) return;
      upd.phase = 'end';
    } else {
      const next = m + 1;
      const mood = form.mood === 'random' ? pickMood(`${code}|mood|${next}|${Date.now()}`) : form.mood;
      upd[`months/${next}`] = { mood, rateD: form.rateD, infl: form.infl, econ: form.econ, common: form.common, moodHint: !!form.hint };
      upd.month = next; upd.phase = 'play';
      if (next === 1) upd.open = meta.open;
    }
    try {
      await update(ref(fb.db, `${ROOT}/${code}/meta`), upd);
      Object.assign(form, { mood: 'random', rateD: 0, infl: 0, econ: '', common: '', hint: false });
      toast(upd.phase === 'end' ? '게임이 끝났어요!' : `${monthLabel(upd.month, total)}이 시작됐어요`);
    } catch (e) { console.error(e); toast('저장하지 못했어요'); }
  }

  function renderMain() {
    const list = rows();
    const m = meta.month || 0;
    const info = monthInfo(meta, m);
    const avg = (f) => (list.length ? list.reduce((t, r) => t + (f(r) || 0), 0) / list.length : 0);
    const news = [];
    if (m) {
      const rates = ratesAt(meta, m);
      news.push(`기준금리 ${rates.base}% · 예금 ${rates.deposit}% · 신용대출 ${rates.credit}%`);
      news.push(`경기 ${ECON[econAt(meta, m)]} · 물가 지수 ${(priceIndex(meta, m) * 100).toFixed(1)}`);
      if (info.mood) news.push(`이번 달 시장 분위기(선생님만 보임): ${MOODS[info.mood].icon} ${MOODS[info.mood].label}${info.moodHint ? ' · 학생에게 전망 공개' : ''}`);
      if (info.common) news.push(`반 전체 카드: ${cardById(info.common)?.title}`);
    }
    const prevRet = monthInfo(meta, m - 1).ret;
    if (prevRet) news.push(`지난달 결과: 국내 ${prevRet.kr}% · 해외 ${prevRet.us}% · 채권 ${prevRet.bond}%`);
    const jobsCount = Object.keys(JOBS).map((k) => [k, list.filter((r) => r.job === k).length]);
    main.replaceChildren(
      h('div', { class: 'card' }, h('div', { class: 'row', style: 'justify-content:space-between' }, h('h2', { style: 'font-size:24px;font-weight:800', text: meta.title }),
        h('span', { class: 'pill mint', text: meta.phase === 'end' ? '게임 끝' : m ? `${m} / ${meta.total}개월 진행 중` : '시작 전' })),
        h('div', { class: 'grid2', style: 'margin-top:12px;grid-template-columns:repeat(auto-fit,minmax(160px,1fr))' },
          stat('참여 학생', `${list.length}명`), stat('평균 순자산', man(avg((r) => r.nw))), stat('평균 만족도', avg((r) => r.sat).toFixed(0)), stat('직업', jobsCount.map(([k, c]) => `${JOBS[k].icon}${c}`).join(' '))),
        news.length ? h('div', { style: 'margin-top:12px' }, news.map((t) => h('div', { class: 'ev', style: 'padding:8px 12px;margin-bottom:6px;font-size:14.5px', text: t }))) : null),
      h('div', { class: 'card' }, h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:6px' }, h('h3', { style: 'margin:0', text: '🏆 실시간 순위' }), h('span', { class: 'muted', style: 'font-size:13px', text: '이름을 누르면 가계부가 열려요' })),
        list.length ? h('div', { class: 'scroll' }, h('table', { class: 'rank' },
          h('thead', {}, h('tr', {}, ['순위', '이름', '직업', '이번 달', '통장', '순자산', '만족도'].map((t) => h('th', { text: t })))),
          h('tbody', {}, list.map((r, i) => h('tr', { class: 'click', onclick: () => detail(r) },
            h('td', { class: 'medal', text: ['🥇', '🥈', '🥉'][i] || String(i + 1) }),
            h('td', {}, h('b', { text: r.name }), r.sid ? h('span', { class: 'muted', text: ` ${r.sid}` }) : null),
            h('td', { text: `${JOBS[r.job]?.icon || ''} ${JOBS[r.job]?.name || ''}` }),
            h('td', {}, monthBadge(r)),
            h('td', { class: r.cash < 0 ? 'minus' : '', text: man(r.cash) }),
            h('td', { class: r.nw < 0 ? 'minus' : '', style: 'font-weight:800', text: man(r.nw) }),
            h('td', { text: r.sat ?? '' })))))) : h('p', { class: 'muted', text: '아직 입장한 학생이 없어요. 왼쪽 QR을 띄워 주세요.' })));
    if (presenting) renderPresent();
  }
  function monthBadge(r) {
    const m = meta.month || 0;
    if (!m) return h('span', { class: 'pill', text: '대기' });
    if (meta.phase === 'end') return h('span', { class: 'pill lav', text: '끝' });
    if ((r.m || 0) >= m) return h('span', { class: 'pill mint', text: '✓ 마감' });
    if ((r.cm || 0) === m) return h('span', { class: 'pill sun', text: '진행 중' });
    return h('span', { class: 'pill rose', text: '미접속' });
  }

  function detail(r) {
    const st = r.st;
    const dlg = h('dialog', {});
    const close = h('button', { class: 'btn small', type: 'button', text: '닫기', onclick: () => dlg.close() });
    if (!st) { dlg.append(h('p', { text: '기록을 읽지 못했어요.' }), close); }
    else {
      const t = st.tot;
      dlg.append(
        h('div', { class: 'row', style: 'justify-content:space-between' }, h('h2', { style: 'font-size:22px', text: `${r.name} · ${JOBS[st.job].icon} ${JOBS[st.job].name}` }), close),
        h('p', { class: 'muted', text: `순자산 ${won(r.nw)} · 통장 ${won(st.cash)} · 만족도 ${st.sat} · 학자금 ${man(st.loans.student)} · 신용대출 ${man(st.loans.credit)}` }),
        st.hist.length > 1 ? sparkline([0, ...st.hist.map((x) => x.nw)], { w: 640, hgt: 110 }) : null,
        h('div', { class: 'scroll' }, h('table', { class: 'book' },
          h('thead', {}, h('tr', {}, ['달', '실수령', '소비', '통장', '순자산', '만족도', '카드 선택'].map((x) => h('th', { text: x })))),
          h('tbody', {}, [...st.hist].reverse().map((x) => h('tr', {}, h('td', { text: `${monthLabel(x.m, meta.total)}${x.auto ? '(자동)' : ''}` }), h('td', { text: man(x.net) }), h('td', { text: SPEND_LEVELS.find((l) => l.key === x.spend)?.label || '' }), h('td', { text: man(x.cash) }), h('td', { text: man(x.nw) }), h('td', { text: x.sat }), h('td', { class: 'card', text: x.card || '' })))))),
        h('h3', { style: 'margin:14px 0 6px;font-size:16px', text: '모아 보면' }),
        h('p', { class: 'muted', style: 'margin:0', text: `세전 급여 ${man(t.gross)} · 소득세 ${man(t.tax)} · 사회보험 ${man(t.ins)} · 생활비 ${man(t.living)} · 카드·고정 ${man(t.cards)} · 이자 ${man(t.interest)} · 대출이자 ${man(t.loanInt)}` }),
        r.reflect ? h('div', { class: 'notice info', style: 'margin-top:10px' }, h('b', { text: '✍️ 돌아보기: ' }), r.reflect) : null,
        h('div', { class: 'row', style: 'margin-top:14px' }, h('button', { class: 'btn small danger', type: 'button', text: '이 학생 내보내기', onclick: async () => {
          if (!confirm(`${r.name} 학생의 기록을 지울까요?`)) return;
          await remove(ref(fb.db, `${ROOT}/${code}/players/${r.id}`)); dlg.close(); toast('지웠어요');
        } })));
    }
    document.body.append(dlg);
    dlg.addEventListener('close', () => dlg.remove());
    dlg.showModal();
  }

  function renderPresent() {
    if (!presenting) { pres.classList.add('hidden'); return; }
    pres.classList.remove('hidden');
    const list = rows();
    const m = meta.month || 0;
    const info = monthInfo(meta, m);
    const prevRet = monthInfo(meta, m - 1).ret;
    const name = (n) => (maskNames ? (n.length <= 1 ? n : n[0] + '*'.repeat(Math.max(1, n.length - 2)) + (n.length > 2 ? n[n.length - 1] : '')) : n);
    const items = [];
    if (prevRet) items.push(`📊 지난달 시장 ${MOODS[monthInfo(meta, m - 1).mood]?.label || ''}: 국내 ${prevRet.kr}% · 해외 ${prevRet.us}% · 채권 ${prevRet.bond}%`);
    if (info.rateD) items.push(`🏦 기준금리 ${info.rateD > 0 ? '인상' : '인하'} → ${ratesAt(meta, m).base}%`);
    if (info.infl) items.push(`🛒 물가 ${info.infl}% 상승`);
    if (info.econ) items.push(`경기 ${ECON[info.econ]}`);
    if (info.common) items.push(`📣 반 전체 카드: ${cardById(info.common)?.title}`);
    pres.replaceChildren(
      h('div', { class: 'row', style: 'justify-content:space-between' },
        h('h2', { text: meta.phase === 'end' ? '🏁 최종 순위' : m ? `${monthLabel(m, meta.total)}의 순자산 순위` : '월급날 서바이벌' }),
        h('div', { class: 'row' },
          h('button', { class: 'btn small', type: 'button', text: maskNames ? '이름 보이기' : '이름 가리기', onclick: () => { maskNames = !maskNames; renderPresent(); } }),
          h('button', { class: 'btn small', type: 'button', text: '닫기 ✕', onclick: () => { presenting = false; renderPresent(); } }))),
      items.length ? h('div', { class: 'row', style: 'margin-top:12px;font-size:clamp(16px,1.6vw,22px)' }, items.map((t) => h('span', { class: 'pill', style: 'font-size:inherit;padding:6px 14px;background:#fff', text: t }))) : null,
      h('div', { class: 'podium' }, list.slice(0, 10).map((r, i) => h('div', { class: 'p' },
        h('span', { style: 'font-size:1.4em', text: ['🥇', '🥈', '🥉'][i] || `${i + 1}` }),
        h('span', {}, h('b', { text: name(r.name) }), h('span', { class: 'muted', style: 'font-size:.7em', text: `  ${JOBS[r.job]?.icon || ''} ${JOBS[r.job]?.name || ''} · 만족도 ${r.sat ?? ''}` })),
        h('b', { class: r.nw < 0 ? 'minus' : '', text: man(r.nw) })))));
  }

  function showQr() {
    const dlg = h('dialog', { style: 'text-align:center' });
    const qr = h('div', { class: 'qrbig', style: 'width:min(70vh,520px);margin:0 auto' });
    qr.innerHTML = makeQr(studentUrl(code)).createSvgTag({ cellSize: 6, margin: 0, scalable: true });
    qr.firstElementChild?.setAttribute('style', 'width:100%;height:100%;display:block');
    dlg.append(h('div', { style: 'font-family:ui-monospace,monospace;font-size:56px;font-weight:800;letter-spacing:.2em;color:#25694d', text: code }), qr,
      h('p', { class: 'muted', text: studentUrl(code) }), h('button', { class: 'btn', type: 'button', text: '닫기', onclick: () => dlg.close() }));
    document.body.append(dlg);
    dlg.addEventListener('close', () => dlg.remove());
    dlg.showModal();
  }

  function sources() {
    const dlg = h('dialog', {});
    dlg.append(h('h2', { style: 'font-size:22px;margin-bottom:10px', text: '📚 게임에 쓴 숫자와 출처' }),
      h('ul', { class: 'sources' }, SOURCES.map(([k, s, u]) => h('li', {}, h('b', { text: k }), ' — ', h('a', { href: u, target: '_blank', rel: 'noopener', text: s })))),
      h('p', { class: 'muted', style: 'font-size:13.5px', text: '돌발 카드 속 물건값, 펀드 수익률 범위, 중도해지 이율(절반), 실손보험 보장률(80%), 교대근무 수당 범위는 수업용 게임 설정값이에요. 근로소득세는 연간 세액을 12로 나눈 값이라 실제 간이세액표와 조금 다를 수 있어요.' }),
      h('button', { class: 'btn', type: 'button', text: '닫기', onclick: () => dlg.close() }));
    document.body.append(dlg);
    dlg.addEventListener('close', () => dlg.remove());
    dlg.showModal();
  }

  function csv() {
    const list = rows();
    const head = ['순위', '이름', '학번', '직업', '마감한 달', '순자산', '통장', '만족도', '세전급여합', '소득세합', '사회보험합', '생활비합', '카드고정지출합', '이자수익', '대출이자', '학자금잔액', '신용대출잔액', '돌아보기'];
    const lines = [head, ...list.map((r, i) => {
      const t = r.st?.tot || {};
      return [i + 1, r.name, r.sid || '', JOBS[r.job]?.name || '', r.m || 0, r.nw, Math.round(r.cash || 0), r.sat ?? '', Math.round(t.gross || 0), Math.round(t.tax || 0), Math.round(t.ins || 0), Math.round(t.living || 0), Math.round(t.cards || 0), Math.round(t.interest || 0), Math.round(t.loanInt || 0), Math.round(r.st?.loans.student || 0), Math.round(r.st?.loans.credit || 0), r.reflect || ''];
    })];
    const text = '﻿' + lines.map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })), download: `월급날서바이벌_${meta.title}.csv` });
    document.body.append(a); a.click(); a.remove();
  }
}

function toggle(label, on, fn) {
  const b = h('button', { class: 'btn small', type: 'button', 'aria-pressed': String(!!on), style: `width:100%;justify-content:space-between;margin-bottom:6px;${on ? 'background:var(--mintF);border-color:var(--mint)' : ''}` },
    h('span', { text: label }), h('b', { text: on ? '켜짐' : '꺼짐' }));
  b.addEventListener('click', async () => { try { await fn(!on); } catch (e) { console.error(e); toast('바꾸지 못했어요'); } });
  return b;
}
function stat(k, v) { return h('div', { class: 'stat' }, h('small', { text: k }), h('b', { text: v })); }
function makeQr(text) { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q; }
