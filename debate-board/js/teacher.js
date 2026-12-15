import {
  setup, $, h, toast, newRoomCode, copyText, notConfigured, EMU, brand, GOOGLE_SVG, logo,
  TYPE_LABEL, PHASE_LABEL, phasesFor, optionsFor, optLabel, TAGS, nick, bars, changeBox,
  onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut,
  ref, get, set, update, remove, push, onValue, serverTimestamp,
} from './common.js';
import { makeReasons } from './reasons.js';
import qrcode from './qr.js';

const root = $('#app');
const fb = setup();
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
  const points = [
    ['📋', '쟁점을 여러 개 미리 넣어 두고 차례로 띄워요'],
    ['📊', '입장 분포와 근거가 실시간으로 모여요'],
    ['🔁', '토론 전후 입장 변화를 한눈에 비교해요'],
  ];
  root.replaceChildren(h('div', { class: 'hero' },
    h('header', { class: 'hero-top' }, brand('선생님', 'index.html' + location.search)),
    h('main', { class: 'hero-main' },
      h('section', {},
        h('span', { class: 'eyebrow' }, h('i'), '선생님 대시보드'),
        h('h1', {}, '토론 수업을', h('br'), '바로 시작해요.'),
        h('p', { class: 'lead', text: '방을 만들고 QR을 띄우면 학생들이 로그인 없이 들어와요.' }),
        h('div', { style: 'display:flex;flex-direction:column;gap:12px' }, points.map(([ic, t]) => h('div', { class: 'row', style: 'font-size:16px' }, h('span', { style: 'font-size:22px', text: ic }), h('span', { text: t }))))),
      h('section', {},
        h('div', { class: 'login-card' },
          h('h2', { style: 'font-size:24px;font-weight:800;letter-spacing:-.03em;margin-bottom:6px', text: '로그인' }),
          h('p', { class: 'muted', style: 'margin:0 0 20px', text: '만든 토론방과 학생 응답은 이 계정에 저장돼요.' }),
          btn, err,
          h('p', { class: 'muted', style: 'margin:18px 0 0;font-size:13px', text: '학생은 로그인할 필요가 없어요. 학생 화면은 첫 화면의 "학생으로 참여하기"로 들어가요.' }))))));
}

