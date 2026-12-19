// 관점 렌즈 연구소 · 사이트 틀 (사회와 문화 사이트들과 같은 구조) (Firebase 연결, 방 만들기, 학생 입장, QR, 그래프)
import { firebaseConfig } from './config.js';
import {
  initializeApp, getAuth, getDatabase, connectDatabaseEmulator, connectAuthEmulator,
  onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut, signInAnonymously,
  ref, get, set, update, remove, push, onValue, serverTimestamp,
} from './firebase.js';
import qrcode from './qr.js';

export { ref, get, set, update, remove, push, onValue, serverTimestamp };

/* ---------- 앱 목록 ---------- */
export const APPS = {
  survey: { name: '우리 반 설문 연구소', icon: '📊', color: '#99c2ff', unit: 'Ⅰ-02~04 사회현상의 연구 방법 · 자료 수집 · 연구 윤리' },
  groups: { name: '나의 소속 집단 지도', icon: '🧭', color: '#90dcca', unit: 'Ⅱ-02 사회 집단과 사회 조직' },
  media: { name: '미디어 메시지 해부실', icon: '🔎', color: '#ff95a5', unit: 'Ⅲ-02 미디어 효과와 미디어 메시지' },
  lens: { name: '관점 렌즈 연구소', icon: '🔍', color: '#ffd45c', unit: '기능론 · 갈등론 · 상징적 상호 작용론 종합 복습' },
  welfare: { name: '복지 제도 설계실', icon: '🏛️', color: '#ffdf82', unit: 'Ⅳ-03 복지 국가와 사회 복지 제도' },
};

/* ---------- Firebase ---------- */
export const EMU = new URLSearchParams(location.search).has('emu');
let FB = null;
export function setup() {
  if (FB) return FB;
  const cfg = EMU
    ? { apiKey: 'demo', projectId: 'demo-board', databaseURL: 'http://127.0.0.1:9000?ns=demo-board-default-rtdb' }
    : firebaseConfig;
  const app = initializeApp(cfg);
  const auth = getAuth(app);
  const db = getDatabase(app);
  if (EMU) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectDatabaseEmulator(db, '127.0.0.1', 9000);
  }
  FB = { app, auth, db };
  return FB;
}
const emuQ = (pre = '?') => (EMU ? pre + 'emu=1' : '');

