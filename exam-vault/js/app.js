// 출제 금고 · 화면과 기능
import { firebaseConfig } from './config.js';
import {
  initializeApp, getAuth, getDatabase, connectDatabaseEmulator, connectAuthEmulator,
  onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut,
  ref, get, set, update, remove,
} from './firebase.js';
import { readFile, isInfoTable, guessMeta, splitExam, parseInfo, groupKey, subjKey, examKey, curriculumOf } from './parse.js';
import { compare, topMatches, highlight, innerChecks, level, levelName, suggestStd, norm } from './sim.js';
import { STD } from './std-data.js';

/* ---------- Firebase ---------- */
const EMU = new URLSearchParams(location.search).has('emu');
const fbApp = initializeApp(EMU ? { apiKey: 'demo', projectId: 'demo-board', databaseURL: 'http://127.0.0.1:9000?ns=demo-board-default-rtdb' } : firebaseConfig);
const auth = getAuth(fbApp);
const db = getDatabase(fbApp);
if (EMU) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectDatabaseEmulator(db, '127.0.0.1', 9000); }
let UID = null;
const P = (p = '') => ref(db, `examVault/${UID}${p ? '/' + p : ''}`);

/* ---------- 작은 도구 ---------- */
const $ = (s, el = document) => el.querySelector(s);
const fill = (el, ...k) => el.replaceChildren(...k.flat(Infinity).filter((x) => x != null && x !== false));
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else if (k === 'style') el.setAttribute('style', v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c);
  return el;
}
const toast = (msg) => { const t = h('div', { class: 'toast', role: 'status', text: msg }); document.body.append(t); setTimeout(() => t.remove(), 2600); };
const r1 = (n) => Math.round(n * 10) / 10;
const pct = (n) => `${Math.round(n)}%`;
const fbKey = (s) => s.replace(/[.#$\[\]\/]/g, '_');
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const badge = (cls, text) => h('span', { class: 'badge b-' + cls, text });
const marked = (parts) => parts.map(([on, t]) => (on ? h('mark', { text: t }) : document.createTextNode(t)));
const itemText = (it) => [it.stem, ...(it.opts || []).map((o, i) => '①②③④⑤'[i] + ' ' + o)].join('\n');
const label = (m) => `${m.year}학년도 ${m.sem}학기 ${examKey(m.exam)} · ${m.subject}`;
function download(name, text, type = 'application/json') {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a); a.click(); a.remove();
}

/* ---------- 데이터 ---------- */
// V.exams[id] = {meta, items[]}, V.infos[gk] = {meta, items[]}, V.scopes[gk] = [코드], V.picks[gk][sec_no] = 코드, V.stds[과목키] = [{code,text,unit}]
const V = { exams: {}, infos: {}, scopes: {}, picks: {}, stds: {} };
async function loadVault() {
  const snap = await get(P());
  const v = snap.val() || {};
  V.exams = v.exams || {}; V.infos = v.infos || {}; V.scopes = v.scopes || {}; V.picks = v.picks || {}; V.stds = v.stds || {};
  for (const e of Object.values(V.exams)) { e.items = Object.values(e.items || {}); e.items.forEach((it) => { it.opts = it.opts ? Object.values(it.opts) : []; }); }
  for (const i of Object.values(V.infos)) i.items = Object.values(i.items || {});
}
const strip = (it) => { const o = { ...it }; delete o._p; return o; };
const examList = (kind = 'exam') => Object.entries(V.exams).filter(([, e]) => (e.meta.kind || 'exam') === kind).map(([id, e]) => ({ id, ...e }));
const allItems = (kind = 'exam') => examList(kind).flatMap((e) => e.items.map((it) => Object.assign(it, { _exam: e })));
const infoFor = (meta) => V.infos[fbKey(groupKey(meta))];
function infoItem(meta, it) {
  const inf = meta._tempInfo ? { items: meta._tempInfo } : infoFor(meta);
  return inf ? inf.items.find((x) => x.sec === it.sec && x.no === it.no) : null;
}

/* ---------- 성취기준 ---------- */
function stdListFor(subject) {
  const k = subjKey(subject);
  if (V.stds[k]) return V.stds[k].map((s) => ({ ...s, subject }));
  const name = Object.keys(STD).find((n) => subjKey(n) === k);
  if (!name) return [];
  return STD[name].std.map(([code, text, unit]) => ({ code, text, unit: STD[name].units[unit] || '', subject: name }));
}
const allStd = () => Object.entries(STD).flatMap(([n, d]) => d.std.map(([code, text, unit]) => ({ code, text, unit: d.units[unit], subject: n })));
const findStd = (code) => allStd().find((s) => s.code === code) || Object.values(V.stds).flat().find((s) => s.code === code);
function stdOfItem(meta, it) {
  const inf = infoItem(meta, it);
  if (inf && inf.stdCode) return { code: inf.stdCode, from: '문항정보표', text: inf.stdText };
  const pick = (V.picks[fbKey(groupKey(meta))] || {})[`${it.sec}_${it.no}`];
  if (pick) return { code: pick, from: '선생님 선택' };
  return null;
}

/* ---------- 화면 틀 ---------- */
const MENUS = [
  ['upload', '시험지 올리기'], ['vault', '보관함'], ['dup', '중복 검토'],
  ['ahead', '선행출제 점검'], ['check', '시험지 점검'], ['stats', '통계와 문항 분석'],
];
let current = 'upload';
function shell() {
  const count = allItems().length;
  const app = $('#app');
  app.replaceChildren(h('div', { class: 'layout' },
    h('nav', { class: 'side noprint' },
      h('div', { class: 'brand' }, h('div', { class: 'lock', text: '◆' }), '출제 금고'),
      h('div', { class: 'sub', text: '내 출제 문항 보관 · 중복 검토' }),
      MENUS.map(([k, n]) => h('button', { class: 'nav' + (k === current ? ' on' : ''), onclick: () => go(k) }, n, k === 'vault' ? h('small', { text: count.toLocaleString() }) : null)),
      h('div', { class: 'me' }, `로그인: ${auth.currentUser?.email || ''}`, h('br'), '본인 계정만 열람 가능', h('br'), 'HWP 원본은 내 컴퓨터에만 남음', h('br'),
        h('button', { onclick: () => signOut(auth), text: '로그아웃' })),
    ),
    h('main', { class: 'main', id: 'main' }),
  ));
  PAGES[current]($('#main'));
}
function go(k) { current = k; shell(); window.scrollTo(0, 0); }

/* ============ ① 시험지 올리기 ============ */
let queue = []; // {id, file, kind:'exam'|'info'|'ref', meta, items, info, status, msg}
let selQ = null;
function pageUpload(main) {
  const input = h('input', { type: 'file', multiple: true, accept: '.hwp,.hwpx,.hml,.xml,.txt', style: 'display:none', onchange: (e) => addFiles([...e.target.files]) });
  const asRef = h('input', { type: 'checkbox', id: 'asref' });
  const drop = h('div', { class: 'drop' },
    h('div', { class: 'ic', text: 'HWP' }),
    h('div', {}, h('b', { text: '시험지·문항정보표 파일이나 폴더를 여기에 끌어다 놓으세요' }), h('br'),
      h('small', { text: '.hwp · .hwpx · 나이스에서 내려받은 .hwp(HWPML) · .txt. 여러 과목·여러 학년도를 한 번에 올려도 됩니다. 원본 파일은 어디에도 올라가지 않습니다.' }),
      h('div', { class: 'row', style: 'margin-top:6px' }, asRef, h('label', { for: 'asref', class: 'muted', text: '외부 자료(참고한 문제집·교재)로 올리기 — 보관함과 따로 두고 중복 검토 때만 비교' }))),
    h('div', { style: 'margin-left:auto' }, h('button', { class: 'btn', onclick: () => input.click(), text: '파일 고르기' })), input);
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', async (e) => {
    e.preventDefault(); drop.classList.remove('over');
    const files = [];
    const walk = async (entry) => {
      if (entry.isFile) files.push(await new Promise((res) => entry.file(res)));
      else if (entry.isDirectory) { const rd = entry.createReader(); let ents; do { ents = await new Promise((res) => rd.readEntries(res)); for (const x of ents) await walk(x); } while (ents.length); }
    };
    const its = [...e.dataTransfer.items].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
    if (its.length) for (const en of its) await walk(en); else files.push(...e.dataTransfer.files);
    addFiles(files.filter((f) => /\.(hwp|hwpx|hml|xml|txt)$/i.test(f.name)));
  });
  main._asRef = asRef;

  const paste = h('textarea', { placeholder: '파일이 없으면 시험지 글을 복사해 여기에 붙여넣으세요.', style: 'min-height:80px' });
  const ready = queue.filter((q) => q.status === '완료' || q.status === '확인 필요');
  fill(main, 
    h('h1', { text: '시험지 올리기' }),
    h('p', { class: 'lead', text: '한글 파일을 여러 개 한꺼번에 올리면 문항별로 나눠 보관함에 넣습니다. 문항정보표를 같이 올리면 정답·성취기준·난이도·통과율이 문항에 붙습니다.' }),
    drop,
    h('details', { class: 'card noprint' }, h('summary', { text: '글로 붙여넣기' }), h('div', { style: 'margin-top:8px' }, paste,
      h('button', { class: 'btn', style: 'margin-top:6px', text: '붙여넣은 글 읽기', onclick: () => { if (paste.value.trim()) addFiles([new File([paste.value], `붙여넣기-${new Date().toLocaleDateString('ko')}.txt`, { type: 'text/plain' })]); } }))),
    h('div', { class: 'stats' },
      stat(queue.length, '올린 파일'), stat(queue.filter((q) => q.items).length, '읽기 완료'),
      stat(queue.filter((q) => q.status === '확인 필요').length, '확인 필요'), stat(queue.filter((q) => q.kind !== 'info').reduce((a, q) => a + (q.items?.length || 0), 0), '새로 나눈 문항')),
    h('div', { class: 'grid2', style: 'grid-template-columns:minmax(0,1fr) 380px' },
      h('div', { class: 'card' }, h('div', { style: 'overflow-x:auto' }, queueTable()),
        h('div', { class: 'row', style: 'margin-top:12px;justify-content:space-between' },
          h('span', { class: 'muted', text: '학년도·학기·시험·과목은 파일 이름과 시험지 머리에서 채웠어요. 틀린 칸은 고치세요.' }),
          h('div', { class: 'row' },
            queue.length ? h('button', { class: 'btn', text: '목록 비우기', onclick: () => { queue = []; selQ = null; go('upload'); } }) : null,
            h('button', { class: 'btn p', disabled: !ready.length, text: `${ready.length}개 보관함에 넣기`, onclick: saveQueue })))),
      h('div', {}, previewQ())),
  );
}
const stat = (n, l) => h('div', { class: 'stat' }, l, h('b', { text: String(n) }));

