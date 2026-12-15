import {
  setup, $, h, toast, newRoomCode, KIND_LABEL, previewFrame, tabIndent, copyText, ago, notConfigured,
  onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut,
  ref, get, set, update, remove, push, onValue, serverTimestamp,
} from './common.js';
import qrcode from './qr.js';

const root = $('#app');
const fb = setup();
const EMU = new URLSearchParams(location.search).has('emu');
let unsubs = [];
const clearSubs = () => { unsubs.forEach((u) => u()); unsubs = []; };

if (!fb) notConfigured(root);
else onAuthStateChanged(fb.auth, (u) => {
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

/* ---------- 로그인 ---------- */
function loginView() {
  const err = h('p', { class: 'notice warn hidden', role: 'alert' });
  const btn = h('button', { class: 'btn primary', type: 'button', text: 'Google 계정으로 로그인' });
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
  root.replaceChildren(h('div', { class: 'center' }, h('div', { class: 'panel' },
    h('h2', { text: '교사 대시보드' }),
    h('p', { class: 'muted', text: '방을 만들고 학생들이 쓰는 프롬프트와 코드를 실시간으로 볼 수 있어요. 학생은 로그인 없이 방 코드로 들어와요.' }),
    err, btn)));
}

/* ---------- 방 목록 ---------- */
function roomList(user) {
  const titleIn = h('input', { type: 'text', maxlength: 40, placeholder: '예: 2학년 3반 정보 · 웹앱 만들기', style: 'flex:1 1 260px' });
  const make = h('button', { class: 'btn primary', type: 'submit', text: '새 방 만들기' });
  const list = h('div', { class: 'rooms' }, h('p', { class: 'muted', text: '불러오는 중…' }));
  root.replaceChildren(
    h('header', { class: 'top' }, h('h1', { text: '실시간 코드 보드 · 교사' }), h('span', { class: 'sp' }),
      h('span', { class: 'muted', style: 'font-size:14px', text: user.email || '' }),
      h('button', { class: 'btn small', type: 'button', text: '로그아웃', onclick: () => signOut(fb.auth) })),
    h('main', { class: 'wrap' },
      h('form', { class: 'row', onsubmit: create }, titleIn, make),
      list));

  async function create(e) {
    e.preventDefault();
    make.disabled = true;
    try {
      let code;
      for (let i = 0; i < 6; i++) {
        code = newRoomCode();
        if (!(await get(ref(fb.db, `rooms/${code}/meta`))).exists()) break;
      }
      const title = titleIn.value.trim() || '수업 ' + new Date().toLocaleDateString('ko-KR');
      await set(ref(fb.db, `rooms/${code}/meta`), { owner: user.uid, title, open: true, createdAt: serverTimestamp() });
      await set(ref(fb.db, `teachers/${user.uid}/rooms/${code}`), { title, createdAt: serverTimestamp() });
      nav(code);
    } catch (ex) { console.error(ex); toast('방을 만들지 못했어요'); make.disabled = false; }
  }

  unsubs.push(onValue(ref(fb.db, `teachers/${user.uid}/rooms`), (s) => {
    const rooms = Object.entries(s.val() || {}).sort((a, b) => (b[1].createdAt || 0) - (a[1].createdAt || 0));
    if (!rooms.length) return list.replaceChildren(h('p', { class: 'muted', text: '아직 만든 방이 없어요. 위에서 수업 이름을 적고 방을 만들어 보세요.' }));
    list.replaceChildren(...rooms.map(([code, r]) => h('div', { class: 'roomrow' },
      h('b', { text: code }), h('span', { style: 'flex:1', text: r.title }),
      h('span', { class: 'muted', style: 'font-size:13px', text: r.createdAt ? new Date(r.createdAt).toLocaleString('ko-KR') : '' }),
      h('button', { class: 'btn small primary', type: 'button', text: '열기', onclick: () => nav(code) }),
      h('button', { class: 'btn small danger', type: 'button', text: '삭제', onclick: async () => {
        if (!confirm(`"${r.title}" 방과 학생들이 쓴 내용을 모두 지울까요? 되돌릴 수 없어요.`)) return;
        try {
          await remove(ref(fb.db, `rooms/${code}`));
          await remove(ref(fb.db, `teachers/${user.uid}/rooms/${code}`));
          toast('삭제했어요');
        } catch (ex) { console.error(ex); toast('삭제하지 못했어요'); }
      } }))));
  }));
}

/* ---------- 방 화면 ---------- */
function roomView(user, code) {
  code = code.trim().toUpperCase();
  if (!/^[A-Z2-9]{5}$/.test(code)) { roomList(user); return; }
  let D = null, revealList = false;
  const base = `rooms/${code}`;
  let data = null, selected = null, onlyHands = false, sound = false;
  const cards = new Map();
  let templates = DEFAULT_TEMPLATES;
  const tplRef = ref(fb.db, `teachers/${user.uid}/templates`);
  unsubs.push(onValue(tplRef, (s) => {
    const v = s.val();
    templates = typeof v === 'string' && v.trim() ? v.split('\n').map((x) => x.trim()).filter(Boolean) : DEFAULT_TEMPLATES;
    D?.renderChips?.();
  }));
  function editTemplates() {
    const ta = h('textarea', { rows: 10 });
    ta.value = templates.join('\n');
    const dlg = h('dialog', {}, h('form', { method: 'dialog', style: 'display:flex;flex-direction:column;gap:10px' },
      h('h2', { style: 'font-size:20px', text: '빠른 답변 편집' }),
      h('p', { class: 'muted', style: 'margin:0;font-size:14px', text: '한 줄에 하나씩 적어요. 모든 방에서 함께 쓰여요. 다 지우면 기본 목록으로 돌아가요.' }),
      ta,
      h('div', { class: 'row', style: 'justify-content:flex-end' },
        h('button', { class: 'btn', value: 'cancel', text: '취소' }),
        h('button', { class: 'btn primary', value: 'ok', text: '저장' }))));
    document.body.append(dlg);
    dlg.addEventListener('close', () => {
      if (dlg.returnValue === 'ok') set(tplRef, ta.value.slice(0, 5000)).then(() => toast('저장했어요')).catch(fail);
      dlg.remove();
    });
    dlg.showModal();
  }
  const prevHands = new Set();

  const titleEl = h('h1', { text: '…' });
  const counts = h('span', { class: 'counts', title:'화면에 표시한 카드 수 / 방에 저장된 전체 카드 수와 표시된 질문 수' });
  const openBtn = h('button', { class: 'btn small', type: 'button' });
  const handFilter = h('button', { class: 'btn small', type: 'button', 'aria-pressed': 'false', text: '질문한 학생만' });
  const soundBtn = h('button', { class: 'btn small', type: 'button', 'aria-pressed': 'false', text: '🔕 알림음 꺼짐' });
  const bcClear = h('button', { class: 'btn small hidden', type: 'button', text: '공유 내리기' });
  const grid = h('div', { id: 'grid' });
  const search = h('input', { type: 'text', placeholder: '반·번호 또는 별명 검색', 'aria-label': '학생 검색', autocomplete: 'off', maxlength: 40, style: 'width:min(100%,250px);padding:7px 12px' });
  const clearFilter = h('button', { class: 'btn small hidden', type: 'button', text: '전체 학생 보기' });
  const reload = h('button', { class: 'btn', type: 'button', text: '명단 새로고침' });
  const sync = h('span', { class: 'muted', style: 'font-size:14px', role: 'status', text: '명단 불러오는 중…' });
  const found = h('span', { class: 'muted', style: 'font-size:14px' });
  // One record per Firebase student UID. Counts describe activity, not online presence.
  let period = 'all';
  const periods = {all:'전체 기록', today:'오늘 활동', earlier:'이전 기록', unknown:'시간 미상'};
  const periodControls = h('div', { class:'period', role:'group', 'aria-label':'마지막 활동일 기준 보기 (한국 시간)' });
  const buttons = new Map();
  for (const [value, label] of Object.entries(periods)) {
    const button = h('button', {
      type:'button', class:'btn', text:label, 'aria-pressed':String(period === value),
      title: value === 'today' ? '한국 시간 오늘 입장하거나 글을 저장하거나 손을 든 카드' : label,
      onclick: () => { period = value; revealList = true; render(); }
    });
    if (value === 'unknown') button.classList.add('hidden');
    periodControls.append(button);
    buttons.set(value, button);
  }
  const toolbar = h('section', { class: 'tools', 'aria-label': '수업 명단' }, periodControls, search, clearFilter, found,
    h('span', { style:'flex:1' }), sync, reload);
  const detail = h('aside', { id: 'detail', class: 'hidden' });
  const split = h('div', { class: 'split' }, grid, detail);
  const empty = h('div', { class: 'panel', style: 'margin:30px auto;text-align:center' },
    h('p', { class: 'muted', style: 'margin:0', text: '학생 주소로 들어오면 여기에 학생들이 나타나요.' }),
    h('div', { class: 'big', text: code }),
    qrBox(studentUrl(code), '220px'),
    h('p', { style: 'word-break:break-all;margin:8px 0 0', text: studentUrl(code) }));

  root.replaceChildren(
    h('header', { class: 'top' },
      h('button', { class: 'btn small', type: 'button', text: '← 방 목록', onclick: () => nav(null) }),
      titleEl,
      h('span', { class: 'pill' }, '방 코드 ', h('b', { text: code })),
      counts, h('span', { class: 'sp' }),
      h('button', { class: 'btn small', type: 'button', text: 'QR·코드 크게 보기', onclick: showBig }),
      h('button', { class: 'btn small', type: 'button', text: '학생 주소 복사', onclick: () => copyText(studentUrl(code)) }),
      h('button', { class: 'btn small primary', type: 'button', text: '📢 전체에 공유', onclick: () => broadcastDialog() }),
      bcClear, handFilter, soundBtn, openBtn),
    h('main', { class: 'wrap' }, toolbar, empty, split));
  function resetFilters() {
    period = 'all';
    onlyHands = false;
    revealList = true;
    handFilter.setAttribute('aria-pressed', 'false');
    search.value = '';
    render();
  }
  search.addEventListener('input', () => { revealList = true; render(); });
  clearFilter.addEventListener('click', resetFilters);
  reload.addEventListener('click', () => { resetFilters(); refreshRoster(true); });
  function key(text) { return String(text || '').normalize('NFKC').toLowerCase().replace(/\s/g,''); }

  openBtn.addEventListener('click', () => update(ref(fb.db, `${base}/meta`), { open: !data?.meta?.open }).catch(fail));
  handFilter.addEventListener('click', () => {
    revealList = true;
    onlyHands = !onlyHands; handFilter.setAttribute('aria-pressed', String(onlyHands)); render();
  });
  soundBtn.addEventListener('click', () => {
    sound = !sound; soundBtn.setAttribute('aria-pressed', String(sound));
    soundBtn.textContent = sound ? '🔔 알림음 켜짐' : '🔕 알림음 꺼짐';
    if (sound) beep();
  });
  bcClear.addEventListener('click', () => set(ref(fb.db, `${base}/meta/broadcast`), null).then(() => toast('공유를 내렸어요')).catch(fail));

  let active = true, live = false, syncing = false, controller, lastCheck = 0;
  const roomRef = ref(fb.db, base);
  function showRoom(next) {
    if (!active) return;
    data = next;
    if (!data?.meta) {
      clearSubs();
      root.replaceChildren(h('div', { class: 'center' }, h('div', { class: 'panel' },
        h('h2', { text: '방을 찾을 수 없어요' }), h('button', { class: 'btn', type: 'button', text: '방 목록으로', onclick: () => nav(null) }))));
      return;
    }
    const hands = new Set(Object.entries(data.students || {}).filter(([, v]) => v?.hand).map(([k]) => k));
    if (sound && [...hands].some((k) => !prevHands.has(k))) beep();
    prevHands.clear(); hands.forEach((k) => prevHands.add(k));
    render();
  }

  function denyAccess() {
    if (!active) return;
    clearSubs();
    root.replaceChildren(h('main', {class:'center'}, h('section',{class:'panel'},
      h('h2',{text:'이 방을 열 수 없어요'}),
      h('p',{text:'방을 만든 선생님 계정으로 로그인했는지 확인해 주세요.'}),
      h('button',{class:'btn',type:'button',text:'방 목록',onclick:()=>nav(null)}))));
  }

  // Ask Firebase directly when the stream stalls. Only the signed-in owner
  // can read the room. Never log the URL or keep a second copy of the token.
  async function readRoster(full, shallow, signal) {
    const path = full ? base : base + '/students';
    if (EMU) return (await get(ref(fb.db, path))).val();
    const url = new URL('/' + path + '.json', fb.app.options.databaseURL);
    url.searchParams.set('auth', await user.getIdToken());
    if (shallow) url.searchParams.set('shallow', 'true');
    const response = await fetch(url, {signal, cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error'});
    if (!response.ok) throw new Error('HTTP_' + response.status);
    return response.json();
  }

  async function refreshRoster(manual = false) {
    if (!active || syncing || (!manual && document.hidden)) return;
    syncing = true;
    lastCheck = Date.now();
    reload.disabled = true;
    if (manual || !live) sync.textContent = '서버에서 명단 확인 중…';
    controller = new AbortController();
    const alarm = setTimeout(() => controller.abort(), 9500);
    const before = data;
    try {
      const full = !data?.meta;
      const peek = !manual && !full && live && !EMU;
      let result = await readRoster(full, peek, controller.signal);
      if (!active) return;
      if (peek) {
        const keys = Object.keys(result || {});
        const current = data.students || {};
        if (keys.length === Object.keys(current).length && keys.every(k => Object.hasOwn(current,k))) {
          sync.textContent = '실시간 연결 · 명단 확인됨';
          return;
        }
        result = await readRoster(false, false, controller.signal);
      }
      if (!active || user.uid !== fb.auth.currentUser?.uid) return;
      if (full && !data) showRoom(result);
      else if (!full && data) {
        const students = { ...(result || {}) };
        // A stream event arriving during this read may be newer than the response.
        if (data !== before) {
          for (const [id, student] of Object.entries(data.students || {})) {
            const prior = before.students?.[id];
            if (!prior || (students[id] && (student.updatedAt || 0) > (students[id].updatedAt || 0)) ||
                (prior.hand !== student.hand && students[id])) students[id] = student;
          }
          for (const id of Object.keys(before.students || {})) if (!data.students?.[id]) delete students[id];
        }
        showRoom({...data, students});
      }
      if (!active) return;
      const n = Object.keys(data?.students || {}).length;
      sync.textContent = (live ? '실시간 연결' : '주기적으로 확인 중') + ' · 기록 ' + n + '개 확인';
      if (manual) toast('학생 카드 ' + n + '개를 다시 불러왔어요.');
    } catch {
      if (active) sync.textContent = live ? '실시간 연결 · 명단 재확인 실패' : '연결 지연 · 다시 시도 중';
    } finally {
      clearTimeout(alarm);
      syncing = reload.disabled = false;
    }
  }
  const resume = () => { if (!document.hidden && Date.now()-lastCheck > 2500) refreshRoster(); };
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('online', resume);
  const tick = setInterval(() => {
    render();
    if (Date.now() - lastCheck >= (live ? 30000 : 8000)) refreshRoster();
  }, 5000);
  const initial = setTimeout(() => refreshRoster(), 2200);
  unsubs.push(() => {
    active = false;
    clearTimeout(initial);
    clearInterval(tick);
    controller?.abort();
    document.removeEventListener('visibilitychange', resume);
    window.removeEventListener('online', resume);
  });
  unsubs.push(onValue(ref(fb.db, '.info/connected'), snap => {
    live = !!snap.val();
    sync.textContent = live ? '실시간 연결' : '실시간 연결 대기 중';
    if (!live && data) refreshRoster();
  }));
  unsubs.push(onValue(roomRef, snap => showRoom(snap.val()), denyAccess));

  function sortedStudents() {
    return Object.entries(data?.students || {}).map(([uid, v]) => ({ uid, ...v })).sort((a, b) => {
      if (!!a.hand !== !!b.hand) return a.hand ? -1 : 1;
      if (a.hand) return (a.handAt || 0) - (b.handAt || 0);
      return (a.name || '').localeCompare(b.name || '', 'ko', { numeric: true });
    });
  }

  function render() {
    if (!data?.meta) return;
    const m = data.meta;
    titleEl.textContent = m.title;
    document.title = `${m.title} · 실시간 코드 보드`;
    openBtn.textContent = m.open ? '방 닫기' : '방 다시 열기';
    bcClear.classList.toggle('hidden', !m.broadcast);
    const list = sortedStudents();
    const koreaDay = ms => Math.floor((ms + 9 * 3600000) / 86400000);
    const today = koreaDay(Date.now());
    const totals = { all:list.length, today:0, earlier:0, unknown:0 };
    for (const s of list) {
      const last = Math.max(s.updatedAt || 0, s.joinedAt || 0, s.handAt || 0);
      const day = koreaDay(last);
      s.period = !last || day > today ? 'unknown' : day === today ? 'today' : 'earlier';
      totals[s.period]++;
    }
    if (period === 'unknown' && !totals.unknown) period = 'all';
    for (const [value, button] of buttons) {
      const label = periods[value] + ' ' + totals[value];
      if (button.textContent !== label) button.textContent = label;
      button.setAttribute('aria-pressed', String(value === period));
      button.classList.toggle('hidden', value === 'unknown' && !totals.unknown);
    }
    empty.classList.toggle('hidden', list.length > 0);
    split.classList.toggle('hidden', list.length === 0);

    const query = key(search.value);
    handFilter.textContent = onlyHands ? '질문한 학생만 보기 해제' : '질문한 학생만';
    clearFilter.classList.toggle('hidden', period === 'all' && !query && !onlyHands);
    let shown = 0, shownHands = 0;
    const seen = new Set();
    for (const s of list) {
      seen.add(s.uid);
      let c = cards.get(s.uid);
      if (!c) {
        c = {
          el: h('button', { class: 'scard', type: 'button', onclick: () => select(s.uid) }),
          ordinal: h('span', { class:'ordinal', 'aria-hidden':'true' }), name: h('b'), kind: h('span', { class: 'tag' }), time: h('span', { class: 'muted', style: 'font-size:12px' }),
          q: h('div', { class: 'q' }), pre: h('pre'),
        };
        c.el.append(h('div', { class: 'hd' }, c.ordinal, c.name, c.kind, h('span', { class: 'sp' }), c.time), c.q, c.pre);
        cards.set(s.uid, c);
      }
      c.name.textContent = (s.hand ? '✋ ' : '') + (s.name || '이름 없음');
      c.kind.textContent = KIND_LABEL[s.kind] || '';
      const typing = s.updatedAt && Date.now() - s.updatedAt < 6000;
      c.time.textContent = typing ? '입력 중…' : ago(s.updatedAt);
      c.time.classList.toggle('typing', !!typing);
      c.q.textContent = s.hand ? (s.question || '질문이 있어요') : '';
      c.q.classList.toggle('hidden', !s.hand);
      const content = s.content || '(아직 비어 있어요)';
      if (c.pre.textContent !== content) {
        c.pre.textContent = content;
        // 마지막으로 쓴 부분이 보이도록 아래쪽을 보여 줌
        requestAnimationFrame(() => { c.pre.scrollTop = c.pre.scrollHeight; });
      }
      c.el.classList.toggle('hand', !!s.hand);
      c.el.classList.toggle('sel', selected === s.uid);
      const visible = (period === 'all' || period === s.period) && (!onlyHands || s.hand) &&
        (!query || key(s.name || '이름 없음').includes(query));
      if (visible) {
        shown++;
        if (s.hand) shownHands++;
        c.ordinal.textContent = shown + '.';
      }
      c.el.classList.toggle('hidden', !visible);
    }
    counts.textContent = `카드 ${shown}/${list.length} · 질문 ${shownHands}건${m.open ? '' : ' · 닫힘'}`;
    found.textContent = list.length && !shown ? '조건에 맞는 카드가 없습니다.' : '';
    // A detail pane normally hides the grid on mobile. Keep matches accessible.
    grid.style.display = revealList ? 'grid' : '';
    const want = list.map((s) => cards.get(s.uid).el);
    if (want.some((el, i) => grid.children[i] !== el)) grid.append(...want); // 순서가 바뀔 때만 다시 배치
    for (const [uid, c] of cards) if (!seen.has(uid)) { c.el.remove(); cards.delete(uid); }
    if (selected && !seen.has(selected)) closeDetail();
    if (selected) updateDetail();
  }

  /* ---- 학생 상세 ---- */
  function select(uid) {
    revealList = false;
    selected = uid;
    const replyText = h('textarea', { rows: 3, maxlength: 2000, placeholder: '학생에게 보낼 말 (예: 12번째 줄 괄호를 닫아 보세요)' });
    const replyCode = h('textarea', { class: 'code', rows: 8, maxlength: 20000, spellcheck: 'false', placeholder: '고친 코드나 예시 (선택)' });
    tabIndent(replyCode);
    const lower = h('input', { type: 'checkbox', checked: true });
    const pvBox = h('div', {});
    D = {
      uid,
      name: h('h2'), meta: h('div', { class: 'muted', style: 'font-size:14px' }),
      q: h('p', { class: 'notice warn hidden', style: 'white-space:pre-wrap;margin:0' }),
      live: h('pre', { class: 'code live' }),
      hist: h('div', { class: 'hist' }),
      handBtn: h('button', { class: 'btn small hand', type: 'button', text: '손 내리기' }),
      pvBtn: h('button', { class: 'btn small', type: 'button', text: '미리보기' }),
      pvBox, pvOn: false,
    };
    D.handBtn.onclick = () => update(ref(fb.db, `${base}/students/${uid}`), { hand: false, handAt: null }).catch(fail);
    D.pvBtn.onclick = () => { D.pvOn = !D.pvOn; refreshPv(); };
    const sendBtn = h('button', { class: 'btn', type: 'submit', value: 'send', text: '답변으로 보내기' });
    const applyBtn = h('button', { class: 'btn primary hidden', type: 'submit', value: 'apply', text: '⚡ 학생 작업 칸에 바로 적용' });
    replyCode.addEventListener('input', () => applyBtn.classList.toggle('hidden', !replyCode.value.trim()));
    const chips = h('div', { class: 'row' });
    D.renderChips = () => chips.replaceChildren(...templates.map((t) => h('button', {
      class: 'btn small', type: 'button', text: t, title: '누르면 바로 보내요',
      onclick: () => sendReply({ text: t, lowerHand: /해결/.test(t) }),
    })), h('button', { class: 'btn small', type: 'button', text: '✏️ 편집', onclick: editTemplates }));
    D.renderChips();
    const form = h('form', { style: 'display:flex;flex-direction:column;gap:8px' },
      h('h3', { style: 'font-size:16px', text: '⚡ 빠른 답변 (누르면 바로 보내져요 · "해결"이 들어간 답변은 손도 내려요)' }),
      chips,
      h('h3', { style: 'font-size:16px;margin-top:6px', text: '직접 답변·고쳐 주기' }),
      replyText,
      h('div', { class: 'row' },
        h('button', { class: 'btn small', type: 'button', text: '학생 내용 가져와서 고치기', onclick: () => { replyCode.value = data.students[uid]?.content || ''; replyCode.dispatchEvent(new Event('input')); replyCode.focus(); } })),
      replyCode,
      h('label', { class: 'row', style: 'font-size:14px' }, lower, '보내면서 손 내리기 (해결됨)'),
      h('div', { class: 'row' }, sendBtn, applyBtn),
      h('p', { class: 'muted', style: 'font-size:13px;margin:0', text: '"바로 적용"을 누르면 고친 코드가 학생 작업 칸에 즉시 들어가요. 학생은 "되돌리기"로 원래 내용으로 돌아갈 수 있어요.' }));
    async function sendReply({ text = '', code = '', apply = false, lowerHand = lower.checked }) {
      try {
        await set(push(ref(fb.db, `${base}/replies/${uid}`)), { text, code, apply, at: serverTimestamp() });
        if (lowerHand) await update(ref(fb.db, `${base}/students/${uid}`), { hand: false, handAt: null });
        toast(apply ? '학생 화면에 바로 적용했어요' : '보냈어요');
        return true;
      } catch (ex) { fail(ex); return false; }
    }
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const apply = e.submitter?.value === 'apply';
      const text = replyText.value.trim(), codeV = replyCode.value;
      if (!text && !codeV.trim()) return toast('보낼 내용을 적어 주세요');
      sendBtn.disabled = applyBtn.disabled = true;
      if (await sendReply({ text, code: codeV.trim() ? codeV : '', apply: apply && !!codeV.trim() })) {
        replyText.value = ''; replyCode.value = ''; applyBtn.classList.add('hidden');
      }
      sendBtn.disabled = applyBtn.disabled = false;
    });

    detail.replaceChildren(
      h('div', { class: 'row' }, D.name, h('span', { class: 'sp', style: 'flex:1' }),
        h('button', { class: 'btn small', type: 'button', text: '닫기', onclick: closeDetail })),
      D.meta, D.q,
      h('div', { class: 'row' }, D.handBtn, D.pvBtn,
        h('button', { class: 'btn small', type: 'button', text: '복사', onclick: () => copyText(data.students[uid]?.content || '') }),
        h('button', { class: 'btn small', type: 'button', text: '📢 이 작업을 전체에 공유', onclick: () => {
          const s = data.students[uid];
          broadcastDialog({ title: '친구의 작업을 함께 봐요', code: s?.content || '', kind: s?.kind, from: s?.name });
        } })),
      D.live, pvBox, form,
      h('h3', { style: 'font-size:16px', text: '보낸 답변' }), D.hist,
      h('div', { class: 'row', style: 'margin-top:8px' },
        h('button', { class: 'btn small danger', type: 'button', text: '이 학생 내보내기', onclick: async () => {
          if (!confirm('이 학생의 작성 내용과 받은 답변을 지울까요?')) return;
          try { await update(ref(fb.db, base), { [`students/${uid}`]: null, [`replies/${uid}`]: null }); } catch (ex) { fail(ex); }
        } })));
    detail.classList.remove('hidden');
    split.classList.add('detail-on');
    render();
    replyText.focus({ preventScroll: true });
  }

  let lastPv = null;
  function refreshPv() {
    const s = data.students[D.uid] || {};
    D.pvBtn.textContent = D.pvOn ? '미리보기 닫기' : '미리보기';
    if (!D.pvOn) { lastPv = null; return D.pvBox.replaceChildren(); }
    if (s.kind !== 'html') { lastPv = null; return D.pvBox.replaceChildren(h('p', { class: 'muted', text: '미리보기는 학생이 종류를 "HTML/웹"으로 골랐을 때 쓸 수 있어요.' })); }
    if (lastPv === s.content) return;
    lastPv = s.content;
    D.pvBox.replaceChildren(previewFrame(s.content || ''));
  }

  function updateDetail() {
    const s = data.students[D.uid];
    if (!s) return;
    D.name.textContent = (s.hand ? '✋ ' : '') + (s.name || '이름 없음');
    D.meta.textContent = `${KIND_LABEL[s.kind] || ''} · 마지막 입력 ${ago(s.updatedAt) || '-'}`;
    D.q.textContent = s.hand ? '질문: ' + (s.question || '(내용 없이 손을 들었어요)') : '';
    D.q.classList.toggle('hidden', !s.hand);
    D.handBtn.classList.toggle('hidden', !s.hand);
    if (D.live.textContent !== (s.content || '')) D.live.textContent = s.content || '';
    if (!s.content) D.live.textContent = '';
    if (D.pvOn) { clearTimeout(D.pvT); D.pvT = setTimeout(refreshPv, 600); }
    const reps = Object.values(data.replies?.[D.uid] || {}).sort((a, b) => (b.at || 0) - (a.at || 0));
    D.hist.replaceChildren(...(reps.length ? reps.map((r) => h('div', { class: 'reply' },
      h('div', { class: 'muted', style: 'font-size:12px', text: ago(r.at) + (r.apply ? ' · ⚡ 바로 적용' : '') }),
      r.text ? h('p', { text: r.text }) : null,
      r.code ? h('pre', { class: 'code', style: 'max-height:160px', text: r.code }) : null))
      : [h('p', { class: 'muted', style: 'font-size:14px;margin:0', text: '아직 보낸 답변이 없어요.' })]));
  }

  function closeDetail() {
    selected = null; D = null;
    detail.classList.add('hidden'); detail.replaceChildren();
    split.classList.remove('detail-on');
    for (const c of cards.values()) c.el.classList.remove('sel');
  }

  /* ---- 전체 공유 ---- */
  function broadcastDialog(pre = {}) {
    const titleIn = h('input', { type: 'text', maxlength: 60, value: pre.title || '', placeholder: '제목 (예: 오늘의 예시 프롬프트)' });
    const textIn = h('textarea', { rows: 3, maxlength: 2000, placeholder: '설명 (선택)' });
    const codeIn = h('textarea', { class: 'code', rows: 10, maxlength: 20000, spellcheck: 'false', placeholder: '공유할 코드나 프롬프트' });
    codeIn.value = pre.code || '';
    tabIndent(codeIn);
    const kindSel = h('select', {}, Object.entries(KIND_LABEL).map(([v, t]) => h('option', { value: v, text: t })));
    kindSel.value = pre.kind || 'prompt';
    const showName = h('input', { type: 'checkbox' });
    const dlg = h('dialog', {},
      h('form', { method: 'dialog', style: 'display:flex;flex-direction:column;gap:10px' },
        h('h2', { style: 'font-size:20px', text: '📢 전체 학생에게 공유' }),
        h('p', { class: 'muted', style: 'margin:0;font-size:14px', text: '학생 화면 위쪽에 바로 나타나요. 새로 공유하면 이전 공유를 대신해요.' }),
        titleIn, textIn, h('div', { class: 'row' }, h('span', { class: 'muted', text: '종류' }), kindSel), codeIn,
        pre.from ? h('label', { class: 'row', style: 'font-size:14px' }, showName, `학생 이름(${pre.from}) 함께 보여 주기 (기본: 이름 숨김)`) : null,
        h('div', { class: 'row', style: 'justify-content:flex-end' },
          h('button', { class: 'btn', value: 'cancel', text: '취소' }),
          h('button', { class: 'btn primary', value: 'ok', text: '공유하기' }))));
    document.body.append(dlg);
    dlg.addEventListener('close', async () => {
      if (dlg.returnValue === 'ok') {
        const bc = { title: titleIn.value.trim(), text: textIn.value.trim(), code: codeIn.value, kind: kindSel.value, at: serverTimestamp(), from: pre.from && showName.checked ? `${pre.from} 학생의 작업` : '' };
        if (!bc.text && !bc.code.trim()) toast('공유할 내용이 비어 있어요');
        else await set(ref(fb.db, `${base}/meta/broadcast`), bc).then(() => toast('전체에 공유했어요')).catch(fail);
      }
      dlg.remove();
    });
    dlg.showModal();
  }

  function showBig() {
    const dlg = h('dialog', { style: 'width:min(900px,96vw);text-align:center' },
      qrBox(studentUrl(code), 'min(52vh,420px)'),
      h('p', { class: 'muted', style: 'margin:6px 0 0', text: '휴대폰 카메라로 찍으면 방 코드가 들어간 채로 열려요' }),
      h('p', { style: 'margin:6px 0 0' }, h('a', { href: qrDataUrl(studentUrl(code)), download: `학생접속-QR-${code}.gif`, text: 'QR 이미지 저장' })),
      h('p', { class: 'muted', style: 'margin:16px 0 0', text: '학생 주소' }),
      h('p', { style: 'font-size:clamp(16px,2.4vw,26px);word-break:break-all;margin:4px 0 0', text: studentUrl(code).replace(/^https?:\/\//, '') }),
      h('p', { class: 'muted', style: 'margin:18px 0 0', text: '방 코드' }),
      h('div', { class: 'big', text: code }),
      h('form', { method: 'dialog' }, h('button', { class: 'btn', text: '닫기' })));
    document.body.append(dlg);
    dlg.addEventListener('close', () => dlg.remove());
    dlg.showModal();
  }

  let ac;
  function beep() {
    try {
      ac ||= new AudioContext();
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = 880; g.gain.value = 0.08;
      o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.18);
    } catch { /* 소리 없이 진행 */ }
  }
}

const DEFAULT_TEMPLATES = [
  '잘했어요! 이대로 계속 진행해 보세요 👍',
  '괄호와 따옴표 짝이 맞는지 확인해 보세요.',
  '오타(철자, 대소문자)를 한 번 확인해 보세요.',
  '프롬프트에 역할·대상·원하는 형식을 넣어 보세요.',
  '원하는 결과 예시를 한 줄 넣어 보세요.',
  '조건을 하나씩 나눠서 번호로 적어 보세요.',
  '잠깐 기다려 주세요, 곧 자리로 갈게요.',
  '해결됐어요! 손을 내릴게요.',
];

function makeQr(text) { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q; }
function qrBox(text, size) {
  const box = h('div', { style: `width:${size};height:${size};margin:8px auto 0;background:#fff;padding:10px;border-radius:12px` });
  box.innerHTML = makeQr(text).createSvgTag({ cellSize: 4, margin: 0, scalable: true }); // 우리가 만든 SVG
  box.firstElementChild?.setAttribute('style', 'width:100%;height:100%;display:block');
  box.firstElementChild?.setAttribute('aria-label', '학생 접속 QR 코드');
  return box;
}
function qrDataUrl(text) { return makeQr(text).createDataURL(10, 4); }

function fail(e) { console.error(e); toast('저장하지 못했어요. 권한이나 연결을 확인해 주세요.'); }
