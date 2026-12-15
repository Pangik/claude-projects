import {
  setup, $, h, toast, ROOM_RE, EMU, brand, logo, notConfigured, optionsFor, optLabel, TAGS, PHASE_LABEL, nick, bars, changeBox,
  signInAnonymously, ref, get, set, update, remove, push, onValue, serverTimestamp,
} from './common.js';
import { makeReasons } from './reasons.js';

const root = $('#app');
const fb = setup();
if (!fb) notConfigured(root); else start();

function start() {
  const params = new URLSearchParams(location.search);
  const saved = JSON.parse(localStorage.getItem('dbb-student') || '{}');
  const room0 = (params.get('room') || saved.room || '').toUpperCase();

  const codeIn = h('input', { type: 'text', value: room0, maxlength: 5, autocomplete: 'off', placeholder: 'K7QM2', style: 'text-transform:uppercase;font-family:var(--code);letter-spacing:.15em' });
  const nameIn = h('input', { type: 'text', value: saved.name || '', maxlength: 20, autocomplete: 'name', placeholder: '예: 홍길동' });
  const sidIn = h('input', { type: 'text', value: saved.sid || '', maxlength: 20, autocomplete: 'off', inputmode: 'numeric', placeholder: '예: 20315' });
  const sidField = h('label', { class: 'field hidden' }, h('span', { text: '학번' }), sidIn);
  const err = h('p', { class: 'notice warn hidden', role: 'alert' });
  const go = h('button', { class: 'btn primary', type: 'submit', text: '입장하기' });
  const form = h('form', { class: 'login-card', style: 'width:min(440px,100%);margin:0 auto' },
    h('div', { style: 'font-size:34px;line-height:1;margin-bottom:10px', text: '🙋' }),
    h('h2', { style: 'font-size:26px;font-weight:800;letter-spacing:-.03em;margin-bottom:6px', text: '토론방 들어가기' }),
    h('p', { class: 'muted', style: 'margin:0 0 20px', text: '선생님이 알려준 방 코드와 이름을 적어 주세요.' }),
    h('label', { class: 'field' }, h('span', { text: '방 코드' }), codeIn),
    h('label', { class: 'field' }, h('span', { text: '이름' }), nameIn),
    sidField, err, go);
  go.style.cssText = 'width:100%;min-height:52px;font-size:17px;margin-top:4px';
  codeIn.style.cssText += ';font-size:22px;text-align:center;min-height:56px';
  root.replaceChildren(h('div', { class: 'hero' },
    h('header', { class: 'hero-top' }, brand('', 'index.html' + (EMU ? '?emu=1' : ''))),
    h('main', { style: 'flex:1;display:grid;place-items:center;padding:10px 18px 60px' }, form)));

  // 방 코드가 맞으면 학번 칸이 필요한지 미리 확인
  let metaCache = null;
  async function peek() {
    const room = codeIn.value.trim().toUpperCase();
    if (!ROOM_RE.test(room)) { sidField.classList.add('hidden'); return null; }
    try {
      if (!fb.auth.currentUser) await signInAnonymously(fb.auth);
      metaCache = (await get(ref(fb.db, `debates/${room}/meta`))).val();
      sidField.classList.toggle('hidden', !metaCache?.askId);
      return metaCache;
    } catch (e) { console.error(e); return null; }
  }
  codeIn.addEventListener('input', () => { if (codeIn.value.trim().length === 5) peek(); });
  if (room0.length === 5) peek();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const room = codeIn.value.trim().toUpperCase();
    const name = nameIn.value.trim();
    const sid = sidIn.value.trim();
    err.classList.add('hidden');
    if (!ROOM_RE.test(room)) return showErr('방 코드 5자리를 확인해 주세요.');
    if (!name) return showErr('이름을 적어 주세요.');
    go.disabled = true; go.textContent = '연결 중…';
    try {
      const user = fb.auth.currentUser || (await signInAnonymously(fb.auth)).user;
      const meta = (await get(ref(fb.db, `debates/${room}/meta`))).val();
      if (!meta) throw new Error('그런 방이 없어요. 방 코드를 다시 확인해 주세요.');
      if (!meta.open) throw new Error('선생님이 방을 닫았어요.');
      if (meta.askId && !sid) { sidField.classList.remove('hidden'); throw new Error('이 방은 학번도 적어야 해요.'); }
      const me = ref(fb.db, `debates/${room}/members/${user.uid}`);
      const cur = (await get(me)).val();
      const rec = { name, joinedAt: cur?.joinedAt || serverTimestamp() };
      if (sid) rec.sid = sid;
      await set(me, rec);
      localStorage.setItem('dbb-student', JSON.stringify({ room, name, sid }));
      history.replaceState(null, '', `?room=${room}${EMU ? '&emu=1' : ''}`);
      board(room, user.uid, name);
    } catch (ex) {
      console.error(ex);
      showErr(String(ex.message || '').includes('PERMISSION') ? '들어갈 수 없어요. 방이 닫혔거나 코드가 틀렸을 수 있어요.' : (ex.message || '연결하지 못했어요.'));
      go.disabled = false; go.textContent = '입장하기';
    }
  });
  function showErr(m) { err.textContent = m; err.classList.remove('hidden'); }
}