async function addFiles(files) {
  const asRef = $('#asref')?.checked;
  for (const f of files) {
    const q = { id: newId(), file: f, kind: asRef ? 'ref' : 'exam', meta: {}, status: '읽는 중' };
    queue.push(q);
  }
  go('upload');
  for (const q of queue.filter((x) => x.status === '읽는 중')) {
    try {
      const r = await readFile(q.file);
      q.meta = guessMeta(q.file.name, r.text);
      if (isInfoTable(r)) {
        q.kind = 'info';
        q.info = parseInfo(r);
        q.items = q.info.items;
      } else {
        const sp = splitExam(r.text);
        q.items = sp.items; q.notice = sp.notice;
        if (q.kind === 'ref') q.meta.title = q.file.name.replace(/\.[^.]+$/, '');
      }
      q.meta.curr = curriculumOf(q.meta.year, q.meta.grade);
      validateQ(q);
    } catch (e) {
      console.error(e); q.status = '읽기 실패'; q.msg = '이 파일은 읽지 못했어요. 한글에서 다른 이름으로 저장(.hwpx)하거나 글을 붙여넣어 주세요.';
    }
    if (!selQ) selQ = q.id;
    if (current === 'upload') go('upload');
  }
}
function validateQ(q) {
  const msgs = [];
  const total = r1(q.items.reduce((a, i) => a + (+i.pts || 0), 0));
  q.total = total;
  if (!q.items.length) msgs.push('문항을 찾지 못했어요');
  if (q.kind !== 'ref' && q.items.length && total !== 100) msgs.push(`배점 합 ${total}점`);
  if (q.notice && q.notice.total && q.notice.total !== q.items.length) msgs.push(`안내문은 ${q.notice.total}문항, 찾은 문항은 ${q.items.length}개`);
  if (q.kind !== 'ref' && (!q.meta.year || !q.meta.sem || !q.meta.subject || (q.kind === 'exam' && !q.meta.exam))) msgs.push('학년도·학기·시험·과목을 채워 주세요');
  const sameExam = q.kind === 'exam' && Object.values(V.exams).find((e) => groupKey(e.meta) === groupKey(q.meta) && (e.meta.kind || 'exam') === 'exam');
  if (sameExam) {
    const a = norm(sameExam.items.map(itemText).join('')), b = norm(q.items.map(itemText).join(''));
    if (a === b) { q.status = '이미 있음'; q.msg = '보관함에 똑같은 시험지가 있어 건너뜁니다.'; return; }
    msgs.push('같은 시험이 보관함에 있어요(넣으면 바꿔 씀)');
  }
  q.status = msgs.length ? '확인 필요' : '완료';
  q.msg = msgs.join(' · ');
}
function queueTable() {
  if (!queue.length) return h('p', { class: 'muted', text: '아직 올린 파일이 없어요.' });
  const inp = (q, k, w, ph) => h('input', { type: 'text', value: q.meta[k] || '', placeholder: ph, style: `width:${w}px`, onchange: (e) => { q.meta[k] = e.target.value.trim(); if (k === 'year' || k === 'grade') q.meta.curr = curriculumOf(q.meta.year, q.meta.grade); validateQ(q); go('upload'); } });
  return h('table', {},
    h('tr', {}, ['파일', '종류', '학년도', '학기', '시험', '과목', '학년', '교육과정', '문항', '배점', '상태'].map((t) => h('th', { text: t }))),
    queue.map((q) => h('tr', { class: 'click' + (q.id === selQ ? ' sel' : ''), onclick: (e) => { if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT') { selQ = q.id; go('upload'); } } },
      h('td', { style: 'max-width:220px;font-weight:700;font-size:12px', text: q.file.name }),
      h('td', {}, badge(q.kind === 'info' ? 'blue' : q.kind === 'ref' ? 'gray' : 'navy', q.kind === 'info' ? '문항정보표' : q.kind === 'ref' ? '외부 자료' : '시험지')),
      h('td', {}, inp(q, 'year', 52, '2025')), h('td', {}, inp(q, 'sem', 30, '1')), h('td', {}, inp(q, 'exam', 76, '1차(중간)')),
      h('td', {}, inp(q, 'subject', 110, '과목')), h('td', {}, inp(q, 'grade', 30, '1')),
      h('td', {}, h('select', { onchange: (e) => { q.meta.curr = e.target.value; } }, ['', '2022 개정', '2015 개정'].map((v) => h('option', { value: v, text: v || '모름', selected: q.meta.curr === v ? true : null })))),
      h('td', { text: q.items ? String(q.items.length) : '–' }), h('td', { text: q.items ? String(q.total) : '–' }),
      h('td', {}, badge(q.status === '완료' ? 'green' : q.status === '읽는 중' ? 'blue' : q.status === '이미 있음' ? 'gray' : 'yellow', q.status), q.msg ? h('div', { class: 'muted', text: q.msg }) : null),
    )));
}
function previewQ() {
  const q = queue.find((x) => x.id === selQ);
  if (!q || !q.items) return h('div', { class: 'card' }, h('p', { class: 'muted', text: '파일을 누르면 나눈 문항을 미리 볼 수 있어요.' }));
  const sel = q.items.filter((i) => i.sec === '선택형').length;
  const head = h('div', { class: 'row', style: 'margin-bottom:8px' }, badge('blue', `선택형 ${sel}`), badge('blue', `서답형 ${q.items.length - sel}`), badge(q.total === 100 ? 'green' : 'yellow', `배점 합 ${q.total}점`));
  let extra = null;
  if (q.kind === 'info') {
    const gk = groupKey(q.meta);
    const ex = Object.values(V.exams).find((e) => groupKey(e.meta) === gk) || queue.find((x) => x.kind === 'exam' && groupKey(x.meta) === gk);
    extra = h('div', { class: ex ? 'info' : 'warn', text: ex ? `연결될 시험지: ${label(q.meta)}` : '같은 시험의 시험지가 아직 없어요. 표는 먼저 보관해 두고, 시험지를 올리면 자동으로 이어 붙여요.' });
    const bad = q.items.filter((i) => { const s = findStd(i.stdCode); return i.stdCode && s && norm(s.text) !== norm(i.stdText); });
    if (bad.length) extra = [extra, h('div', { class: 'warn', text: `성취기준 문장이 고시문과 달라요: ${bad.map((b) => `${b.sec === '서답형' ? '서' : ''}${b.no}번 [${b.stdCode}]`).join(', ')}` })];
  }
  return h('div', { class: 'card' },
    h('div', { class: 'muted', style: 'font-weight:700;margin-bottom:6px', text: `미리보기 · ${q.kind === 'ref' ? q.meta.title : label(q.meta)}` }),
    head, extra,
    h('ul', { class: 'pv' }, q.items.map((i) => h('li', {}, h('b', { text: (i.sec === '서답형' ? '서' : '') + i.no }),
      h('span', { text: q.kind === 'info' ? `${i.area} · [${i.stdCode}] · ${i.lv} · 정답 ${i.ans || '-'}${i.rate != null ? ' · 통과율 ' + i.rate + '%' : ''}` : (i.stem || '').replace(/\s+/g, ' ').slice(0, 46) }),
      h('span', { text: `${i.pts}점` })))),
  );
}
async function saveQueue() {
  const todo = queue.filter((q) => q.status === '완료' || q.status === '확인 필요');
  const upd = {};
  for (const q of todo) {
    const meta = { ...q.meta, exam: q.kind === 'ref' ? '' : examKey(q.meta.exam), kind: q.kind === 'info' ? undefined : q.kind, fileName: q.file.name, createdAt: Date.now(), notice: q.notice || null };
    if (q.kind === 'info') {
      delete meta.kind;
      upd[`infos/${fbKey(groupKey(meta))}`] = { meta, items: q.items.map(strip) };
    } else {
      const old = q.kind === 'exam' && Object.entries(V.exams).find(([, e]) => groupKey(e.meta) === groupKey(meta) && (e.meta.kind || 'exam') === 'exam');
      const id = old ? old[0] : newId();
      upd[`exams/${id}`] = { meta, items: q.items.map((i) => strip({ sec: i.sec, no: i.no, pts: i.pts, stem: i.stem, opts: i.opts || [], rubric: i.rubric || '' })) };
    }
    q.status = '보관함에 넣음'; q.msg = '';
  }
  for (const k of Object.keys(upd)) for (const kk of Object.keys(upd[k].meta)) if (upd[k].meta[kk] === undefined) delete upd[k].meta[kk];
  try {
    await update(P(), upd);
    await loadVault();
    toast(`${todo.length}개를 보관함에 넣었어요`);
  } catch (e) { console.error(e); toast('저장하지 못했어요. 로그인과 인터넷을 확인해 주세요.'); }
  go('upload');
}

/* ============ ② 보관함 ============ */
const F = { subject: '', year: '', q: '', kind: 'exam' };
let openExam = null;
function pageVault(main) {
  const exams = examList(F.kind);
  const subjects = [...new Set(exams.map((e) => e.meta.subject).filter(Boolean))].sort();
  const years = [...new Set(exams.map((e) => e.meta.year).filter(Boolean))].sort().reverse();
  const q = F.q.trim();
  const list = exams.filter((e) => (!F.subject || e.meta.subject === F.subject) && (!F.year || e.meta.year === F.year)
    && (!q || e.items.some((i) => itemText(i).includes(q) || (infoItem(e.meta, i)?.area || '').includes(q) || (stdOfItem(e.meta, i)?.code || '').includes(q))))
    .sort((a, b) => (b.meta.year + b.meta.sem + b.meta.exam).localeCompare(a.meta.year + a.meta.sem + a.meta.exam));
  const sel = (k, opts, ph) => h('select', { onchange: (e) => { F[k] = e.target.value; go('vault'); } }, h('option', { value: '', text: ph }), opts.map((o) => h('option', { value: o, text: o, selected: F[k] === o ? true : null })));
  const search = h('input', { type: 'text', placeholder: '낱말·내용영역·성취기준 코드로 찾기', value: F.q, style: 'width:260px', onkeydown: (e) => { if (e.key === 'Enter') { F.q = e.target.value; go('vault'); } } });
  fill(main, 
    h('h1', { text: '보관함' }),
    h('p', { class: 'lead', text: '올린 시험지를 과목·연도별로 모아 봅니다. 시험지를 누르면 문항 카드가 펼쳐집니다.' }),
    h('div', { class: 'tabs' }, [['exam', '내 시험지'], ['ref', '외부 자료']].map(([k, n]) => h('button', { class: F.kind === k ? 'on' : '', text: n, onclick: () => { F.kind = k; openExam = null; go('vault'); } }))),
    h('div', { class: 'card row' }, sel('subject', subjects, '모든 과목'), sel('year', years, '모든 학년도'), search,
      h('button', { class: 'btn', text: '찾기', onclick: () => { F.q = search.value; go('vault'); } }),
      h('span', { style: 'margin-left:auto' }),
      h('button', { class: 'btn', text: '백업 내려받기', onclick: backup }),
      h('label', { class: 'btn' }, '백업 불러오기', h('input', { type: 'file', accept: '.json', style: 'display:none', onchange: restore }))),
    list.length ? h('div', { class: 'card' }, h('table', {},
      h('tr', {}, ['학년도', '학기', '시험', '과목', '학년', '교육과정', '문항', '문항정보표', ''].map((t) => h('th', { text: t }))),
      list.map((e) => [
        h('tr', { class: 'click' + (openExam === e.id ? ' sel' : ''), onclick: () => { openExam = openExam === e.id ? null : e.id; go('vault'); } },
          h('td', { text: e.meta.year || '' }), h('td', { text: e.meta.sem || '' }), h('td', { text: F.kind === 'ref' ? e.meta.title : examKey(e.meta.exam) }),
          h('td', { text: e.meta.subject || '' }), h('td', { text: e.meta.grade || '' }), h('td', { text: e.meta.curr || '' }), h('td', { text: String(e.items.length) }),
          h('td', {}, infoFor(e.meta) ? badge('green', '있음') : badge('gray', '없음')),
          h('td', {}, h('button', { class: 'btn s', text: '삭제', onclick: async (ev) => { ev.stopPropagation(); if (!confirmDel(e)) return; await remove(P(`exams/${e.id}`)); await loadVault(); go('vault'); } }))),
        openExam === e.id ? h('tr', {}, h('td', { colspan: 9 }, examCards(e))) : null,
      ]))) : h('div', { class: 'card muted', text: '조건에 맞는 시험지가 없어요. ① 시험지 올리기에서 올려 주세요.' }),
  );
}
function confirmDel(e) { return window.confirm(`${label(e.meta)} 시험지를 보관함에서 지울까요? 되돌릴 수 없어요.`); }
function examCards(e) {
  return h('div', {}, e.items.map((it, idx) => {
    const inf = infoItem(e.meta, it);
    const std = stdOfItem(e.meta, it);
    const body = h('div', { class: 'paper', text: it.stem });
    const card = h('div', { class: 'itemcard' },
      h('div', { class: 'hd' }, h('b', { text: `${it.sec === '서답형' ? '서·논술형 ' : ''}${it.no}번` }), badge('gray', `${it.pts}점`),
        inf?.area ? badge('blue', inf.area) : null, std ? badge('blue', `[${std.code}]`) : null,
        inf?.lv ? badge('gray', inf.lv) : null, inf?.ans ? badge('navy', `정답 ${inf.ans.length > 20 ? inf.ans.slice(0, 20) + '…' : inf.ans}`) : null,
        inf?.rate != null ? badge(inf.rate < 30 ? 'red' : inf.rate >= 80 ? 'green' : 'gray', `통과율 ${inf.rate}%`) : null,
        h('span', { style: 'margin-left:auto' }), h('button', { class: 'btn s', text: '고치기', onclick: () => editItem(card, e, idx) })),
      body, it.opts?.length ? h('div', { class: 'opts' }, it.opts.map((o, i) => h('div', { text: `${'①②③④⑤'[i]} ${o}` }))) : null,
      it.img ? h('div', { class: 'muted', text: `그림 메모: ${it.img}` }) : null);
    return card;
  }));
}
function editItem(card, e, idx) {
  const it = e.items[idx];
  const stem = h('textarea', { value: it.stem });
  const opts = h('textarea', { value: (it.opts || []).join('\n'), style: 'min-height:90px', placeholder: '선지 한 줄에 하나씩' });
  const img = h('input', { type: 'text', value: it.img || '', placeholder: '그림·표가 있으면 내용을 한 줄로', style: 'width:100%' });
  fill(card, h('b', { text: `${it.no}번 고치기` }), h('h3', { text: '발문·제시문' }), stem, h('h3', { text: '선지' }), opts, h('h3', { text: '그림 메모' }), img,
    h('div', { class: 'row', style: 'margin-top:8px' },
      h('button', { class: 'btn p', text: '저장', onclick: async () => {
        const ni = { ...strip(it), stem: stem.value.trim(), opts: opts.value.split('\n').map((s) => s.trim()).filter(Boolean), img: img.value.trim() };
        delete ni._exam;
        await set(P(`exams/${e.id}/items/${idx}`), ni); await loadVault(); toast('저장했어요'); go('vault');
      } }),
      h('button', { class: 'btn', text: '취소', onclick: () => go('vault') })));
}
async function backup() {
  const snap = await get(P());
  download(`출제금고-백업-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(snap.val() || {}, null, 1));
}
async function restore(e) {
  const f = e.target.files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!window.confirm('백업 파일의 내용을 지금 보관함에 합칠까요? 같은 시험은 백업 내용으로 바뀝니다.')) return;
    const upd = {};
    for (const k of ['exams', 'infos', 'scopes', 'picks', 'stds']) for (const [id, v] of Object.entries(data[k] || {})) upd[`${k}/${id}`] = v;
    await update(P(), upd); await loadVault(); toast('백업을 불러왔어요'); go('vault');
  } catch { toast('백업 파일을 읽지 못했어요'); }
}

/* ============ ③ 중복 검토 ============ */
const D = { text: '', subjectOnly: true, subject: '', withRef: true, items: null, pick: 0, editing: null };
function pageDup(main) {
  const ta = h('textarea', { value: D.text, placeholder: '새 문항을 붙여넣으세요. 발문, 제시문, 선지 ①~⑤를 그대로 붙여넣으면 됩니다.', style: 'min-height:220px' });
  const fileIn = h('input', { type: 'file', accept: '.hwp,.hwpx,.hml,.xml,.txt', style: 'display:none', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { const r = await readFile(f); const sp = splitExam(r.text); D.items = sp.items; D.pick = 0; D.subject ||= guessMeta(f.name, r.text).subject; go('dup'); } catch { toast('파일을 읽지 못했어요'); }
  } });
  const subjects = [...new Set(examList().map((e) => e.meta.subject).filter(Boolean))].sort();
  const run = () => { D.text = ta.value; D.items = null; go('dup'); };
  let target = null;
  if (D.items?.length) target = D.items[D.pick];
  else if (D.text.trim()) target = textToItem(D.text);
  fill(main, 
    h('h1', { text: '중복 검토' }),
    h('p', { class: 'lead', text: '새 문항을 이전 학년도 문항과 비교합니다. 학교 규정 기준인 100% 일치를 가장 먼저 알려 주고, 최종 판단은 선생님이 합니다.' }),
    h('div', { class: 'grid2' },
      h('div', {},
        h('div', { class: 'card' },
          h('div', { class: 'muted', style: 'font-weight:700;margin-bottom:6px', text: '검토할 새 문항 (저장하지 않음)' }),
          D.items ? h('div', {}, h('div', { class: 'row', style: 'margin-bottom:8px' }, h('span', { text: `시험지에서 ${D.items.length}문항을 읽었어요` }),
            h('select', { onchange: (e) => { D.pick = +e.target.value; go('dup'); } }, D.items.map((it, i) => h('option', { value: i, text: `${it.sec === '서답형' ? '서' : ''}${it.no}번`, selected: i === D.pick ? true : null }))),
            h('button', { class: 'btn s', text: '시험지 닫기', onclick: () => { D.items = null; go('dup'); } })),
          h('div', { class: 'paper', text: itemText(target) })) : ta,
          h('div', { class: 'row', style: 'margin-top:10px' },
            h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: D.subjectOnly, onchange: (e) => { D.subjectOnly = e.target.checked; D.text = ta.value; go('dup'); } }), '같은 과목만'),
            h('select', { onchange: (e) => { D.subject = e.target.value; D.text = ta.value; go('dup'); } }, h('option', { value: '', text: '과목 고르기' }), subjects.map((s) => h('option', { value: s, text: s, selected: D.subject === s ? true : null }))),
            h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: D.withRef, onchange: (e) => { D.withRef = e.target.checked; D.text = ta.value; go('dup'); } }), '외부 자료도')),
          h('div', { class: 'row', style: 'margin-top:10px' },
            D.items ? null : h('button', { class: 'btn p', text: '이전 문항과 비교하기', onclick: run }),
            h('button', { class: 'btn', text: '시험지 파일로 검토', onclick: () => fileIn.click() }), fileIn)),
        D.editing ? variantHelper() : null),
      h('div', {}, target ? dupResults(target) : h('div', { class: 'card muted', text: '왼쪽에 새 문항을 넣고 비교하기를 누르세요.' }))),
  );
}
function textToItem(t) {
  t = t.replace(/^\s*(?:서답형\s*)?\d{1,2}\s*[.)]\s*/, '');
  const i = t.search(/[①②③④⑤]/);
  return i < 0 ? { sec: '선택형', no: 0, stem: t.trim(), opts: [] } : { sec: '선택형', no: 0, stem: t.slice(0, i).trim(), opts: t.slice(i).split(/[①②③④⑤]/).slice(1).map((s) => s.replace(/\s+/g, ' ').trim()) };
}
function dupPool() {
  let pool = allItems();
  if (D.subjectOnly && D.subject) pool = pool.filter((it) => subjKey(it._exam.meta.subject) === subjKey(D.subject));
  if (D.withRef) pool = pool.concat(allItems('ref'));
  return pool;
}
function dupResults(target) {
  const pool = dupPool();
  if (!pool.length) return h('div', { class: 'card muted', text: '비교할 이전 문항이 없어요. 보관함에 시험지를 먼저 올려 주세요.' });
  const res = topMatches(target, pool, 6);
  const cnt = { red: 0, yellow: 0, green: 0 };
  res.forEach((r) => cnt[level(r.score)]++);
  const best = res[0];
  return h('div', {},
    h('div', { class: 'stats' }, stat(cnt.red, '100% 일치 · 재시험 위험'), stat(cnt.yellow, '거의 같음 (90~99%)'), stat(pool.length.toLocaleString(), '비교한 이전 문항')),
    best ? matchCard(target, best, true) : null,
    res.slice(1).map((r) => matchCard(target, r, false)),
  );
}
function srcLabel(p) { const m = p._exam.meta; return (m.kind === 'ref' ? `외부 자료 · ${m.title}` : label(m)) + ` · ${p.sec === '서답형' ? '서·논술형 ' : ''}${p.no}번`; }
function matchCard(target, r, open) {
  const lv = level(r.score);
  const inf = r.p._exam.meta.kind === 'ref' ? null : infoItem(r.p._exam.meta, r.p);
  const head = h('div', { class: 'row', style: 'justify-content:space-between' },
    h('div', { class: 'row' }, badge(lv, levelName[lv]), h('b', { text: srcLabel(r.p) }), inf?.rate != null ? badge('gray', `통과율 ${inf.rate}%`) : null),
    h('div', { class: 'big', style: `color:var(--${lv === 'red' ? 'red' : lv === 'yellow' ? 'yel' : 'grn'})`, text: r.score >= 100 ? '100%' : `${r1(r.score)}%` }));
  if (!open) return h('details', { class: 'card hit ' + lv }, h('summary', {}, head), cmpView(target, r));
  return h('div', { class: 'card hit ' + lv }, head, cmpView(target, r));
}
function cmpView(target, r) {
  const ta = itemText(target), tb = itemText(r.p);
  return h('div', {},
    h('div', { class: 'bars' },
      h('div', {}, `발문·제시문 ${pct(r.stem)}`, h('div', { class: 'track' }, h('div', { class: 'fill', style: `width:${r.stem}%` }))),
      r.opts != null ? h('div', {}, `선지 ${pct(r.opts)}`, h('div', { class: 'track' }, h('div', { class: 'fill', style: `width:${r.opts}%` }))) : null),
    r.exact ? h('div', { class: 'warn', text: '띄어쓰기·문장부호·번호만 다르고 내용은 완전히 같습니다. 학교 규정상 \'그대로 출제\'(유사도 100%)에 해당합니다.' }) : null,
    r.orderOnly ? h('div', { class: 'warn', text: '선지가 모두 같고 순서만 바뀌었습니다. 100%로 볼지는 학교 성적관리위원회 기준으로 확인하세요.' }) : null,
    r.digitsOnly ? h('div', { class: 'warn', text: '숫자·연도만 바뀌고 나머지는 같습니다.' }) : null,
    h('div', { class: 'cmp' },
      h('div', {}, h('div', { class: 'muted', text: '새 문항' }), h('div', { class: 'paper' }, marked(highlight(ta, tb)))),
      h('div', {}, h('div', { class: 'muted', text: '이전 문항' }), h('div', { class: 'paper' }, marked(highlight(tb, ta))))),
    h('div', { class: 'row', style: 'justify-content:space-between;margin-top:8px' },
      h('span', { class: 'muted' }, h('mark', { text: '노란색' }), ' 이전 문항과 같은 부분'),
      h('button', { class: 'btn', text: '변형 도우미로 고쳐 쓰기', onclick: () => { D.editing = { text: ta, base: r.p }; go('dup'); } })));
}
function variantHelper() {
  const ta = h('textarea', { value: D.editing.text, style: 'min-height:200px' });
  const out = h('div', {});
  const calc = () => {
    const it = textToItem(ta.value);
    const res = topMatches(it, dupPool(), 1)[0];
    const base = compare(it, D.editing.base);
    fill(out, 
      h('div', { class: 'row' }, '고치는 원래 문항과', badge(level(base.score), base.score >= 100 ? '100%' : `${r1(base.score)}%`)),
      res ? h('div', { class: 'row', style: 'margin-top:4px' }, '보관함 전체에서 가장 비슷한 문항과', badge(level(res.score), res.score >= 100 ? '100%' : `${r1(res.score)}%`), h('span', { class: 'muted', text: srcLabel(res.p) })) : null);
  };
  let t = null;
  ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(calc, 250); });
  setTimeout(calc);
  return h('div', { class: 'card' }, h('h2', { text: '변형 도우미' }), h('p', { class: 'muted', text: '고칠 때마다 일치율이 바로 바뀝니다. 고친 글은 저장하지 않으니 다 고친 뒤 복사해 한글 시험지에 붙여넣으세요.' }),
    ta, out, h('div', { class: 'row', style: 'margin-top:8px' },
      h('button', { class: 'btn', text: '복사', onclick: async () => { await navigator.clipboard.writeText(ta.value); toast('복사했어요'); } }),
      h('button', { class: 'btn', text: '닫기', onclick: () => { D.editing = null; go('dup'); } })));
}

/* ============ ④ 선행출제 점검 ============ */
let aheadExam = null;
function pageAhead(main) {
  const exams = examList().filter((e) => e.meta.curr === '2022 개정' && +e.meta.year >= 2025)
    .sort((a, b) => (b.meta.year + b.meta.sem + b.meta.exam).localeCompare(a.meta.year + a.meta.sem + a.meta.exam));
  const e = exams.find((x) => x.id === aheadExam) || exams[0];
  fill(main, 
    h('h1', { text: '선행출제 점검' }),
    h('p', { class: 'lead', text: '공교육 정상화법 제8조 제3항: 학교 시험에서 배운 범위와 수준을 벗어난 내용을 출제할 수 없습니다. 2022 개정 교육과정이 적용되는 2025학년도 이후 문항만 점검합니다.' }),
    exams.length ? h('div', { class: 'card row' }, '시험지',
      h('select', { onchange: (ev) => { aheadExam = ev.target.value; go('ahead'); } }, exams.map((x) => h('option', { value: x.id, text: label(x.meta), selected: x === e ? true : null })))) : null,
    e ? aheadBody(e, e.items, e.meta, () => go('ahead')) : h('div', { class: 'card muted', text: '점검할 시험지가 없어요. 2025학년도 이후 2022 개정 과목 시험지를 올려 주세요(보관함의 교육과정 칸이 \'2022 개정\'이어야 해요).' }),
  );
}
// 시험 범위 + 문항별 성취기준 + 판정 (보관함 시험지, 새 시험지 모두 사용)
function aheadBody(e, items, meta, rerender) {
  const gk = fbKey(groupKey(meta));
  const stds = stdListFor(meta.subject);
  const scope = new Set(V.scopes[gk] || []);
  const results = aheadJudge(items, meta);
  const scopeBox = stds.length ? scopeEditor(stds, scope, async (codes) => { V.scopes[gk] = codes; await set(P(`scopes/${gk}`), codes); toast('시험 범위를 저장했어요'); rerender(); })
    : customStdBox(meta.subject, rerender);
  const cnt = { red: 0, yellow: 0, green: 0, gray: 0 };
  results.forEach((r) => cnt[r.sig]++);
  return h('div', {},
    h('div', { class: 'card' }, h('h2', { text: `시험 범위 · ${meta.subject}` }), scopeBox),
    h('div', { class: 'stats' }, stat(cnt.red, '범위 밖 성취기준'), stat(cnt.yellow, '다른 과목 성취기준이 더 가까움'), stat(cnt.green, '범위 안'), stat(cnt.gray, '성취기준 고르기 필요')),
    h('div', { class: 'card' }, h('table', {},
      h('tr', {}, ['', '문항', '성취기준', '근거', '판정'].map((t) => h('th', { text: t }))),
      results.map((r) => h('tr', {},
        h('td', {}, h('span', { class: 'sig ' + r.sig })),
        h('td', { style: 'width:34%' }, h('b', { text: `${r.it.sec === '서답형' ? '서' : ''}${r.it.no}번 ` }), (r.it.stem || '').replace(/\s+/g, ' ').slice(0, 90)),
        h('td', { style: 'width:34%' }, r.std ? h('div', {}, h('b', { text: `[${r.std.code}] ` }), (findStd(r.std.code)?.text || r.std.text || '')) : null,
          r.std?.from === '문항정보표' ? null : stdPicker(r.it, meta, stds, rerender)),
        h('td', { class: 'muted', text: r.std ? r.std.from : '' }),
        h('td', { text: r.msg }))))),
    h('p', { class: 'muted', text: '\'수준\'(문항이 성취기준보다 어려운지)은 도구가 판단하지 않습니다. 성취기준 문장을 보고 선생님이 판단하세요.' }),
  );
}
function aheadJudge(items, meta) {
  const gk = fbKey(groupKey(meta));
  const scope = new Set(V.scopes[gk] || []);
  const own = new Set(stdListFor(meta.subject).map((s) => s.code));
  return items.map((it) => {
    const std = stdOfItem(meta, it);
    if (!std) return { it, std, sig: 'gray', msg: '성취기준을 골라 주세요' };
    if (own.size && !own.has(std.code)) return { it, std, sig: 'yellow', msg: '이 과목의 성취기준이 아니에요' };
    if (!scope.size) return { it, std, sig: 'gray', msg: '시험 범위를 먼저 정해 주세요' };
    if (!scope.has(std.code)) return { it, std, sig: 'red', msg: '시험 범위 밖 성취기준' };
    return { it, std, sig: 'green', msg: '범위 안' };
  });
}
function scopeEditor(stds, scope, onSave) {
  const boxes = [];
  const units = [...new Set(stds.map((s) => s.unit))];
  const wrap = h('div', { class: 'chk' }, units.map((u) => {
    const mine = stds.filter((s) => s.unit === u);
    const all = h('input', { type: 'checkbox', checked: mine.every((s) => scope.has(s.code)), onchange: (e) => mine.forEach((s) => { const b = boxes.find((x) => x.dataset.code === s.code); b.checked = e.target.checked; }) });
    return [h('label', { class: 'unit' }, all, u || '단원'), mine.map((s) => { const b = h('input', { type: 'checkbox', 'data-code': s.code, checked: scope.has(s.code) }); boxes.push(b); return h('label', {}, b, h('span', {}, h('b', { text: `[${s.code}] ` }), s.text.slice(0, 60) + (s.text.length > 60 ? '…' : ''))); })];
  }));
  return h('div', {}, h('p', { class: 'muted', text: '이번 시험에서 다룬 성취기준을 체크하세요. 단원 이름을 누르면 한꺼번에 체크됩니다.' }), wrap,
    h('button', { class: 'btn p', style: 'margin-top:10px', text: '시험 범위 저장', onclick: () => onSave(boxes.filter((b) => b.checked).map((b) => b.dataset.code)) }));
}
function customStdBox(subject, rerender) {
  const ta = h('textarea', { placeholder: '[10통사1-01-01] 성취기준 문장\n[10통사1-01-02] 성취기준 문장\n… 학교 교육과정의 성취기준을 한 줄에 하나씩 붙여넣으세요.' });
  return h('div', {}, h('div', { class: 'warn', text: `'${subject}' 과목의 성취기준 자료가 없어요. 학교 교육과정의 성취기준을 붙여넣어 주세요.` }), ta,
    h('button', { class: 'btn p', style: 'margin-top:6px', text: '성취기준 저장', onclick: async () => {
      const list = ta.value.split('\n').map((l) => l.match(/^\s*\[([^\]]+)\]\s*(.+)$/)).filter(Boolean).map((m) => ({ code: m[1].trim(), text: m[2].trim(), unit: (m[1].match(/(\d\d)-\d\d$/) || [])[1] ? `(${+m[1].match(/(\d\d)-\d\d$/)[1]})` : '' }));
      if (!list.length) return toast('[코드] 문장 형식으로 붙여넣어 주세요');
      const k = fbKey(subjKey(subject)); V.stds[k] = list; await set(P(`stds/${k}`), list); toast(`성취기준 ${list.length}개를 저장했어요`); rerender();
    } }));
}
function stdPicker(it, meta, stds, rerender) {
  const pool = stds.length ? stds : allStd();
  const sug = suggestStd(it, pool, 3);
  const gk = fbKey(groupKey(meta));
  const cur = (V.picks[gk] || {})[`${it.sec}_${it.no}`] || '';
  return h('div', { class: 'row', style: 'margin-top:4px' },
    h('select', { onchange: async (e) => {
      const v = e.target.value; V.picks[gk] ||= {}; V.picks[gk][`${it.sec}_${it.no}`] = v || null;
      await set(P(`picks/${gk}/${it.sec}_${it.no}`), v || null); rerender();
    } }, h('option', { value: '', text: cur ? '고른 것 지우기' : '후보에서 고르기' }),
    h('optgroup', { label: '가장 비슷한 후보 3개' }, sug.map((x) => h('option', { value: x.s.code, text: `[${x.s.code}] ${x.s.text.slice(0, 40)}`, selected: x.s.code === cur ? true : null }))),
    h('optgroup', { label: '전체 목록' }, pool.map((s) => h('option', { value: s.code, text: `[${s.code}] ${s.text.slice(0, 40)}`, selected: s.code === cur && !sug.some((x) => x.s.code === cur) ? true : null })))));
}

/* ============ ⑤ 시험지 점검 ============ */
const C = { meta: null, items: null, notice: null, info: null, answers: '', marks: {}, cols: null, name: '' };
const COLS = [['no', '문항번호'], ['area', '내용영역'], ['std', '성취기준'], ['lv', '난이도'], ['pts', '배점'], ['ans', '정답'], ['type', '유형']];
function pageCheck(main) {
  const fileIn = h('input', { type: 'file', accept: '.hwp,.hwpx,.hml,.xml,.txt', multiple: true, style: 'display:none', onchange: async (e) => {
    for (const f of e.target.files) {
      try {
        const r = await readFile(f);
        if (isInfoTable(r)) { C.info = parseInfo(r); C.meta ||= { ...guessMeta(f.name, r.text) }; }
        else { const sp = splitExam(r.text); C.items = sp.items; C.notice = sp.notice; C.meta = { ...(C.meta || {}), ...Object.fromEntries(Object.entries(guessMeta(f.name, r.text)).filter(([, v]) => v)) }; C.name = f.name; C.marks = {}; }
        C.meta.curr = curriculumOf(C.meta.year, C.meta.grade);
      } catch (err) { console.error(err); toast(`${f.name}을 읽지 못했어요`); }
    }
    go('check');
  } });
  fill(main, 
    h('h1', { text: '시험지 점검' }),
    h('p', { class: 'lead', text: '새 시험지를 넣으면 형식, 이전 문항 중복, 선행출제, 시험지 안 중복, 정답 분포를 한 번에 점검합니다. 이 시험지는 저장하지 않습니다. 보관함에 이미 넣은 같은 시험(학년도·학기·시험·과목이 같은 것)은 비교에서 뺍니다.' }),
    h('div', { class: 'card row noprint' }, h('button', { class: 'btn p', text: '새 시험지 (와 문항정보표) 파일 고르기', onclick: () => fileIn.click() }), fileIn,
      C.items ? h('span', { text: `${C.name} · ${C.items.length}문항` }) : null, C.info ? badge('green', '문항정보표 있음') : null,
      C.items ? h('button', { class: 'btn', text: '닫기', onclick: () => { Object.assign(C, { meta: null, items: null, info: null, notice: null, answers: '' }); go('check'); } }) : null),
    C.items ? checkBody() : null);
}
function checkBody() {
  const m = C.meta;
  const metaIn = (k, w) => h('input', { type: 'text', value: m[k] || '', style: `width:${w}px`, onchange: (e) => { m[k] = e.target.value.trim(); m.curr = curriculumOf(m.year, m.grade); go('check'); } });
  const items = C.items;
  // 정답: 문항정보표 > 직접 입력
  const sel = items.filter((i) => i.sec === '선택형');
  const typed = C.answers.replace(/[^1-5]/g, '');
  const ansOf = (it) => { const inf = C.info?.items.find((x) => x.sec === it.sec && x.no === it.no); if (inf?.ans) return inf.ans; if (it.sec === '선택형') { const k = sel.indexOf(it); return typed[k] || ''; } return ''; };
  // 1) 형식
  const fmt = [];
  const total = r1(items.reduce((a, i) => a + (+i.pts || 0), 0));
  if (total !== 100) fmt.push(['red', `배점 합이 ${total}점이에요`]); else fmt.push(['green', '배점 합 100점']);
  const nos = sel.map((i) => i.no);
  const miss = []; for (let n = 1; n <= Math.max(0, ...nos); n++) if (!nos.includes(n)) miss.push(n);
  const dupNo = nos.filter((n, i) => nos.indexOf(n) !== i);
  if (miss.length) fmt.push(['red', `빠진 문항 번호: ${miss.join(', ')}`]);
  if (dupNo.length) fmt.push(['red', `겹친 문항 번호: ${dupNo.join(', ')}`]);
  const optBad = sel.filter((i) => i.opts.length !== 5);
  fmt.push(optBad.length ? ['yellow', `선지가 5개가 아닌 문항: ${optBad.map((i) => `${i.no}번(${i.opts.length}개)`).join(', ')}`] : ['green', '선택형 선지 모두 5개']);
  if (C.notice) {
    const ess = items.length - sel.length;
    const ok = C.notice.total === items.length && (C.notice.sel == null || C.notice.sel === sel.length) && (C.notice.ess == null || C.notice.ess === ess);
    fmt.push([ok ? 'green' : 'red', `안내문: 총 ${C.notice.total}문항${C.notice.sel != null ? `(선택형 ${C.notice.sel}·서답형 ${C.notice.ess})` : ''} / 실제: ${items.length}문항(선택형 ${sel.length}·서답형 ${ess})`]);
  }
  const noPts = items.filter((i) => !i.pts); if (noPts.length) fmt.push(['yellow', `배점 표시가 없는 문항: ${noPts.map((i) => i.no).join(', ')}`]);
  if (C.info) {
    const diff = items.filter((it) => { const inf = C.info.items.find((x) => x.sec === it.sec && x.no === it.no); return inf && Math.abs(inf.pts - it.pts) > 0.001; });
    if (diff.length) fmt.push(['red', `문항정보표와 배점이 다른 문항: ${diff.map((i) => i.no).join(', ')}`]);
    const bad = C.info.items.filter((i) => { const s = findStd(i.stdCode); return i.stdCode && s && norm(s.text) !== norm(i.stdText); });
    if (bad.length) fmt.push(['yellow', `문항정보표 성취기준 문장이 고시문과 다름: ${bad.map((b) => `${b.sec === '서답형' ? '서' : ''}${b.no}번`).join(', ')}`]);
  }
  // 2) 중복 (같은 시험 자체는 제외)
  const pool = allItems().filter((p) => groupKey(p._exam.meta) !== groupKey(m)).concat(allItems('ref'));
  const dups = items.map((it) => ({ it, best: topMatches(it, pool, 1)[0] }));
  // 3) 선행 (점검 대상일 때만)
  const aheadOn = m.curr === '2022 개정' && +m.year >= 2025;
  const tmpMeta = { ...m };
  if (C.info) Object.defineProperty(tmpMeta, '_tempInfo', { value: C.info.items, enumerable: false });
  const ahead = aheadOn ? aheadJudge(items, tmpMeta) : [];
  // 4) 시험지 안
  const inner = innerChecks(items);
  // 5) 정답 분포
  const ans = sel.map(ansOf);
  const dist = [1, 2, 3, 4, 5].map((n) => ans.filter((a) => a === String(n)).length);
  let run = 1, maxRun = ans.length ? 1 : 0, runAt = null;
  for (let i = 1; i < ans.length; i++) { run = ans[i] && ans[i] === ans[i - 1] ? run + 1 : 1; if (run > maxRun) { maxRun = run; runAt = sel[i].no; } }

  const sigOf = (it) => {
    const d = dups.find((x) => x.it === it)?.best; const a = ahead.find((x) => x.it === it);
    const s = [d ? level(d.score) : 'green', a ? a.sig : 'green', inner.some((x) => x.a === it || x.b === it) ? 'yellow' : 'green'];
    return s.includes('red') ? 'red' : s.includes('yellow') ? 'yellow' : 'green';
  };
  const cols = C.cols || ['no', 'area', 'std', 'lv', 'pts', 'ans'];
  const twoWay = () => items.map((it) => {
    const inf = C.info?.items.find((x) => x.sec === it.sec && x.no === it.no);
    const std = stdOfItem(tmpMeta, it);
    const v = { no: `${it.sec === '서답형' ? '서' : ''}${it.no}`, area: inf?.area || '', std: std ? `[${std.code}]` : '', lv: inf?.lv || '', pts: String(it.pts), ans: ansOf(it), type: it.sec };
    return cols.map((c) => v[c]);
  });
  const copyTwoWay = async () => {
    const head = cols.map((c) => COLS.find((x) => x[0] === c)[1]);
    const rows = [head, ...twoWay()];
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const html = `<table border="1">${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;
    const tsv = rows.map((r) => r.join('\t')).join('\n');
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([tsv], { type: 'text/plain' }) })]); }
    catch { await navigator.clipboard.writeText(tsv); }
    toast('복사했어요. 한글 표에 붙여넣으세요.');
  };
  return h('div', {},
    h('div', { class: 'print-only' }, h('h2', { text: `검토 확인서 · ${label(m)} · ${new Date().toLocaleDateString('ko')}` })),
    h('div', { class: 'card row noprint' }, '학년도', metaIn('year', 56), '학기', metaIn('sem', 30), '시험', metaIn('exam', 80), '과목', metaIn('subject', 130), '학년', metaIn('grade', 30),
      badge(aheadOn ? 'navy' : 'gray', m.curr || '교육과정 모름'), h('span', { style: 'margin-left:auto' }), h('button', { class: 'btn p', text: '검토 확인서 인쇄', onclick: () => window.print() })),
    h('div', { class: 'card' }, h('h2', { text: '문항별 요약' }),
      h('table', {}, h('tr', {}, ['', '문항', '배점', '이전 문항과 가장 비슷', '선행출제', '시험지 안', '확인'].map((t) => h('th', { text: t }))),
        items.map((it) => {
          const d = dups.find((x) => x.it === it)?.best; const a = ahead.find((x) => x.it === it);
          const inn = inner.filter((x) => x.a === it || x.b === it);
          const key = `${it.sec}_${it.no}`;
          return h('tr', {},
            h('td', {}, h('span', { class: 'sig ' + sigOf(it) })), h('td', { text: `${it.sec === '서답형' ? '서' : ''}${it.no}` }), h('td', { text: String(it.pts) }),
            h('td', {}, d ? [badge(level(d.score), d.score >= 100 ? '100%' : `${r1(d.score)}%`), ' ', h('span', { class: 'muted', text: srcLabel(d.p) }), d.orderOnly ? h('div', { class: 'muted', text: '선지 순서만 바뀜' }) : null] : h('span', { class: 'muted', text: '-' })),
            h('td', {}, aheadOn ? (a ? [h('span', { class: 'sig ' + a.sig }), a.msg] : '') : h('span', { class: 'muted', text: '대상 아님' })),
            h('td', { class: 'muted', text: inn.map((x) => x.kind.includes('답 힌트') ? x.kind : `${x.a === it ? x.b.no : x.a.no}번과 ${x.kind} ${pct(x.score)}`).join(' / ') }),
            h('td', {}, h('select', { value: C.marks[key] || '', onchange: (e) => { C.marks[key] = e.target.value; } }, ['', '수정함', '문제없음'].map((v) => h('option', { value: v, text: v || '-', selected: C.marks[key] === v ? true : null })))));
        }))),
    h('div', { class: 'grid2' },
      h('div', { class: 'card' }, h('h2', { text: '형식 점검' }), fmt.map(([s, t]) => h('div', { style: 'margin:4px 0' }, h('span', { class: 'sig ' + s }), t)),
        h('h2', { style: 'margin-top:16px', text: '시험지 안 중복' }),
        inner.length ? inner.map((x) => h('div', { style: 'margin:4px 0' }, h('span', { class: 'sig yellow' }), x.kind.includes('답 힌트') ? x.kind : `${x.a.no}번과 ${x.b.no}번: ${x.kind} (${pct(x.score)})`)) : h('div', {}, h('span', { class: 'sig green' }), '비슷한 문항이 없어요')),
      h('div', { class: 'card' }, h('h2', { text: '정답 분포' }),
        C.info ? h('p', { class: 'muted', text: '문항정보표의 정답을 썼어요.' }) : h('div', {}, h('p', { class: 'muted', text: '선택형 정답을 순서대로 입력하세요 (예: 41352…).' }),
          h('input', { type: 'text', value: C.answers, style: 'width:100%', onchange: (e) => { C.answers = e.target.value; go('check'); } })),
        ans.some(Boolean) ? [
          h('div', { class: 'distr' }, dist.map((n, i) => h('div', {}, h('i', { style: `height:${Math.max(4, n / Math.max(1, ...dist) * 80)}px` }), `${'①②③④⑤'[i]} ${n}개`))),
          h('div', {}, h('span', { class: 'sig ' + (maxRun >= 3 ? 'yellow' : 'green') }), `같은 번호가 가장 길게 이어진 횟수: ${maxRun}번${maxRun >= 3 ? ` (${runAt}번 문항까지)` : ''}`),
          Math.max(...dist) - Math.min(...dist) >= 3 ? h('div', {}, h('span', { class: 'sig yellow' }), '정답 번호가 한쪽으로 몰려 있어요') : null,
        ] : null)),
    aheadOn ? h('div', {}, h('h2', { style: 'margin-top:8px', text: '선행출제 점검' }), aheadBody(null, items, tmpMeta, () => go('check'))) : null,
    h('div', { class: 'card noprint' }, h('h2', { text: '이원목적분류표 초안' }),
      h('p', { class: 'muted', text: '넣을 칸을 고르고 복사하면 한글 표에 그대로 붙여넣을 수 있어요. 난이도는 문항정보표 값이며, 없으면 비워 둡니다.' }),
      h('div', { class: 'row' }, COLS.map(([k, n]) => h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: cols.includes(k), onchange: (e) => { const s = new Set(cols); e.target.checked ? s.add(k) : s.delete(k); C.cols = COLS.map((x) => x[0]).filter((x) => s.has(x)); go('check'); } }), n)),
        h('button', { class: 'btn p', text: '표 복사', onclick: copyTwoWay })),
      h('table', { style: 'margin-top:8px' }, h('tr', {}, cols.map((c) => h('th', { text: COLS.find((x) => x[0] === c)[1] }))), twoWay().map((r) => h('tr', {}, r.map((c) => h('td', { text: c })))))),
  );
}

