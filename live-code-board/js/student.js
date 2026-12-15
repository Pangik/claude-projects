import {
  setup, $, h, toast, ROOM_RE, maskSecrets, KIND_LABEL, previewFrame, tabIndent, copyText, ago, notConfigured,
  signInAnonymously, onAuthStateChanged, ref, get, update, onValue, serverTimestamp,
} from './common.js';

const root = $('#app');
const fb = setup();
if (!fb) notConfigured(root); else start();

function start() {
  const params = new URLSearchParams(location.search);
  const saved = JSON.parse(localStorage.getItem('lcb-student') || '{}');
  const room0 = (params.get('room') || saved.room || '').toUpperCase();

  const codeIn = h('input', { type: 'text', id: 'room', value: room0, maxlength: 5, autocomplete: 'off', placeholder: '예: K7QM2', style: 'text-transform:uppercase;font-family:var(--code);letter-spacing:.15em' });
  const nameIn = h('input', { type: 'text', id: 'name', value: saved.name || '', maxlength: 20, autocomplete: 'off', placeholder: '예: 2-3 15번 또는 별명' });
  const err = h('p', { class: 'notice warn hidden', role: 'alert' });
  const go = h('button', { class: 'btn primary', type: 'submit', text: '입장하기' });
  const form = h('form', { class: 'panel' },
    h('h2', { text: '실시간 코드 보드' }),
    h('p', { class: 'muted', text: '선생님이 알려준 방 코드를 넣고 들어오세요. 쓰는 내용이 선생님 화면에 바로 보여요.' }),
    h('label', { class: 'field' }, h('span', { text: '방 코드' }), codeIn),
    h('label', { class: 'field' }, h('span', { text: '반·번호 또는 별명 (실명은 적지 않아도 돼요)' }), nameIn),
    err, go);
  root.replaceChildren(h('div', { class: 'center' }, form));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const room = codeIn.value.trim().toUpperCase();
    const name = nameIn.value.trim();
    err.classList.add('hidden');
    if (!ROOM_RE.test(room)) return showErr('방 코드 5자리를 확인해 주세요.');
    if (!name) return showErr('반·번호나 별명을 적어 주세요.');
    go.disabled = true; go.textContent = '연결 중…';
    try {
      const user = fb.auth.currentUser || (await signInAnonymously(fb.auth)).user;
      const meta = (await get(ref(fb.db, `rooms/${room}/meta`))).val();
      if (!meta) throw new Error('그런 방이 없어요. 방 코드를 다시 확인해 주세요.');
      if (!meta.open) throw new Error('선생님이 방을 닫았어요.');
      const me = ref(fb.db, `rooms/${room}/students/${user.uid}`);
      const cur = (await get(me)).val();
      await update(me, { name, joinedAt: cur?.joinedAt || serverTimestamp(), updatedAt: serverTimestamp(), kind: cur?.kind || 'prompt', content: cur?.content ?? (localStorage.getItem(`lcb-draft-${room}`) || ''), hand: cur?.hand || false });
      localStorage.setItem('lcb-student', JSON.stringify({ room, name }));
      history.replaceState(null, '', `?room=${room}${location.search.includes('emu') ? '&emu=1' : ''}`);
      board(room, user.uid, meta, cur, name);
    } catch (ex) {
      console.error(ex);
      showErr(ex.message?.includes('PERMISSION') ? '들어갈 수 없어요. 방이 닫혔거나 코드가 틀렸을 수 있어요.' : (ex.message || '연결하지 못했어요.'));
      go.disabled = false; go.textContent = '입장하기';
    }
  });
  function showErr(m) { err.textContent = m; err.classList.remove('hidden'); }
}