function board(room, uid, myName) {
  const base = `debates/${room}`;
  let meta = {}, issues = {}, members = {};
  let cur = { iid: null, phase: null, showNames: null };
  let d = {}; // 현재 쟁점 데이터: mine, post, posts, comments, likes, marks, stances
  let issueSubs = [], nameSub = null;

  const titleEl = h('h1', { text: '실시간 토론 보드' });
  const status = h('span', { class: 'pill' }, h('span', { class: 'dot on' }), h('span', { text: '연결됨' }));
  const main = h('main', { style: 'max-width:1300px;margin:0 auto;padding:16px max(3vw,14px);display:flex;flex-direction:column;gap:16px' });
  root.replaceChildren(
    h('header', { class: 'top' }, logo(), titleEl, h('span', { class: 'pill' }, '방 ', h('b', { text: room })), h('span', { class: 'pill', text: myName }), h('span', { class: 'sp' }), status),
    main);

  // 화면 조각
  const closedNote = h('p', { class: 'notice warn hidden', role: 'alert', text: '선생님이 방을 닫았어요. 지금은 글을 올릴 수 없어요.' });
  const issueCard = h('section', { class: 'card' });
  const mineCard = h('section', { class: 'card' });
  const resultCard = h('section', { class: 'card hidden' });
  const othersHead = h('div', { class: 'row', style: 'margin-bottom:10px' }, h('h2', { style: 'font-size:18px', text: '친구들의 근거' }), h('span', { class: 'muted', style: 'font-size:14px', text: '공감(♡)을 누르고 댓글로 생각을 나눠 보세요' }));
  const othersBox = h('div');
  const othersCard = h('section', { class: 'card hidden' }, othersHead, othersBox);
  const reasons = makeReasons(othersBox);
  main.append(closedNote, issueCard, mineCard, resultCard, othersCard);

  // 근거 입력칸은 쟁점마다 한 번 만들어 두고 다시 그려도 유지
  let reasonUI = null;

  onValue(ref(fb.db, `${base}/meta`), (s) => {
    meta = s.val() || {};
    titleEl.textContent = meta.title || '실시간 토론 보드';
    closedNote.classList.toggle('hidden', !!meta.open);
    status.lastChild.textContent = meta.open ? '연결됨' : '방 닫힘';
    status.firstChild.classList.toggle('on', !!meta.open);
    resub();
  }, fail);
  onValue(ref(fb.db, `${base}/issues`), (s) => { issues = s.val() || {}; resub(); }, fail);

  function resub() {
    const iid = meta.current && issues[meta.current] ? meta.current : null;
    const phase = iid ? issues[iid].phase : null;
    const showNames = !!meta.showNames;
    if (showNames !== cur.showNames) {
      nameSub?.(); nameSub = null; members = {};
      if (showNames) nameSub = onValue(ref(fb.db, `${base}/members`), (s) => { members = s.val() || {}; draw(); }, () => {});
    }
    if (iid !== cur.iid || phase !== cur.phase) {
      issueSubs.forEach((u) => u()); issueSubs = [];
      if (iid !== cur.iid) { d = {}; reasonUI = null; }
      else d = { mine: d.mine, post: d.post };
      if (iid) {
        const sub = (path, key) => issueSubs.push(onValue(ref(fb.db, `${base}/${path}`), (s) => { d[key] = s.val(); draw(); }, (e) => console.warn(path, e.message)));
        sub(`stances/${iid}/${uid}`, 'mine');
        sub(`posts/${iid}/${uid}`, 'post');
        sub(`marks/${iid}`, 'marks');
        if (phase !== 'stance1') { sub(`posts/${iid}`, 'posts'); sub(`comments/${iid}`, 'comments'); sub(`likes/${iid}`, 'likes'); }
        if (phase === 'result') sub(`stances/${iid}`, 'stances');
      }
    }
    cur = { iid, phase, showNames };
    draw();
  }

  function nameOf(u) {
    if (u === uid) return '나';
    if (meta.showNames && members[u]?.name) return members[u].name;
    return nick(u, room);
  }

  function draw() {
    const iid = cur.iid;
    if (!iid) {
      issueCard.replaceChildren(h('p', { class: 'muted', style: 'margin:0;text-align:center;padding:24px 0', text: '선생님이 쟁점을 띄우기를 기다리고 있어요…' }));
      mineCard.classList.add('hidden'); resultCard.classList.add('hidden'); othersCard.classList.add('hidden');
      return;
    }
    const issue = issues[iid];
    const phase = issue.phase;
    const canWrite = !!meta.open;
    issueCard.replaceChildren(h('div', {},
      h('div', { class: 'row', style: 'margin-bottom:8px' }, h('span', { class: 'tag', text: PHASE_LABEL[phase] || '' })),
      h('h2', { class: 'issue-q', text: issue.q }),
      issue.desc ? h('p', { class: 'issue-d', text: issue.desc }) : null));

    // 내 입장
    mineCard.classList.remove('hidden');
    const mine = d.mine || {};
    const opts = optionsFor(issue);
    const kids = [];
    if (phase === 'stance1' || phase === 'open') {
      kids.push(h('h2', { style: 'font-size:18px;margin-bottom:10px', text: '나의 입장' }));
      kids.push(stanceButtons(opts, mine.s1, canWrite, async (v) => {
        await update(ref(fb.db, `${base}/stances/${iid}/${uid}`), { s1: v, at1: serverTimestamp() });
        if (d.post) await update(ref(fb.db, `${base}/posts/${iid}/${uid}`), { side: v }).catch(() => {});
      }));
      reasonUI ||= makeReasonUI(iid);
      reasonUI.sync(mine.s1, d.post, canWrite);
      kids.push(reasonUI.el);
    } else if (phase === 'stance2') {
      kids.push(h('h2', { style: 'font-size:18px;margin-bottom:4px', text: '토론을 듣고 지금 내 생각은?' }));
      kids.push(h('p', { class: 'muted', style: 'margin:0 0 10px', text: mine.s1 ? `처음 입장: ${optLabel(issue, mine.s1)} · 생각이 바뀌었다면 바꿔도 괜찮아요.` : '지금 생각에 가장 가까운 것을 골라 주세요.' }));
      kids.push(stanceButtons(opts, mine.s2, canWrite, (v) => update(ref(fb.db, `${base}/stances/${iid}/${uid}`), { s2: v, at2: serverTimestamp() })));
      if (mine.s2) kids.push(h('p', { class: 'notice ok', style: 'margin:10px 0 0', text: '제출했어요. 선생님이 결과를 공개할 때까지 기다려 주세요.' }));
    } else if (phase === 'result') {
      kids.push(h('h2', { style: 'font-size:18px;margin-bottom:6px', text: '나의 입장' }));
      const a = mine.s1 ? optLabel(issue, mine.s1) : '-';
      const b = mine.s2 ? optLabel(issue, mine.s2) : null;
      kids.push(h('p', { style: 'margin:0;font-size:18px' }, h('b', { text: issue.prepost && b ? `${a} → ${b}` : a }),
        issue.prepost && b && mine.s1 && mine.s1 !== mine.s2 ? h('span', { class: 'muted', text: '  (생각이 바뀌었어요)' }) : null));
    }
    mineCard.replaceChildren(...kids);

    // 결과
    if (phase === 'result') {
      resultCard.classList.remove('hidden');
      const st = d.stances || {};
      resultCard.replaceChildren(h('div', {}, h('h2', { style: 'font-size:18px;margin-bottom:12px', text: '우리 반 결과' }),
        bars(issue, st, 's1', issue.prepost ? '토론 전' : '입장 분포'),
        issue.prepost ? h('div', { style: 'margin-top:14px' }, bars(issue, st, 's2', '토론 후')) : null,
        issue.prepost ? h('div', { style: 'margin-top:14px' }, changeBox(issue, st)) : null));
    } else resultCard.classList.add('hidden');

    // 친구들의 근거
    if (phase === 'stance1') {
      othersCard.classList.remove('hidden');
      othersBox.replaceChildren(h('p', { class: 'muted', style: 'margin:0', text: '선생님이 근거를 공개하면 친구들의 생각을 볼 수 있어요.' }));
      return;
    }
    othersCard.classList.remove('hidden');
    reasons.render({
      issue, posts: d.posts || {}, comments: d.comments || {}, likes: d.likes || {}, marks: d.marks || {},
      mode: 'student', me: uid, nameOf,
      canComment: canWrite && (phase === 'open' || phase === 'stance2'),
      canLike: canWrite,
      onLike: (t, on) => (on ? set(ref(fb.db, `${base}/likes/${iid}/${t}/${uid}`), true) : remove(ref(fb.db, `${base}/likes/${iid}/${t}/${uid}`))).catch(fail),
      onComment: async (post, parent, text) => {
        try {
          const c = { uid, post, text: text.slice(0, 300), at: serverTimestamp() };
          if (parent) c.parent = parent;
          await push(ref(fb.db, `${base}/comments/${iid}`), c);
          return true;
        } catch (e) { fail(e); return false; }
      },
      onDeleteComment: (cid) => remove(ref(fb.db, `${base}/comments/${iid}/${cid}`)).catch(fail),
    });
  }

  function stanceButtons(opts, val, enabled, onPick) {
    return h('div', { class: 'stances', role: 'group', 'aria-label': '입장 고르기' }, opts.map((o) => h('button', {
      class: 'stance-btn', type: 'button', 'aria-pressed': String(val === o.key), disabled: !enabled,
      onclick: () => Promise.resolve(onPick(o.key)).catch(fail),
    }, h('span', { class: 'sw', style: `background:${o.color}` }), h('span', { text: o.label }))));
  }

  function makeReasonUI(iid) {
    const key = `dbb-draft-${room}-${iid}`;
    let tag = 'etc';
    const tagBtns = Object.entries(TAGS).map(([k, t]) => h('button', { class: 'tagbtn', type: 'button', 'aria-pressed': 'false', text: t, onclick: () => { tag = k; paintTags(); } }));
    const paintTags = () => tagBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(Object.keys(TAGS)[i] === tag)));
    const ta = h('textarea', { rows: 4, maxlength: 500, placeholder: '왜 그렇게 생각하나요? 근거를 적어 주세요. (500자까지)' });
    ta.value = localStorage.getItem(key) || '';
    const cnt = h('span', { class: 'muted', style: 'font-size:13px' });
    const btn = h('button', { class: 'btn primary', type: 'button', text: '근거 올리기' });
    const note = h('p', { class: 'muted', style: 'margin:0;font-size:14px' });
    const upd = () => { cnt.textContent = `${ta.value.length}/500`; };
    ta.addEventListener('input', () => { localStorage.setItem(key, ta.value); upd(); });
    let side = null, posted = null, loaded = false;
    btn.addEventListener('click', async () => {
      const text = ta.value.trim();
      if (!side) return toast('먼저 입장을 골라 주세요');
      if (!text) return toast('근거를 적어 주세요');
      btn.disabled = true;
      const wasPosted = !!posted;
      try {
        await set(ref(fb.db, `debates/${room}/posts/${iid}/${uid}`), { side, tag, text, at: serverTimestamp() });
        toast(wasPosted ? '근거를 고쳤어요' : '근거를 올렸어요');
      } catch (e) { fail(e); }
      btn.disabled = false;
    });
    upd(); paintTags();
    const el = h('div', { style: 'margin-top:16px;display:flex;flex-direction:column;gap:10px' },
      h('div', { class: 'row' }, h('b', { text: '근거' }), h('span', { class: 'muted', style: 'font-size:14px', text: '어떤 종류의 근거인가요?' })),
      h('div', { class: 'tags' }, tagBtns), ta,
      h('div', { class: 'row' }, btn, cnt, h('span', { style: 'flex:1' }), note));
    return {
      el,
      sync(s1, post, enabled) {
        side = s1 || null;
        posted = post || null;
        if (post && !loaded) { loaded = true; if (!ta.value.trim()) { ta.value = post.text || ''; } tag = post.tag || 'etc'; paintTags(); upd(); }
        btn.textContent = post ? '근거 고치기' : '근거 올리기';
        btn.disabled = !enabled;
        ta.disabled = !enabled;
        note.textContent = !s1 ? '입장을 먼저 고르면 근거를 올릴 수 있어요.' : post ? '올렸어요 ✓ 선생님 화면에 보여요.' : '';
      },
    };
  }

  function fail(e) {
    console.error(e);
    toast(String(e?.message || '').includes('PERMISSION') ? '지금 단계에서는 할 수 없어요' : '저장하지 못했어요. 연결을 확인해 주세요.');
  }
}