/* ============ ⑥ 통계와 문항 분석 ============ */
const S = { subject: '' };
function pageStats(main) {
  const exams = examList();
  const subjects = [...new Set([...exams.map((e) => e.meta.subject), ...Object.values(V.infos).map((i) => i.meta.subject)].filter(Boolean))].sort();
  S.subject ||= subjects[0] || '';
  // 과목×학년도 문항 수
  const years = [...new Set(exams.map((e) => e.meta.year))].sort();
  const bySub = subjects.map((s) => [s, ...years.map((y) => exams.filter((e) => e.meta.subject === s && e.meta.year === y).reduce((a, e) => a + e.items.length, 0))]);
  // 선택한 과목: 성취기준별 출제 횟수, 통과율
  const rows = [];
  for (const inf of Object.values(V.infos).filter((i) => subjKey(i.meta.subject) === subjKey(S.subject))) for (const it of inf.items) rows.push({ ...it, meta: inf.meta });
  for (const e of exams.filter((x) => subjKey(x.meta.subject) === subjKey(S.subject))) for (const it of e.items) {
    if (infoItem(e.meta, it)) continue;
    const std = stdOfItem(e.meta, it); if (std) rows.push({ sec: it.sec, no: it.no, stdCode: std.code, meta: e.meta });
  }
  const stdCount = {}; rows.forEach((r) => { if (r.stdCode) stdCount[r.stdCode] = (stdCount[r.stdCode] || 0) + 1; });
  const stds = stdListFor(S.subject);
  const rated = rows.filter((r) => r.rate != null);
  const mismatch = rated.filter((r) => (r.lv === '쉬움' && r.rate < 50) || (r.lv === '어려움' && r.rate >= 60));
  const byLv = ['어려움', '보통', '쉬움'].map((l) => { const x = rated.filter((r) => r.lv === l); return [l, x.length, x.length ? r1(x.reduce((a, r) => a + r.rate, 0) / x.length) : '-']; });
  const nm = (r) => `${r.meta.year}-${r.meta.sem} ${examKey(r.meta.exam)} ${r.sec === '서답형' ? '서' : ''}${r.no}번`;
  fill(main, 
    h('h1', { text: '통계와 문항 분석' }),
    h('p', { class: 'lead', text: '과목·학년도별 문항 수, 성취기준별 출제 횟수, 문항정보표 통과율을 모아 봅니다.' }),
    h('div', { class: 'card' }, h('h2', { text: '과목별 · 학년도별 문항 수' }),
      bySub.length ? h('table', {}, h('tr', {}, h('th', { text: '과목' }), years.map((y) => h('th', { text: y }))), bySub.map((r) => h('tr', {}, r.map((c) => h('td', { text: String(c || '') }))))) : h('p', { class: 'muted', text: '아직 보관한 시험지가 없어요.' })),
    subjects.length ? h('div', { class: 'card row' }, '과목', h('select', { onchange: (e) => { S.subject = e.target.value; go('stats'); } }, subjects.map((s) => h('option', { value: s, text: s, selected: s === S.subject ? true : null })))) : null,
    S.subject ? h('div', { class: 'grid2' },
      h('div', { class: 'card' }, h('h2', { text: '성취기준별 출제 횟수' }),
        stds.length ? h('table', {}, h('tr', {}, h('th', { text: '성취기준' }), h('th', { text: '횟수' })),
          stds.map((s) => h('tr', {}, h('td', {}, h('b', { text: `[${s.code}] ` }), s.text.slice(0, 50) + '…'), h('td', {}, stdCount[s.code] ? String(stdCount[s.code]) : badge('gray', '출제 안 함'))))) : h('p', { class: 'muted', text: '이 과목의 성취기준 자료가 없어요. ④ 선행출제 점검에서 붙여넣을 수 있어요.' })),
      h('div', {},
        h('div', { class: 'card' }, h('h2', { text: '예상 난이도와 실제 통과율' }),
          rated.length ? [h('table', {}, h('tr', {}, ['난이도', '문항 수', '평균 통과율'].map((t) => h('th', { text: t }))), byLv.map((r) => h('tr', {}, r.map((c) => h('td', { text: String(c) }))))),
            h('h3', { text: '예상과 달랐던 문항 (쉬움인데 50% 미만, 어려움인데 60% 이상)' }),
            mismatch.length ? mismatch.map((r) => h('div', {}, badge('yellow', r.lv), ` ${nm(r)} · 통과율 ${r.rate}% · ${r.area}`)) : h('p', { class: 'muted', text: '없어요' })]
            : h('p', { class: 'muted', text: '통과율이 들어간 문항정보표를 올리면 보여 드려요.' })),
        h('div', { class: 'card' }, h('h2', { text: '통과율이 낮았던 문항 (30% 미만)' }),
          rated.filter((r) => r.rate < 30).sort((a, b) => a.rate - b.rate).map((r) => h('div', {}, badge('red', `${r.rate}%`), ` ${nm(r)} · ${r.area} · ${r.lv}`)),
          h('h2', { style: 'margin-top:12px', text: '통과율이 높았던 문항 (80% 이상)' }),
          rated.filter((r) => r.rate >= 80).sort((a, b) => b.rate - a.rate).map((r) => h('div', {}, badge('green', `${r.rate}%`), ` ${nm(r)} · ${r.area} · ${r.lv}`))))) : null,
  );
}