function board(room, uid, meta0, cur, myName) {
  const base = `rooms/${room}`;
  const meRef = ref(fb.db, `${base}/students/${uid}`);
  const draftKey = `lcb-draft-${room}`;

  const status = h('span', { class: 'pill' }, h('span', { class: 'dot on' }), h('span', { text: '선생님 화면에 공유 중' }));
  const kindSel = h('select', { 'aria-label': '작성 종류' }, Object.entries(KIND_LABEL).map(([v, t]) => h('option', { value: v, text: t })));
  kindSel.value = cur?.kind || 'prompt';
  const editor = h('textarea', { id: 'editor', class: 'code', spellcheck: 'false', placeholder: '여기에 프롬프트나 코드를 써 보세요. 쓰는 내용이 선생님 화면에 실시간으로 보여요.' });
  editor.value = cur?.content ?? localStorage.getItem(draftKey) ?? '';
  tabIndent(editor);
  const secretNote = h('p', { class: 'notice warn hidden', role: 'status', text: 'API 키·비밀번호처럼 보이는 내용은 선생님 화면에서 [가림]으로 바뀌어 보여요. 개인정보나 키는 적지 마세요.' });
  const handBtn = h('button', { class: 'btn hand', type: 'button', 'aria-pressed': String(!!cur?.hand), text: '✋ 질문 있어요' });
  const qIn = h('textarea', { rows: 3, maxlength: 1000, placeholder: '어디서 막혔는지 짧게 적어 주세요 (선택)' });
  qIn.value = cur?.question || '';
  const qbox = h('div', { id: 'qbox', class: cur?.hand ? '' : 'hidden' }, qIn);
  const previewBtn = h('button', { class: 'btn', type: 'button', text: '미리보기' });
  const clearBtn = h('button', { class: 'btn danger', type: 'button', text: '전체 지우기', 'aria-controls': 'editor' });
  // Keep only the most recent clear in this editor until new text arrives.
  let cleared = null;
  function syncClearButton() {
    if (editor.value) cleared = null;
    clearBtn.disabled = !editor.value && !cleared;
    const label = cleared ? '되돌리기' : '전체 지우기';
    if (clearBtn.textContent !== label) clearBtn.textContent = label;
    clearBtn.classList.toggle('danger', !cleared);
  }
  syncClearButton();
  clearBtn.addEventListener('click', () => {
    if (editor.value) {
      cleared = { text: editor.value, start: editor.selectionStart, end: editor.selectionEnd,
        direction: editor.selectionDirection, top: editor.scrollTop, left: editor.scrollLeft };
      editor.value = '';
      editor.focus();
    } else if (cleared) {
      editor.value = cleared.text;
      editor.focus();
      editor.setSelectionRange(cleared.start, cleared.end, cleared.direction);
      editor.scrollTop = cleared.top;
      editor.scrollLeft = cleared.left;
      cleared = null;
    } else return;
    schedule();
    clearTimeout(timer);
    push();
    clearTimeout(editor._pv);
    if (showPreview) refreshPreview();
  });
  editor.addEventListener('keydown', e => {
    if (cleared && !editor.value && !e.isComposing && !e.altKey && !e.shiftKey &&
        (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (!e.repeat) clearBtn.click();
    }
  });
  const previewBox = h('div', { class: 'hidden', style: 'margin-top:10px' });
  const roomClosed = h('p', { class: 'notice warn hidden', role: 'alert', text: '선생님이 방을 닫았어요. 지금 쓰는 내용은 이 기기에만 저장돼요.' });

  const bcCard = h('section', { class: 'card hidden', id: 'broadcast' });
  const repliesList = h('div', {});
  const repliesCard = h('section', { class: 'card' }, h('h2', { text: '선생님 답변' }), repliesList);
  repliesList.append(h('p', { class: 'muted', text: '아직 답변이 없어요.' }));

  root.replaceChildren(
    h('header', { class: 'top' },
      h('h1', { text: meta0.title || '실시간 코드 보드' }),
      h('span', { class: 'pill' }, '방 ', h('b', { text: room })),
      h('span', { class: 'pill', text: myName }),
      h('span', { class: 'sp' }), status),
    h('main', { class: 'layout' },
      h('section', { class: 'card' },
        h('div', { class: 'bar' }, kindSel, previewBtn, clearBtn, h('span', { class: 'sp', style: 'flex:1' }), handBtn),
        roomClosed, secretNote, editor, qbox, previewBox),
      h('div', { class: 'side' }, bcCard, repliesCard)));

  // 실시간 저장(0.4초 묶음)
  let timer = null, open = true;
  const push = () => {
    timer = null;
    if (!open) return;
    const m = maskSecrets(editor.value);
    secretNote.classList.toggle('hidden', !m.found);
    update(meRef, { content: m.text.slice(0, 20000), kind: kindSel.value, updatedAt: serverTimestamp() }).catch(fail);
  };
  const schedule = () => {
    syncClearButton();
    try { localStorage.setItem(draftKey, editor.value); } catch {}
    if (!timer) timer = setTimeout(push, 400);
  };
  editor.addEventListener('input', schedule);
  kindSel.addEventListener('change', () => { push(); refreshPreview(); });
  if (editor.value) push();

  handBtn.addEventListener('click', () => {
    const on = handBtn.getAttribute('aria-pressed') !== 'true';
    setHand(on);
    update(meRef, { hand: on, handAt: on ? serverTimestamp() : null, question: on ? qIn.value.slice(0, 1000) : '' }).catch(fail);
    if (on) qIn.focus();
  });
  let qTimer;
  qIn.addEventListener('input', () => { clearTimeout(qTimer); qTimer = setTimeout(() => update(meRef, { question: qIn.value.slice(0, 1000) }).catch(fail), 500); });
  function setHand(on) {
    handBtn.setAttribute('aria-pressed', String(on));
    handBtn.textContent = on ? '✋ 질문 중 (누르면 내리기)' : '✋ 질문 있어요';
    qbox.classList.toggle('hidden', !on);
  }

  let showPreview = false;
  previewBtn.addEventListener('click', () => { showPreview = !showPreview; refreshPreview(); });
  editor.addEventListener('input', () => { if (showPreview) { clearTimeout(editor._pv); editor._pv = setTimeout(refreshPreview, 800); } });
  function refreshPreview() {
    previewBtn.textContent = showPreview ? '미리보기 닫기' : '미리보기';
    previewBox.classList.toggle('hidden', !showPreview);
    if (!showPreview) return previewBox.replaceChildren();
    if (kindSel.value !== 'html') return previewBox.replaceChildren(h('p', { class: 'muted', text: '미리보기는 종류가 "HTML/웹"일 때 쓸 수 있어요.' }));
    previewBox.replaceChildren(previewFrame(editor.value));
  }

  // 선생님이 손을 내리면 반영
  onValue(ref(fb.db, `${base}/students/${uid}/hand`), (s) => setHand(!!s.val()));

  // 방 상태·전체 공유
  onValue(ref(fb.db, `${base}/meta`), (s) => {
    const m = s.val();
    open = !!m?.open;
    roomClosed.classList.toggle('hidden', open);
    status.lastChild.textContent = open ? '선생님 화면에 공유 중' : '공유 멈춤';
    status.firstChild.classList.toggle('on', open);
    const bc = m?.broadcast;
    if (!bc) { bcCard.classList.add('hidden'); return; }
    const kids = [h('h2', { text: '📢 ' + (bc.title || '선생님이 공유한 내용') })];
    if (bc.from) kids.push(h('p', { class: 'muted', style: 'margin:0 0 8px;font-size:14px', text: bc.from }));
    if (bc.text) kids.push(h('p', { style: 'white-space:pre-wrap;margin:0 0 8px', text: bc.text }));
    if (bc.code) {
      kids.push(h('pre', { class: 'code', text: bc.code }));
      kids.push(h('div', { class: 'row', style: 'margin-top:8px' },
        h('button', { class: 'btn small', type: 'button', text: '복사', onclick: () => copyText(bc.code) }),
        bc.kind === 'html' ? h('button', { class: 'btn small', type: 'button', text: '미리보기', onclick: (e) => { e.target.replaceWith(previewFrame(bc.code)); } }) : null));
    }
    bcCard.replaceChildren(...kids);
    bcCard.classList.remove('hidden');
    flash(bcCard);
  });

  // 선생님 답변
  let seen = -1;
  let known = null; // 처음 불러올 때 이미 있던 답변은 자동 적용하지 않음
  const undoBar = h('div', { class: 'notice info hidden', role: 'status', style: 'margin-bottom:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap' });
  editor.before(undoBar);
  onValue(ref(fb.db, `${base}/replies/${uid}`), (s) => {
    const list = Object.entries(s.val() || {}).map(([id, r]) => ({ id, ...r })).sort((a, b) => (b.at || 0) - (a.at || 0));
    if (known) {
      const fresh = list.filter((r) => !known.has(r.id) && r.apply && r.code);
      if (fresh.length) {
        const before = editor.value;
        editor.value = fresh[0].code; schedule(); push();
        undoBar.replaceChildren(h('span', { style: 'flex:1', text: '⚡ 선생님이 내 작업을 바로 고쳐 줬어요.' }),
          h('button', { class: 'btn small', type: 'button', text: '되돌리기', onclick: () => { editor.value = before; schedule(); push(); undoBar.classList.add('hidden'); toast('원래 내용으로 돌렸어요'); } }),
          h('button', { class: 'btn small', type: 'button', text: '확인', onclick: () => undoBar.classList.add('hidden') }));
        undoBar.classList.remove('hidden');
      }
    }
    known = new Set(list.map((r) => r.id));
    if (!list.length) return repliesList.replaceChildren(h('p', { class: 'muted', text: '아직 답변이 없어요.' }));
    repliesList.replaceChildren(...list.map((r) => {
      const el = h('div', { class: 'reply' }, h('div', { class: 'meta', text: '선생님 · ' + ago(r.at) }));
      if (r.text) el.append(h('p', { text: r.text }));
      if (r.code) {
        el.append(h('pre', { class: 'code', text: r.code }), h('div', { class: 'row', style: 'margin-top:8px' },
          h('button', { class: 'btn small', type: 'button', text: '복사', onclick: () => copyText(r.code) }),
          h('button', { class: 'btn small', type: 'button', text: '내 작업에 적용', onclick: () => {
            if (!confirmReplace()) return;
            editor.value = r.code; schedule(); push(); toast('선생님 코드로 바꿨어요');
          } })));
      }
      return el;
    }));
    if (seen >= 0 && list.length > seen) { flash(repliesCard); toast('선생님 답변이 왔어요'); }
    seen = list.length;
  });

  function confirmReplace() {
    return !editor.value.trim() || window.confirm('지금 쓴 내용을 선생님 코드로 바꿀까요? (지금 내용은 사라져요)');
  }
  function flash(el) { el.classList.remove('new'); void el.offsetWidth; el.classList.add('new'); }
  function fail(e) {
    console.error(e);
    status.lastChild.textContent = '저장 안 됨';
    status.firstChild.classList.remove('on');
  }
}