/* ---------- 작은 도구 ---------- */
// replaceChildren/append에 배열·null을 넘겨도 되게 (배열은 펼치고 null·false는 건너뜀)
for (const fn of ['replaceChildren', 'append']) {
  const orig = Element.prototype[fn];
  Element.prototype[fn] = function (...a) { return orig.apply(this, a.flat(Infinity).filter((x) => x != null && x !== false)); };
}
export const $ = (s, el = document) => el.querySelector(s);
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v; // 코드 안의 고정 문자열에만 사용
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c);
  return el;
}
export function toast(msg) {
  const t = h('div', { class: 'toast', role: 'status', text: msg });
  document.body.append(t);
  setTimeout(() => t.remove(), 2300);
}
export const ROOM_RE = /^[A-Z2-9]{5}$/;
export function newRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (const n of crypto.getRandomValues(new Uint32Array(5))) s += chars[n % chars.length];
  return s;
}
export function uid8() {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  let s = '';
  for (const n of crypto.getRandomValues(new Uint32Array(8))) s += chars[n % chars.length];
  return s;
}
export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('복사했어요'); } catch { toast('복사하지 못했어요'); }
}
export const parse = (v) => { try { return v?.data ? JSON.parse(v.data) : null; } catch { return null; } };
export const pack = (obj) => ({ data: JSON.stringify(obj), updatedAt: serverTimestamp() });
export function download(name, text, type = 'text/csv;charset=utf-8') {
  const blob = new Blob([type.startsWith('text/csv') ? '\ufeff' + text : text], { type });
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
}
export function csv(rows) {
  return rows.map((r) => r.map((c) => {
    const s = String(c ?? '');
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(',')).join('\n');
}
// 학생끼리 보는 익명 이름 (같은 방에서는 늘 같은 이름)
const ANIMALS = ['고래', '수달', '여우', '판다', '부엉이', '다람쥐', '펭귄', '고양이', '사슴', '토끼', '거북이', '돌고래', '코알라', '너구리', '참새', '두루미', '해달', '알파카', '물범', '오리', '하마', '기린', '고슴도치', '햄스터', '까치', '치타', '미어캣'];
export function nick(id, room) {
  let x = 2166136261;
  for (const c of id + room) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; }
  return `익명 ${ANIMALS[x % ANIMALS.length]} ${(Math.floor(x / ANIMALS.length) % 90) + 10}`;
}

/* ---------- 그래프 ---------- */
export const PALETTE = ['#99c2ff', '#ff95a5', '#90dcca', '#ffdf82', '#b7a3e3', '#ffc29a', '#a6d8f0', '#d6c2a8'];
// rows: [{label, n, color?}]
export function bars(rows, { total, unit = '명' } = {}) {
  const T = total ?? rows.reduce((t, r) => t + r.n, 0);
  return h('div', { class: 'bars' }, rows.map((r, i) => {
    const pct = T ? Math.round((r.n / T) * 100) : 0;
    return h('div', { class: 'bar-row', title: `${r.label}: ${r.n}${unit} (${pct}%)` },
      h('span', { text: r.label }),
      h('span', { class: 'bar-track' }, h('span', { class: 'bar-fill', style: `width:${T ? (r.n / T) * 100 : 0}%;background:${r.color || PALETTE[i % PALETTE.length]}` })),
      h('span', { class: 'bar-num', text: `${r.n}${unit} · ${pct}%` }));
  }));
}
export function stat(n, label) { return h('div', { class: 'stat' }, h('b', { text: String(n) }), h('span', { text: label })); }

export function present(title, body) {
  const close = h('button', { class: 'btn close', type: 'button', text: '✕ 닫기' });
  const box = h('div', { class: 'present', role: 'dialog', 'aria-label': title }, close, h('h2', { text: title }), body);
  const end = () => { box.remove(); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') end(); };
  close.onclick = end;
  document.addEventListener('keydown', esc);
  document.body.append(box);
  return end;
}

function qrBox(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const box = h('div', { class: 'qrbox' });
  box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); // 라이브러리가 만든 SVG
  box.firstElementChild?.setAttribute('aria-label', '학생 접속 QR 코드');
  return box;
}

export function brand(app, sub, href) {
  const A = APPS[app.key];
  return h(href ? 'a' : 'span', { class: 'brand', href },
    h('span', { class: 'ic', style: `background:${A.color}`, text: A.icon }),
    h('b', { text: A.name }), sub ? h('small', { text: sub }) : null);
}

const GOOGLE_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

/* ---------- 첫 화면 ---------- */
export function landing(app) {
  const A = APPS[app.key];
  document.documentElement.style.setProperty('--accentS', A.color);
  const q = location.search;
  document.body.replaceChildren(h('div', { class: 'hero' },
    h('header', { class: 'hero-top row' }, brand(app, '', 'index.html' + q), h('span', { class: 'sp' }), h('a', { class: 'btn small', href: 'teacher.html' + q, text: '선생님 로그인' })),
    h('main', { class: 'hero-main' },
      h('section', {},
        h('span', { class: 'eyebrow', text: `사회와 문화 · ${A.unit}` }),
        h('h1', { html: app.headline }),
        h('p', { class: 'lead', text: app.lead }),
        h('div', { class: 'enter' },
          h('a', { class: 'main', href: 'student.html' + q }, h('span', { class: 'ic', text: '🙋' }), h('b', { text: '학생으로 참여하기' }), h('span', { text: '방 코드와 이름만 있으면 돼요' })),
          h('a', { href: 'teacher.html' + q }, h('span', { class: 'ic', text: '🧑‍🏫' }), h('b', { text: '선생님 대시보드' }), h('span', { text: 'Google 로그인 후 방 만들기' })))),
      h('section', { class: 'art', 'aria-hidden': 'true' }, app.art ? app.art() : null)),
    app.features ? h('section', { class: 'features' },
      h('h2', { text: '수업에서 이렇게 써요' }),
      h('div', { class: 'feat-grid' }, app.features.map(([ic, t, d]) => h('div', { class: 'feat' }, h('span', { class: 'fic', text: ic }), h('b', { text: t }), h('p', { text: d }))))) : null,
    h('footer', { class: 'foot', text: app.footer || `고등학교 「사회와 문화」(박윤경 외) ${A.unit} 단원 수업용 · 학생은 로그인 없이 방 코드로 참여해요` })));
}

/* ---------- 선생님 ---------- */
export function runTeacher(app) {
  const fb = setup();
  const A = APPS[app.key];
  document.documentElement.style.setProperty('--accentS', A.color);
  const root = $('#app');
  let subs = [];
  const clear = () => { subs.forEach((u) => u()); subs = []; };
  const P = (code) => `socio/${app.key}/${code}`;
  const LIST = (uid) => `teachers/${uid}/socio-${app.key}`;

  onAuthStateChanged(fb.auth, (u) => {
    clear();
    if (u && !u.isAnonymous) route(u); else login();
  });
  window.addEventListener('popstate', () => { const u = fb.auth.currentUser; if (u && !u.isAnonymous) { clear(); route(u); } });
  function route(u) { const c = new URLSearchParams(location.search).get('room'); c ? roomView(u, c) : list(u); }
  function nav(code) {
    const p = new URLSearchParams(location.search);
    code ? p.set('room', code) : p.delete('room');
    history.pushState(null, '', '?' + p.toString());
    clear(); route(fb.auth.currentUser);
  }

  function login() {
    const err = h('p', { class: 'notice warn hidden', role: 'alert' });
    const btn = h('button', { class: 'gbtn', type: 'button', html: GOOGLE_SVG }, h('span', { text: 'Google 계정으로 시작하기' }));
    btn.onclick = async () => {
      err.classList.add('hidden');
      try {
        if (EMU) await signInWithCredential(fb.auth, GoogleAuthProvider.credential('{"sub":"teacher1","email":"teacher@example.com","email_verified":true}'));
        else await signInWithPopup(fb.auth, new GoogleAuthProvider());
      } catch (e) {
        console.error(e);
        err.textContent = e.code === 'auth/unauthorized-domain'
          ? '이 주소가 Firebase에 등록되지 않았어요. Authentication > 설정 > 승인된 도메인에 사이트 주소를 추가해 주세요.'
          : '로그인하지 못했어요. 잠시 후 다시 시도해 주세요.';
        err.classList.remove('hidden');
      }
    };
    root.replaceChildren(h('div', { class: 'hero' },
      h('header', { class: 'hero-top' }, brand(app, '선생님', 'index.html' + location.search)),
      h('main', { class: 'hero-main' },
        h('section', {},
          h('span', { class: 'eyebrow', text: '선생님 대시보드' }),
          h('h1', { text: A.name }),
          h('div', { class: 'stack' }, app.teacherPoints.map(([ic, t]) => h('div', { class: 'row', style: 'font-size:16px' }, h('span', { style: 'font-size:22px', text: ic }), h('span', { text: t }))))),
        h('section', {}, h('div', { class: 'login-card' },
          h('h2', { style: 'font-size:24px;margin-bottom:6px', text: '로그인' }),
          h('p', { class: 'muted', style: 'margin:0 0 18px', text: '만든 방과 학생 활동은 이 계정에 저장돼요. 학생은 로그인하지 않아요.' }),
          btn, err)))));
  }

  function list(user) {
    const titleIn = h('input', { type: 'text', maxlength: 40, placeholder: `방 이름 (예: 2학년 3반 · ${A.name})`, 'aria-label': '방 이름' });
    const make = h('button', { class: 'btn primary', type: 'submit', text: '＋ 방 만들기' });
    const box = h('div', {}, h('p', { class: 'muted', text: '불러오는 중…' }));
    root.replaceChildren(
      h('header', { class: 'top' }, brand(app, '선생님', 'index.html' + location.search), h('span', { class: 'sp' }),
        h('span', { class: 'muted small', text: user.email || '' }),
        h('button', { class: 'btn small', type: 'button', text: '로그아웃', onclick: () => signOut(fb.auth) })),
      h('main', { class: 'wrap' },
        h('h2', { style: 'font-size:24px', text: `안녕하세요, ${user.displayName || '선생님'} 👋` }),
        h('p', { class: 'muted', style: 'margin:4px 0 0', text: app.listHint }),
        h('form', { class: 'create', onsubmit: create }, h('b', { text: '새 방' }), titleIn, make),
        box));
    async function create(e) {
      e.preventDefault(); make.disabled = true;
      try {
        let code;
        for (let i = 0; i < 6; i++) { code = newRoomCode(); if (!(await get(ref(fb.db, P(code) + '/meta'))).exists()) break; }
        const title = titleIn.value.trim() || A.name + ' ' + new Date().toLocaleDateString('ko-KR');
        await set(ref(fb.db, P(code) + '/meta'), { owner: user.uid, title, open: true, askId: false, createdAt: serverTimestamp(), ...(app.defaults || {}) });
        await set(ref(fb.db, `${LIST(user.uid)}/${code}`), { title, createdAt: serverTimestamp() });
        if (app.onCreate) await app.onCreate({ db: fb.db, base: P(code) });
        nav(code);
      } catch (ex) { console.error(ex); toast('방을 만들지 못했어요'); make.disabled = false; }
    }
    subs.push(onValue(ref(fb.db, LIST(user.uid)), (s) => {
      const rooms = Object.entries(s.val() || {}).sort((a, b) => (b[1].createdAt || 0) - (a[1].createdAt || 0));
      if (!rooms.length) return box.replaceChildren(h('div', { class: 'panel', style: 'text-align:center' }, h('div', { style: 'font-size:40px', text: A.icon }), h('b', { text: '아직 만든 방이 없어요' }), h('p', { class: 'muted', style: 'margin:4px 0 0', text: '위에 이름을 적고 첫 방을 만들어 보세요.' })));
      box.replaceChildren(h('h3', { text: `내 방 ${rooms.length}개` }), h('div', { class: 'room-grid' }, rooms.map(([code, r]) => {
        const del = h('button', { class: 'del', type: 'button', text: '삭제' });
        del.onclick = async (ev) => {
          ev.stopPropagation();
          if (!confirm(`"${r.title}" 방과 학생 활동을 모두 지울까요? 되돌릴 수 없어요.`)) return;
          try { await remove(ref(fb.db, P(code))); await remove(ref(fb.db, `${LIST(user.uid)}/${code}`)); toast('삭제했어요'); } catch (ex) { console.error(ex); toast('삭제하지 못했어요'); }
        };
        return h('div', { class: 'room-card', role: 'button', tabindex: 0, onclick: () => nav(code), onkeydown: (e) => { if (e.key === 'Enter') nav(code); } },
          del, h('b', { text: r.title }), h('span', { class: 'pill' }, '코드 ', h('b', { text: code })),
          h('div', { class: 'muted small', style: 'margin-top:6px', text: r.createdAt ? new Date(r.createdAt).toLocaleString('ko-KR') : '' }));
      })));
    }));
  }

  function roomView(user, code) {
    const base = P(code);
    let meta = null;
    const metaCbs = [];
    let members = {};
    const memberCbs = [];
    const studentUrl = new URL('student.html', location.href); studentUrl.search = `?room=${code}${emuQ('&')}`;
    const titleEl = h('h1', { style: 'font-size:19px' });
    const openDot = h('span', { class: 'dot' });
    const main = h('div', {});
    const side = h('aside', { class: 'stack' });
    root.replaceChildren(
      h('header', { class: 'top' },
        h('button', { class: 'btn small', type: 'button', text: '← 방 목록', onclick: () => nav(null) }),
        h('span', { class: 'brand' }, h('span', { class: 'ic', style: `background:${A.color}`, text: A.icon })), titleEl,
        h('span', { class: 'pill' }, openDot, '방 코드 ', h('b', { text: code })), h('span', { class: 'sp' }),
        h('span', { class: 'muted small', text: user.email || '' })),
      h('main', { class: 'wrap side' }, main, side));

    const ctx = {
      fb, db: fb.db, room: code, base, user, root: main,
      get meta() { return meta || {}; },
      get members() { return members; },
      onMeta(cb) { metaCbs.push(cb); if (meta) cb(meta); },
      onMembers(cb) { memberCbs.push(cb); cb(members); },
      sub(path, cb) { const u = onValue(ref(fb.db, base + '/' + path), (s) => cb(s.val())); subs.push(u); return u; },
      setMeta(patch) { return update(ref(fb.db, base + '/meta'), patch); },
      name(uid) { const m = members[uid]; return m ? (m.sid ? `${m.sid} ${m.name}` : m.name) : '(나간 학생)'; },
    };

    // 오른쪽: 접속 안내 + 설정 + 명단
    const toggles = h('div', {});
    const memberBox = h('div', {});
    side.append(
      h('div', { class: 'panel' },
        h('h3', { text: '학생 접속' }),
        qrBox(studentUrl.toString()),
        h('p', { style: 'text-align:center;margin:4px 0', class: 'muted small', text: studentUrl.host + studentUrl.pathname }),
        h('div', { class: 'row', style: 'justify-content:center' },
          h('button', { class: 'btn small', type: 'button', text: '주소 복사', onclick: () => copyText(studentUrl.toString()) }),
          h('button', { class: 'btn small', type: 'button', text: 'QR 크게', onclick: () => present(`방 코드 ${code}`, h('div', { style: 'max-width:520px;margin:0 auto;text-align:center' }, (() => { const b = qrBox(studentUrl.toString()); b.style.cssText = 'width:min(70vh,90vw);height:min(70vh,90vw);margin:0 auto'; return b; })(), h('p', { style: 'font-size:28px;margin-top:14px' }, '방 코드 ', h('b', { style: 'letter-spacing:.15em', text: code })))) }))),
      h('div', { class: 'panel' }, h('h3', { text: '방 설정' }), toggles),
      noticePanel(),
      h('div', { class: 'panel' }, memberBox));
    function noticePanel() {
      const ta = h('textarea', { maxlength: 300, placeholder: '예: 10분 뒤에 결과를 함께 볼게요. 마무리해 주세요!', style: 'min-height:64px' });
      const cur = h('p', { class: 'muted small', style: 'margin:6px 0 0' });
      metaCbs.push((m) => { cur.textContent = m.notice ? `지금 띄운 공지: ${m.notice}` : '띄운 공지가 없어요.'; });
      return h('div', { class: 'panel' }, h('h3', { text: '학생 화면에 공지' }), ta,
        h('div', { class: 'row', style: 'margin-top:8px' },
          h('button', { class: 'btn small primary', type: 'button', text: '공지 띄우기', onclick: async () => { const t = ta.value.trim().slice(0, 300); if (!t) return; await ctx.setMeta({ notice: t }); ta.value = ''; toast('학생 화면에 띄웠어요'); } }),
          h('button', { class: 'btn small', type: 'button', text: '공지 내리기', onclick: () => ctx.setMeta({ notice: null }) })), cur);
    }

    const tgl = (key, label, hint) => {
      const inp = h('input', { type: 'checkbox' });
      inp.onchange = () => ctx.setMeta({ [key]: inp.checked }).catch(() => toast('바꾸지 못했어요'));
      const lab = h('label', { class: 'check' }, inp, h('span', {}, h('b', { text: label }), hint ? h('div', { class: 'muted small', text: hint }) : null));
      return { lab, set: (v) => { inp.checked = !!v; } };
    };
    const T = [tgl('open', '학생 입장·제출 받기', '끄면 학생이 새로 들어오거나 고칠 수 없어요'), tgl('askId', '학번도 받기')];
    for (const t of app.toggles || []) T.push(Object.assign(tgl(t.key, t.label, t.hint), { key: t.key }));
    T[0].key = 'open'; T[1].key = 'askId';
    const renameBtn = h('button', { class: 'btn small', type: 'button', text: '방 이름 바꾸기' });
    renameBtn.onclick = async () => {
      const t = prompt('새 방 이름', meta?.title || ''); if (!t?.trim()) return;
      await ctx.setMeta({ title: t.trim().slice(0, 60) }); await update(ref(fb.db, `${LIST(user.uid)}/${code}`), { title: t.trim().slice(0, 60) });
    };
    toggles.append(...T.map((t) => t.lab), renameBtn);

    subs.push(onValue(ref(fb.db, base + '/meta'), (s) => {
      meta = s.val();
      if (!meta) { main.replaceChildren(h('p', { class: 'notice warn', text: '방을 찾을 수 없어요.' })); return; }
      titleEl.textContent = meta.title;
      openDot.classList.toggle('on', !!meta.open);
      for (const t of T) t.set(meta[t.key]);
      metaCbs.forEach((cb) => cb(meta));
    }));
    let notes = {};
    const renderMembers = () => {
      const arr = Object.entries(members).sort((a, b) => String(a[1].sid || a[1].name).localeCompare(String(b[1].sid || b[1].name), 'ko'));
      memberBox.replaceChildren(h('h3', { text: `참여 학생 ${arr.length}명` }),
        arr.length ? h('div', { class: 'row', style: 'gap:6px' }, arr.map(([uid, m]) => h('button', { class: 'tag tag-btn', type: 'button', title: '피드백 보내기 · 내보내기', text: (m.sid ? `${m.sid} ${m.name}` : m.name) + (notes[uid] ? ' ✉' : ''), onclick: () => feedback(uid) }))) : h('p', { class: 'muted small', text: 'QR이나 방 코드로 학생이 들어오면 여기에 보여요.' }),
        arr.length ? h('p', { class: 'muted small', style: 'margin:8px 0 0', text: '이름을 누르면 그 학생에게만 보이는 피드백을 보낼 수 있어요.' }) : null);
    };
    subs.push(onValue(ref(fb.db, base + '/members'), (s) => { members = s.val() || {}; renderMembers(); memberCbs.forEach((cb) => cb(members)); }));
    subs.push(onValue(ref(fb.db, base + '/notes'), (s2) => { notes = s2.val() || {}; renderMembers(); }));
    function feedback(uid) {
      const ta = h('textarea', { maxlength: 1000, style: 'min-height:140px;font-size:17px', placeholder: '이 학생에게만 보이는 피드백' }, notes[uid]?.text || '');
      const end = present(`${ctx.name(uid)} 학생에게 피드백`, h('div', { style: 'max-width:720px;margin:0 auto' },
        ctx.studentSummary ? ctx.studentSummary(uid) : null, ta,
        h('div', { class: 'row', style: 'margin-top:10px' },
          h('button', { class: 'btn danger', type: 'button', text: '이 학생 내보내기', onclick: async () => { if (!confirm(`${ctx.name(uid)} 학생을 방에서 내보낼까요? 쓴 활동도 지워져요.`)) return; await Promise.all(['members', 'work', 'pub', 'notes', 'shared'].map((n) => remove(ref(fb.db, `${base}/${n}/${uid}`)))); end(); toast('내보냈어요'); } }),
          h('span', { class: 'sp' }),
          notes[uid] ? h('button', { class: 'btn', type: 'button', text: '피드백 지우기', onclick: async () => { await remove(ref(fb.db, `${base}/notes/${uid}`)); end(); } }) : null,
          h('button', { class: 'btn primary', type: 'button', text: '보내기', onclick: async () => { const t = ta.value.trim(); if (!t) return; await set(ref(fb.db, `${base}/notes/${uid}`), { text: t.slice(0, 1000), at: serverTimestamp() }); end(); toast('보냈어요'); } }))));
    }
    ctx.feedback = feedback;
    app.teacher(ctx);
  }
}

/* ---------- 학생 ---------- */
export function runStudent(app) {
  const fb = setup();
  const A = APPS[app.key];
  document.documentElement.style.setProperty('--accentS', A.color);
  const root = $('#app');
  const LS = `socio-${app.key}`;
  const params = new URLSearchParams(location.search);
  const saved = JSON.parse(localStorage.getItem(LS) || '{}');
  const room0 = (params.get('room') || saved.room || '').toUpperCase();
  const codeIn = h('input', { type: 'text', value: room0, maxlength: 5, autocomplete: 'off', placeholder: 'K7QM2', 'aria-label': '방 코드', style: 'text-transform:uppercase;letter-spacing:.2em;font-size:22px;text-align:center;min-height:56px;font-family:ui-monospace,Consolas,monospace' });
  const nameIn = h('input', { type: 'text', value: saved.name || '', maxlength: 20, autocomplete: 'name', placeholder: '예: 홍길동' });
  const sidIn = h('input', { type: 'text', value: saved.sid || '', maxlength: 20, inputmode: 'numeric', placeholder: '예: 20315' });
  const sidField = h('label', { class: 'field hidden' }, h('span', { text: '학번' }), sidIn);
  const err = h('p', { class: 'notice warn hidden', role: 'alert' });
  const go = h('button', { class: 'btn primary big', type: 'submit', text: '입장하기' });
  const form = h('form', { class: 'login-card', style: 'width:min(440px,100%);margin:0 auto' },
    h('div', { style: 'font-size:34px', text: A.icon }),
    h('h2', { style: 'font-size:25px;margin:6px 0', text: A.name }),
    h('p', { class: 'muted', style: 'margin:0 0 18px', text: '선생님이 알려준 방 코드와 이름을 적어 주세요.' }),
    h('label', { class: 'field' }, h('span', { text: '방 코드' }), codeIn),
    h('label', { class: 'field' }, h('span', { text: '이름' }), nameIn), sidField, err, go);
  root.replaceChildren(h('div', { class: 'hero' },
    h('header', { class: 'hero-top' }, brand(app, '', 'index.html' + emuQ())),
    h('main', { style: 'flex:1;display:grid;place-items:center;padding:10px 16px 60px' }, form)));

  const metaPath = (room) => `socio/${app.key}/${room}/meta`;
  async function ensureAuth() { return fb.auth.currentUser || (await signInAnonymously(fb.auth)).user; }
  async function peek() {
    const room = codeIn.value.trim().toUpperCase();
    if (!ROOM_RE.test(room)) return;
    try { await ensureAuth(); const m = (await get(ref(fb.db, metaPath(room)))).val(); sidField.classList.toggle('hidden', !m?.askId); } catch (e) { console.error(e); }
  }
  codeIn.addEventListener('input', () => { if (codeIn.value.trim().length === 5) peek(); });
  if (room0.length === 5) peek();
  const show = (m) => { err.textContent = m; err.classList.remove('hidden'); };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const room = codeIn.value.trim().toUpperCase(), name = nameIn.value.trim(), sid = sidIn.value.trim();
    err.classList.add('hidden');
    if (!ROOM_RE.test(room)) return show('방 코드 5자리를 확인해 주세요.');
    if (!name) return show('이름을 적어 주세요.');
    go.disabled = true; go.textContent = '연결 중…';
    try {
      const user = await ensureAuth();
      const meta = (await get(ref(fb.db, metaPath(room)))).val();
      if (!meta) throw new Error('그런 방이 없어요. 방 코드를 다시 확인해 주세요.');
      if (!meta.open) throw new Error('선생님이 방을 닫았어요.');
      if (meta.askId && !sid) { sidField.classList.remove('hidden'); throw new Error('이 방은 학번도 적어야 해요.'); }
      const me = ref(fb.db, `socio/${app.key}/${room}/members/${user.uid}`);
      const cur = (await get(me)).val();
      const rec = { name, joinedAt: cur?.joinedAt || serverTimestamp() };
      if (sid) rec.sid = sid;
      await set(me, rec);
      localStorage.setItem(LS, JSON.stringify({ room, name, sid }));
      history.replaceState(null, '', `?room=${room}${emuQ('&')}`);
      enter(room, user.uid, name);
    } catch (ex) {
      console.error(ex);
      show(String(ex.message || '').includes('PERMISSION') ? '들어갈 수 없어요. 방이 닫혔거나 코드가 틀렸을 수 있어요.' : (ex.message || '연결하지 못했어요.'));
      go.disabled = false; go.textContent = '입장하기';
    }
  });

  function enter(room, uid, name) {
    const base = `socio/${app.key}/${room}`;
    let meta = {};
    const metaCbs = [];
    const main = h('main', { class: 'narrow' });
    const closed = h('p', { class: 'notice warn hidden', text: '선생님이 제출 받기를 멈췄어요. 지금은 볼 수만 있어요.' });
    const notice = h('div', { class: 'notice announce hidden', role: 'status' });
    const fbBox = h('div', { class: 'notice fb hidden' });
    onValue(ref(fb.db, `socio/${app.key}/${room}/notes/${uid}`), (s2) => {
      const v = s2.val();
      fbBox.classList.toggle('hidden', !v);
      if (v) fbBox.replaceChildren(h('b', { text: '✉ 선생님 피드백' }), h('div', { style: 'white-space:pre-wrap;margin-top:4px', text: v.text }));
    }, () => {});
    root.replaceChildren(
      h('header', { class: 'top', style: 'position:static' }, brand(app, '', null), h('span', { class: 'sp' }), h('span', { class: 'pill', text: name }), h('span', { class: 'pill' }, '방 ', h('b', { text: room }))),
      h('div', { class: 'narrow', style: 'padding-bottom:0;padding-top:8px' }, closed, notice, fbBox), main);
    const ctx = {
      fb, db: fb.db, room, uid, name, base, root: main,
      get meta() { return meta; },
      onMeta(cb) { metaCbs.push(cb); cb(meta); },
      sub(path, cb) { return onValue(ref(fb.db, base + '/' + path), (s) => cb(s.val()), (e) => console.warn(path, e.message)); },
      async load(path) { return (await get(ref(fb.db, base + '/' + path))).val(); },
      save(path, obj) { return set(ref(fb.db, base + '/' + path), pack(obj)); },
    };
    let started = false;
    onValue(ref(fb.db, base + '/meta'), (s) => {
      meta = s.val() || {};
      closed.classList.toggle('hidden', !!meta.open);
      notice.classList.toggle('hidden', !meta.notice);
      notice.replaceChildren(h('b', { text: '📢 선생님 공지 ' }), meta.notice || '');
      if (!started) { started = true; app.student(ctx); }
      metaCbs.forEach((cb) => cb(meta));
    });
  }
}

/* ---------- 활동실 첫 화면 공통 꾸밈 ---------- */
export function steps(list, cur) {
  return h('div', { class: 'steps' }, list.map((t, i) => h('span', { class: i < cur ? 'done' : i === cur ? 'on' : '', text: `${i + 1}. ${t}` })));
}
export function tabs(items, onPick, init = 0) {
  const bar = h('div', { class: 'tabs', role: 'tablist' });
  const btns = items.map((t, i) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(i === init), text: t, onclick: () => pick(i) }));
  bar.append(...btns);
  function pick(i) { btns.forEach((b, j) => b.setAttribute('aria-selected', String(i === j))); onPick(i); }
  setTimeout(() => onPick(init));
  return { bar, pick };
}