/* ---------- 방 목록 ---------- */
function roomList(user) {
  const titleIn = h('input', { type: 'text', maxlength: 40, placeholder: '토론방 이름 (예: 2학년 3반 통합사회 · 3단원 토론)', 'aria-label': '토론방 이름' });
  const make = h('button', { class: 'btn', type: 'submit', text: '＋ 토론방 만들기' });
  const list = h('div', {}, h('p', { class: 'muted', text: '불러오는 중…' }));
  const who = user.displayName || (user.email || '').split('@')[0] || '선생님';
  root.replaceChildren(
    h('header', { class: 'top' }, brand('선생님', 'index.html' + location.search), h('span', { class: 'sp' }),
      h('span', { class: 'avatar', 'aria-hidden': 'true', text: who.slice(0, 1).toUpperCase() }),
      h('span', { class: 'muted', style: 'font-size:14px', text: user.email || '' }),
      h('button', { class: 'btn small', type: 'button', text: '로그아웃', onclick: () => signOut(fb.auth) })),
    h('main', { class: 'dash' },
      h('h2', { class: 'hi', text: `안녕하세요, ${who} 선생님 👋` }),
      h('p', { class: 'muted', style: 'margin:0', text: '토론방 하나에 쟁점을 여러 개 넣고, 수업 흐름에 맞춰 차례로 띄울 수 있어요.' }),
      h('form', { class: 'create', onsubmit: create },
        h('div', { class: 't' }, '새 토론방', h('span', { text: '이름은 나중에 설정에서 바꿀 수 있어요' })),
        titleIn, make),
      list));

  async function create(e) {
    e.preventDefault();
    make.disabled = true;
    try {
      let code;
      for (let i = 0; i < 6; i++) {
        code = newRoomCode();
        if (!(await get(ref(fb.db, `debates/${code}/meta`))).exists()) break;
      }
      const title = titleIn.value.trim() || '토론 ' + new Date().toLocaleDateString('ko-KR');
      await set(ref(fb.db, `debates/${code}/meta`), { owner: user.uid, title, open: true, askId: false, showNames: false, createdAt: serverTimestamp() });
      await set(ref(fb.db, `teachers/${user.uid}/debates/${code}`), { title, createdAt: serverTimestamp() });
      nav(code);
    } catch (ex) { console.error(ex); toast('방을 만들지 못했어요'); make.disabled = false; }
  }

  unsubs.push(onValue(ref(fb.db, `teachers/${user.uid}/debates`), (s) => {
    const rooms = Object.entries(s.val() || {}).sort((a, b) => (b[1].createdAt || 0) - (a[1].createdAt || 0));
    if (!rooms.length) {
      return list.replaceChildren(h('div', { class: 'empty' },
        h('div', { class: 'big-ic', text: '💬' }),
        h('p', { style: 'margin:0;font-weight:700;color:var(--ink);font-size:17px', text: '아직 만든 토론방이 없어요' }),
        h('p', { style: 'margin:6px 0 0', text: '위에 이름을 적고 첫 토론방을 만들어 보세요.' })));
    }
    list.replaceChildren(
      h('div', { class: 'sec-title' }, h('h3', { text: '내 토론방' }), h('span', { class: 'muted', style: 'font-size:14px', text: `${rooms.length}개` })),
      h('div', { class: 'room-grid' }, rooms.map(([code, r]) => {
        const del = h('button', { class: 'del', type: 'button', text: '삭제', 'aria-label': `${r.title} 삭제` });
        del.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          if (!confirm(`"${r.title}" 방과 학생들이 쓴 내용을 모두 지울까요? 되돌릴 수 없어요.`)) return;
          try {
            await remove(ref(fb.db, `debates/${code}`));
            await remove(ref(fb.db, `teachers/${user.uid}/debates/${code}`));
            toast('삭제했어요');
          } catch (ex) { console.error(ex); toast('삭제하지 못했어요'); }
        });
        const card = h('div', { class: 'room', role: 'button', tabindex: '0', 'aria-label': `${r.title} 열기` },
          h('span', { class: 'code', text: code }),
          h('div', { class: 'name', text: r.title }),
          h('div', { class: 'foot' },
            h('span', { text: r.createdAt ? new Date(r.createdAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }) : '' }),
            h('span', { class: 'sp' }), del, h('span', { class: 'go', text: '들어가기 →' })));
        card.addEventListener('click', () => nav(code));
        card.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target === card) nav(code); });
        return card;
      })));
  }));
}