const PAGES = { upload: pageUpload, vault: pageVault, dup: pageDup, ahead: pageAhead, check: pageCheck, stats: pageStats };

/* ---------- 로그인 ---------- */
function loginPage(msg) {
  $('#app').replaceChildren(h('div', { class: 'login' }, h('div', { class: 'card' },
    h('div', { class: 'brand', style: 'justify-content:center;color:var(--navy)' }, h('div', { class: 'lock', text: '◆' }), '출제 금고'),
    h('p', { class: 'lead', style: 'margin:14px 0 20px', text: '내 출제 문항을 보관하고, 이전 학년도 문항과 같은지 점검하는 선생님 전용 도구입니다. 로그인한 본인만 볼 수 있어요.' }),
    h('button', { class: 'btn p', style: 'padding:11px 26px;font-size:15px', text: 'Google 계정으로 로그인', onclick: async () => {
      try {
        if (EMU) await signInWithCredential(auth, GoogleAuthProvider.credential('{"sub":"teacher1","email":"teacher@example.com","email_verified":true}'));
        else await signInWithPopup(auth, new GoogleAuthProvider());
      } catch (e) { console.error(e); loginPage('로그인하지 못했어요. 팝업 차단을 풀고 다시 눌러 주세요.'); }
    } }),
    msg ? h('p', { class: 'muted', style: 'margin-top:12px', text: msg }) : null)));
}
onAuthStateChanged(auth, async (u) => {
  if (!u || u.isAnonymous) { UID = null; loginPage(); return; }
  UID = u.uid;
  $('#app').replaceChildren(h('div', { class: 'boot', text: '보관함을 여는 중…' }));
  try { await loadVault(); } catch (e) { console.error(e); loginPage('보관함을 열지 못했어요. Firebase 보안 규칙에 examVault가 들어갔는지 확인해 주세요.'); return; }
  shell();
});