/* ---------- 방 화면 ---------- */
function roomView(user, code) {
  const base = `debates/${code}`;
  let data = null, sel = null, presenting = null;
  const reasonsBox = h('div');
  const reasons = makeReasons(reasonsBox);
  let reasonsFor = null;

  const titleEl = h('h1', { text: '…' });
  const counts = h('span', { class: 'pill' });
  const openBtn = h('button', { class: 'btn small', type: 'button' });
  const side = h('aside', { class: 'card', style: 'display:flex;flex-direction:column;gap:8px;position:sticky;top:76px' });
  const panel = h('div', { style: 'display:flex;flex-direction:column;gap:16px;min-width:0' });

  root.replaceChildren(
    h('header', { class: 'top' },
      h('button', { class: 'btn small', type: 'button', text: '← 방 목록', onclick: () => nav(null) }),
      logo(),
      titleEl,
      h('span', { class: 'pill' }, '방 코드 ', h('b', { text: code })),
      counts, h('span', { class: 'sp' }),
      h('button', { class: 'btn small', type: 'button', text: 'QR·코드 크게 보기', onclick: showBig }),
      h('button', { class: 'btn small', type: 'button', text: '학생 주소 복사', onclick: () => copyText(studentUrl(code)) }),
      h('button', { class: 'btn small', type: 'button', text: '⚙ 설정', onclick: settings }),
      h('button', { class: 'btn small', type: 'button', text: '⬇ 결과 내려받기', onclick: exportCsv }),
      h('button', { class: 'btn small primary', type: 'button', text: '🖥 발표 모드', onclick: present }),
      openBtn),
    h('main', { class: 'wrap', style: 'display:grid;grid-template-columns:minmax(220px,280px) minmax(0,1fr);gap:16px;align-items:start' }, side, panel));

  openBtn.addEventListener('click', () => update(ref(fb.db, `${base}/meta`), { open: !data?.meta?.open }).catch(fail));

  unsubs.push(onValue(ref(fb.db, base), (s) => {
    data = s.val();
    if (!data?.meta) { root.replaceChildren(h('div', { class: 'center' }, h('div', { class: 'panel' }, h('h2', { text: '방을 찾을 수 없어요' }), h('button', { class: 'btn', type: 'button', text: '방 목록으로', onclick: () => nav(null) })))); return; }
    render();
  }, (e) => { console.error(e); toast('이 방을 볼 권한이 없어요'); }));
  const tick = setInterval(() => reasons.rerender(), 20000);
  unsubs.push(() => clearInterval(tick));
  unsubs.push(() => presenting?.close());

  const issueList = () => Object.entries(data?.issues || {}).map(([iid, v]) => ({ iid, ...v })).sort((a, b) => (a.order || 0) - (b.order || 0));
  const members = () => data?.members || {};
  const realName = (u) => { const m = members()[u]; return m ? (m.sid ? `${m.sid} ${m.name}` : m.name) : '(나간 학생)'; };

  function render() {
    const meta = data.meta;
    titleEl.textContent = meta.title;
    document.title = `${meta.title} · 토론 보드`;
    counts.textContent = `참여 ${Object.keys(members()).length}명`;
    openBtn.textContent = meta.open ? '🔓 방 열림 (누르면 닫기)' : '🔒 방 닫힘 (누르면 열기)';
    const list = issueList();
    if (sel && !data.issues?.[sel]) sel = null;
    if (!sel) sel = meta.current && data.issues?.[meta.current] ? meta.current : list[0]?.iid || null;

    side.replaceChildren(...[
      h('div', { class: 'row' }, h('b', { style: 'flex:1', text: `쟁점 ${list.length}개` }), h('button', { class: 'btn small primary', type: 'button', text: '+ 새 쟁점', onclick: () => issueDialog() })),
      ...list.map((it, i) => h('button', {
        type: 'button', class: 'btn', style: `justify-content:flex-start;text-align:left;height:auto;padding:8px 10px;flex-direction:column;align-items:flex-start;gap:2px;${it.iid === sel ? 'border-color:var(--accent);background:var(--accentF)' : ''}`,
        onclick: () => { sel = it.iid; render(); },
      }, h('span', { style: 'font-size:13px;color:var(--mute)', text: `${i + 1}. ${TYPE_LABEL[it.type] || ''}${meta.current === it.iid ? ' · 📡 학생 화면에 띄움' : ''}` }), h('span', { text: it.q }))),
      list.length ? null : h('p', { class: 'muted', style: 'margin:0;font-size:14px', text: '쟁점을 추가해 주세요. 수업에서 다룰 쟁점을 여러 개 미리 넣어 두고 차례로 띄울 수 있어요.' })].filter(Boolean));

    if (!sel) {
      panel.replaceChildren(h('div', { class: 'card', style: 'text-align:center' },
        h('p', { class: 'muted', style: 'margin:0', text: '학생들은 이 QR이나 방 코드로 들어와요.' }),
        h('div', { style: 'font:700 clamp(48px,8vw,96px)/1 var(--code);letter-spacing:.12em;margin:10px 0', text: code }),
        qrBox(studentUrl(code), '220px'),
        h('p', { style: 'word-break:break-all;margin:8px 0 0', text: studentUrl(code) })));
      presenting?.update();
      return;
    }
    const issue = data.issues[sel];
    const iid = sel;
    const st = data.stances?.[iid] || {};
    const posts = data.posts?.[iid] || {};
    const mem = Object.keys(members());
    const n1 = Object.values(st).filter((x) => x?.s1).length;
    const n2 = Object.values(st).filter((x) => x?.s2).length;
    const isCur = meta.current === iid;
    const phases = phasesFor(issue);

    const stepper = h('div', { class: 'phase' }, phases.map((p) => h('button', {
      class: 'btn small', type: 'button', 'aria-current': issue.phase === p ? 'step' : null, text: PHASE_LABEL[p],
      onclick: async () => {
        try {
          await update(ref(fb.db), { [`${base}/issues/${iid}/phase`]: p, [`${base}/meta/current`]: iid });
        } catch (e) { fail(e); }
      },
    })));
    const nextIdx = phases.indexOf(issue.phase) + 1;

    const missing1 = mem.filter((u) => !st[u]?.s1);
    const missingPost = mem.filter((u) => !posts[u]);
    const missing2 = mem.filter((u) => !st[u]?.s2);

    panel.replaceChildren(
      h('section', { class: 'card', style: 'display:flex;flex-direction:column;gap:12px' },
        h('div', { class: 'row' },
          h('span', { class: 'tag', text: TYPE_LABEL[issue.type] }),
          issue.prepost ? h('span', { class: 'tag', text: '사전·사후 비교' }) : null,
          h('span', { style: 'flex:1' }),
          isCur ? h('span', { class: 'pill' }, h('span', { class: 'dot on' }), '학생 화면에 띄우는 중')
            : h('button', { class: 'btn small primary', type: 'button', text: '📡 학생 화면에 띄우기', onclick: () => update(ref(fb.db, `${base}/meta`), { current: iid }).catch(fail) }),
          isCur ? h('button', { class: 'btn small', type: 'button', text: '내리기', onclick: () => update(ref(fb.db, `${base}/meta`), { current: null }).catch(fail) }) : null,
          h('button', { class: 'btn small', type: 'button', text: '고치기', onclick: () => issueDialog(iid) }),
          h('button', { class: 'btn small danger', type: 'button', text: '삭제', onclick: () => delIssue(iid) })),
        h('h2', { class: 'issue-q', text: issue.q }),
        issue.desc ? h('p', { class: 'issue-d', style: 'margin:0', text: issue.desc }) : null,
        issue.type === 'multi' ? h('p', { class: 'muted', style: 'margin:0;font-size:14px', text: '선택지: ' + optionsFor(issue).map((o) => o.label).join(' / ') }) : null,
        h('div', {}, h('div', { class: 'muted', style: 'font-size:14px;margin-bottom:6px', text: '수업 단계 (누르면 학생 화면이 바로 바뀌어요)' }), stepper),
        nextIdx > 0 && nextIdx < phases.length ? h('div', {}, h('button', { class: 'btn primary', type: 'button', text: `다음 단계로: ${PHASE_LABEL[phases[nextIdx]]}`, onclick: () => stepper.children[nextIdx].click() })) : null,
        h('p', { class: 'muted', style: 'margin:0;font-size:14px', text: phaseHelp(issue.phase) })),
      h('section', { class: 'card', style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px' },
        h('div', {},
          bars(issue, st, 's1', issue.prepost ? '토론 전 입장' : '입장 분포'),
          issue.prepost && (n2 || issue.phase === 'stance2' || issue.phase === 'result') ? h('div', { style: 'margin-top:14px' }, bars(issue, st, 's2', '토론 후 입장')) : null),
        h('div', { style: 'display:flex;flex-direction:column;gap:10px' },
          h('div', {}, h('b', { text: '참여 현황' }),
            h('p', { style: 'margin:4px 0 0', text: `입장 ${n1}/${mem.length}명 · 근거 ${Object.keys(posts).length}/${mem.length}명${issue.prepost ? ` · 다시 입장 ${n2}/${mem.length}명` : ''}` })),
          missingList('아직 입장을 안 낸 학생', missing1),
          missingList('아직 근거를 안 쓴 학생', missingPost),
          issue.prepost && (issue.phase === 'stance2' || issue.phase === 'result') ? missingList('아직 다시 입장을 안 낸 학생', missing2) : null,
          issue.prepost && n2 ? changeBox(issue, st) : null)),
      h('section', { class: 'card' },
        h('div', { class: 'row', style: 'margin-bottom:10px' }, h('h2', { style: 'font-size:18px', text: '학생 근거' }),
          h('span', { class: 'muted', style: 'font-size:14px', text: '⭐ 추천은 학생 화면·발표 모드에서 위로 올라가요. 숨기기는 다른 학생에게 안 보여요.' })),
        reasonsBox));

    if (reasonsFor !== iid) reasonsFor = iid;
    reasons.render({
      issue, posts, comments: data.comments?.[iid] || {}, likes: data.likes?.[iid] || {}, marks: data.marks?.[iid] || {},
      mode: 'teacher', me: null, nameOf: realName, canComment: false, canLike: false,
      onMark: (key, field, v) => update(ref(fb.db, `${base}/marks/${iid}/${key}`), { [field]: v || null }).catch(fail),
    });
    presenting?.update();
  }

  function missingList(label, uids) {
    if (!uids.length) return null;
    return h('details', {}, h('summary', { style: 'cursor:pointer;font-size:14px', text: `${label} ${uids.length}명` }),
      h('p', { style: 'margin:6px 0 0;font-size:14px', text: uids.map(realName).sort((a, b) => a.localeCompare(b, 'ko', { numeric: true })).join(', ') }));
  }

  function phaseHelp(p) {
    return {
      stance1: '학생들이 입장을 고르고 근거를 써요. 다른 친구의 근거는 아직 안 보여요.',
      open: '학생들이 서로의 근거를 보고 공감·댓글·답글을 달아요. 늦게 온 학생은 지금도 입장과 근거를 낼 수 있어요.',
      stance2: '토론을 마치고 다시 입장을 골라요. 댓글은 계속 달 수 있어요.',
      result: '학생 화면에 입장 분포(와 변화)가 공개돼요. 근거 수정·댓글은 멈춰요.',
    }[p] || '';
  }

  /* 쟁점 추가·고치기 */
  function issueDialog(iid) {
    const old = iid ? data.issues[iid] : null;
    const hasAnswers = iid && Object.keys(data.stances?.[iid] || {}).length > 0;
    const qIn = h('textarea', { rows: 2, maxlength: 200, placeholder: '예: 청소년의 SNS 이용 시간을 법으로 제한해야 한다' });
    qIn.value = old?.q || '';
    const dIn = h('textarea', { rows: 4, maxlength: 1000, placeholder: '배경 설명이나 읽기 자료 요약 (선택). 출처를 함께 적어 두면 좋아요.' });
    dIn.value = old?.desc || '';
    const typeSel = h('select', { disabled: hasAnswers }, Object.entries(TYPE_LABEL).map(([v, t]) => h('option', { value: v, text: t })));
    typeSel.value = old?.type || 'pm';
    const optIn = h('textarea', { rows: 4, placeholder: '한 줄에 하나씩 (2~6개)\n예:\n규제 강화\n자율 규제\n현행 유지', disabled: hasAnswers });
    optIn.value = (old?.options || []).join('\n');
    const optField = h('label', { class: 'field' }, h('span', { text: '선택지' }), optIn);
    const pre = h('input', { type: 'checkbox' }); pre.checked = old ? !!old.prepost : true;
    const showNow = h('input', { type: 'checkbox' }); showNow.checked = !old && !data.meta.current;
    const sync = () => optField.classList.toggle('hidden', typeSel.value !== 'multi');
    typeSel.addEventListener('change', sync); sync();
    const err = h('p', { class: 'notice warn hidden' });
    const dlg = h('dialog', { style: 'width:min(640px,96vw)' }, h('form', { method: 'dialog', style: 'display:flex;flex-direction:column;gap:4px' },
      h('h2', { style: 'font-size:20px;margin-bottom:10px', text: old ? '쟁점 고치기' : '새 쟁점' }),
      h('label', { class: 'field' }, h('span', { text: '쟁점 (질문 또는 주장)' }), qIn),
      h('label', { class: 'field' }, h('span', { text: '설명 (선택)' }), dIn),
      h('label', { class: 'field' }, h('span', { text: '형식' + (hasAnswers ? ' (학생 응답이 있어서 바꿀 수 없어요)' : '') }), typeSel),
      optField,
      h('label', { class: 'row', style: 'margin-bottom:8px' }, pre, h('span', { text: '사전·사후 입장 비교 (토론 후 한 번 더 입장 받기)' })),
      old ? null : h('label', { class: 'row', style: 'margin-bottom:8px' }, showNow, h('span', { text: '만들자마자 학생 화면에 띄우기' })),
      err,
      h('div', { class: 'row', style: 'justify-content:flex-end' },
        h('button', { class: 'btn', value: 'cancel', formnovalidate: true, text: '취소' }),
        h('button', { class: 'btn primary', value: 'ok', text: '저장' }))));
    document.body.append(dlg);
    dlg.querySelector('form').addEventListener('submit', (e) => {
      if (e.submitter?.value !== 'ok') return;
      const q = qIn.value.trim();
      const opts = optIn.value.split('\n').map((x) => x.trim()).filter(Boolean);
      let msg = '';
      if (!q) msg = '쟁점을 적어 주세요.';
      else if (typeSel.value === 'multi' && (opts.length < 2 || opts.length > 6)) msg = '선택지는 2~6개를 한 줄에 하나씩 적어 주세요.';
      if (msg) { e.preventDefault(); err.textContent = msg; err.classList.remove('hidden'); }
    });
    dlg.addEventListener('close', async () => {
      dlg.remove();
      if (dlg.returnValue !== 'ok') return;
      const rec = {
        q: qIn.value.trim().slice(0, 200), desc: dIn.value.trim().slice(0, 1000) || null, type: typeSel.value, prepost: pre.checked,
        options: typeSel.value === 'multi' ? optIn.value.split('\n').map((x) => x.trim().slice(0, 40)).filter(Boolean).slice(0, 6) : null,
      };
      try {
        if (old) {
          if (!rec.prepost && old.phase === 'stance2') rec.phase = 'open';
          await update(ref(fb.db, `${base}/issues/${iid}`), rec);
          toast('고쳤어요');
        } else {
          const r = push(ref(fb.db, `${base}/issues`));
          await set(r, { ...rec, phase: 'stance1', order: Date.now(), createdAt: serverTimestamp() });
          sel = r.key;
          if (showNow.checked) await update(ref(fb.db, `${base}/meta`), { current: r.key });
          render();
          toast('쟁점을 추가했어요');
        }
      } catch (e) { fail(e); }
    });
    dlg.showModal();
  }

  async function delIssue(iid) {
    if (!confirm(`"${data.issues[iid].q}" 쟁점과 학생 응답·근거·댓글을 모두 지울까요? 되돌릴 수 없어요.`)) return;
    const up = {};
    for (const k of ['issues', 'stances', 'posts', 'comments', 'likes', 'marks']) up[`${base}/${k}/${iid}`] = null;
    if (data.meta.current === iid) up[`${base}/meta/current`] = null;
    try { await update(ref(fb.db), up); sel = null; toast('삭제했어요'); } catch (e) { fail(e); }
  }

  /* 설정 */
  function settings() {
    const m = data.meta;
    const tIn = h('input', { type: 'text', maxlength: 40, value: m.title || '' });
    const askId = h('input', { type: 'checkbox' }); askId.checked = !!m.askId;
    const showNames = h('input', { type: 'checkbox' }); showNames.checked = !!m.showNames;
    const dlg = h('dialog', {}, h('form', { method: 'dialog', style: 'display:flex;flex-direction:column;gap:4px' },
      h('h2', { style: 'font-size:20px;margin-bottom:10px', text: '방 설정' }),
      h('label', { class: 'field' }, h('span', { text: '방 이름' }), tIn),
      h('label', { class: 'row', style: 'margin-bottom:8px' }, askId, h('span', { text: '학생이 들어올 때 학번도 받기' })),
      h('label', { class: 'row', style: 'margin-bottom:4px' }, showNames, h('span', { text: '학생끼리 서로 실명 보이기' })),
      h('p', { class: 'muted', style: 'margin:0 0 12px;font-size:14px', text: '끄면(기본) 학생 화면과 발표 모드에는 "익명 수달 27"처럼 보이고, 선생님 화면에만 실명이 보여요. 발표 모드는 이 설정과 관계없이 늘 익명이에요.' }),
      h('div', { class: 'row', style: 'justify-content:flex-end' },
        h('button', { class: 'btn', value: 'cancel', text: '취소' }),
        h('button', { class: 'btn primary', value: 'ok', text: '저장' }))));
    document.body.append(dlg);
    dlg.addEventListener('close', async () => {
      dlg.remove();
      if (dlg.returnValue !== 'ok') return;
      const title = tIn.value.trim() || m.title;
      try {
        await update(ref(fb.db, `${base}/meta`), { title, askId: askId.checked, showNames: showNames.checked });
        await update(ref(fb.db, `teachers/${user.uid}/debates/${code}`), { title });
        toast('저장했어요');
      } catch (e) { fail(e); }
    });
    dlg.showModal();
  }

  /* 발표 모드 (전체 화면, 이름은 늘 익명) */
  function present() {
    if (!sel) return toast('먼저 쟁점을 추가해 주세요');
    let onlyStar = false;
    const box = h('div', { class: 'present', role: 'dialog', 'aria-label': '발표 모드' });
    const body = h('div', { style: 'max-width:1600px;margin:0 auto;display:flex;flex-direction:column;gap:20px' });
    const starBtn = h('button', { class: 'btn small', type: 'button', 'aria-pressed': 'false', text: '⭐ 추천 근거만' });
    const rBox = h('div');
    const r = makeReasons(rBox);
    starBtn.addEventListener('click', () => { onlyStar = !onlyStar; starBtn.setAttribute('aria-pressed', String(onlyStar)); starBtn.textContent = onlyStar ? '⭐ 추천 근거만 (켜짐)' : '⭐ 추천 근거만'; update2(); });
    const close = () => { box.remove(); document.removeEventListener('keydown', onKey); presenting = null; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    box.append(h('div', { class: 'row', style: 'position:sticky;top:0;justify-content:flex-end;margin-bottom:8px' },
      starBtn,
      h('button', { class: 'btn small', type: 'button', text: '전체 화면', onclick: () => box.requestFullscreen?.().catch(() => {}) }),
      h('button', { class: 'btn small', type: 'button', text: '닫기 (Esc)', onclick: close })), body);
    document.body.append(box);

    function update2() {
      const iid = sel;
      const issue = data?.issues?.[iid];
      if (!issue) return close();
      const st = data.stances?.[iid] || {};
      const showS2 = issue.prepost && (issue.phase === 'stance2' || issue.phase === 'result');
      body.replaceChildren(
        h('div', {}, h('div', { class: 'row', style: 'margin-bottom:8px' }, h('span', { class: 'tag', text: PHASE_LABEL[issue.phase] }), h('span', { class: 'muted', text: `방 코드 ${code}` })),
          h('h2', { class: 'issue-q', text: issue.q }),
          issue.desc ? h('p', { class: 'issue-d', text: issue.desc }) : null),
        h('div', { class: 'card', style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(380px,1fr));gap:24px' },
          bars(issue, st, 's1', issue.prepost ? '토론 전' : '입장 분포'),
          showS2 ? bars(issue, st, 's2', '토론 후') : null,
          showS2 ? changeBox(issue, st) : null),
        rBox);
      r.render({
        issue, posts: data.posts?.[iid] || {}, comments: {}, likes: data.likes?.[iid] || {}, marks: data.marks?.[iid] || {},
        mode: 'present', me: null, nameOf: (u) => nick(u, code), onlyStar,
      });
    }
    presenting = { update: update2, close };
    update2();
  }

  /* CSV 내려받기 (엑셀에서 바로 열림) */
  function exportCsv() {
    const rows = [['순서', '쟁점', '형식', '학번', '이름', '토론 전 입장', '토론 후 입장', '근거 종류', '근거', '받은 공감', '쓴 댓글 수']];
    const crow = [['순서', '쟁점', '근거 쓴 학생', '댓글 쓴 학생', '답글 여부', '댓글', '받은 공감', '숨김']];
    issueList().forEach((it, i) => {
      const st = data.stances?.[it.iid] || {};
      const posts = data.posts?.[it.iid] || {};
      const cm = data.comments?.[it.iid] || {};
      const lk = data.likes?.[it.iid] || {};
      const mk = data.marks?.[it.iid] || {};
      const uids = new Set([...Object.keys(members()), ...Object.keys(st), ...Object.keys(posts)]);
      const key = (u) => `${members()[u]?.sid || ''} ${members()[u]?.name || ''}`;
      for (const u of [...uids].sort((a, b) => key(a).localeCompare(key(b), 'ko', { numeric: true }))) {
        const m = members()[u] || {};
        const p = posts[u];
        rows.push([i + 1, it.q, TYPE_LABEL[it.type], m.sid || '', m.name || '', optLabel(it, st[u]?.s1), optLabel(it, st[u]?.s2), p ? TAGS[p.tag] || '' : '', p?.text || '',
          Object.keys(lk['p_' + u] || {}).length, Object.values(cm).filter((c) => c.uid === u).length]);
      }
      for (const [cid, c] of Object.entries(cm).sort((a, b) => (a[1].at || 0) - (b[1].at || 0))) {
        crow.push([i + 1, it.q, realName(c.post), realName(c.uid), c.parent ? '답글' : '', c.text, Object.keys(lk['c_' + cid] || {}).length, mk['c_' + cid]?.hidden ? '숨김' : '']);
      }
    });
    const csv = (rs) => '﻿' + rs.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const day = new Date().toISOString().slice(0, 10);
    download(csv(rows), `토론-${code}-입장과근거-${day}.csv`);
    if (crow.length > 1) setTimeout(() => download(csv(crow), `토론-${code}-댓글-${day}.csv`), 400);
  }
  function download(text, name) {
    const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })), download: name });
    document.body.append(a); a.click(); a.remove();
  }

  function showBig() {
    const dlg = h('dialog', { style: 'width:min(900px,96vw);text-align:center' },
      qrBox(studentUrl(code), 'min(52vh,420px)'),
      h('p', { class: 'muted', style: 'margin:6px 0 0', text: '휴대폰 카메라로 찍으면 방 코드가 들어간 채로 열려요' }),
      h('p', { style: 'margin:6px 0 0' }, h('a', { href: qrDataUrl(studentUrl(code)), download: `토론보드-QR-${code}.gif`, text: 'QR 이미지 저장' })),
      h('p', { class: 'muted', style: 'margin:16px 0 0', text: '학생 주소' }),
      h('p', { style: 'font-size:clamp(16px,2.4vw,26px);word-break:break-all;margin:4px 0 0', text: studentUrl(code).replace(/^https?:\/\//, '') }),
      h('p', { class: 'muted', style: 'margin:18px 0 0', text: '방 코드' }),
      h('div', { style: 'font:700 clamp(48px,10vw,120px)/1 var(--code);letter-spacing:.12em;margin:10px 0', text: code }),
      h('form', { method: 'dialog' }, h('button', { class: 'btn', text: '닫기' })));
    document.body.append(dlg);
    dlg.addEventListener('close', () => dlg.remove());
    dlg.showModal();
  }
}

function makeQr(text) { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q; }
function qrBox(text, size) {
  const box = h('div', { style: `width:${size};height:${size};margin:8px auto 0;background:#fff;padding:10px;border-radius:12px` });
  box.innerHTML = makeQr(text).createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  box.firstElementChild?.setAttribute('style', 'width:100%;height:100%;display:block');
  box.firstElementChild?.setAttribute('aria-label', '학생 접속 QR 코드');
  return box;
}
function qrDataUrl(text) { return makeQr(text).createDataURL(10, 4); }

function fail(e) { console.error(e); toast('저장하지 못했어요. 권한이나 연결을 확인해 주세요.'); }
