import { firebaseConfig } from './config.js';
import {
  initializeApp, getAuth, getDatabase, connectDatabaseEmulator, connectAuthEmulator,
} from './firebase.js';

export * from './firebase.js';

// 로컬 시험용: ?emu=1 이면 Firebase 에뮬레이터에 연결
export const EMU = new URLSearchParams(location.search).has('emu');

export function setup() {
  const cfg = EMU
    ? { apiKey: 'demo', projectId: 'demo-board', databaseURL: 'http://127.0.0.1:9000?ns=demo-board-default-rtdb' }
    : firebaseConfig;
  if (!cfg) return null;
  const app = initializeApp(cfg);
  const auth = getAuth(app);
  const db = getDatabase(app);
  if (EMU) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectDatabaseEmulator(db, '127.0.0.1', 9000);
  }
  return { app, auth, db };
}

export const $ = (s, el = document) => el.querySelector(s);

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c);
  return el;
}

export function toast(msg) {
  const t = h('div', { class: 'toast', role: 'status', text: msg });
  document.body.append(t);
  setTimeout(() => t.remove(), 2200);
}

export const ROOM_RE = /^[A-Z2-9]{5}$/;
export function newRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (const n of crypto.getRandomValues(new Uint32Array(5))) s += chars[n % chars.length];
  return s;
}

export function ago(ts) {
  if (!ts) return '';
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 10) return '방금';
  if (s < 60) return `${s}초 전`;
  if (s < 3600) return `${Math.floor(s / 60)}분 전`;
  return `${Math.floor(s / 3600)}시간 전`;
}

export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('복사했어요'); }
  catch { toast('복사하지 못했어요. 직접 선택해 복사해 주세요.'); }
}

export function notConfigured(root) {
  root.replaceChildren(h('div', { class: 'center' }, h('div', { class: 'panel' },
    h('h2', { text: '아직 설정 전이에요' }),
    h('p', { class: 'muted', text: 'Firebase 연결 정보가 아직 들어가지 않았어요.' }))));
}

/* ---------- 토론 형식 ---------- */
export const TYPE_LABEL = { pm: '찬반형', multi: '다중 선택형', scale: '척도형 (5단계)' };

// 색: 찬반·척도는 파랑(찬성)↔빨강(반대) + 회색 중립, 다중 선택은 정해진 순서의 구분색
const MULTI_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#6a4ce2'];
export function optionsFor(issue) {
  if (!issue) return [];
  if (issue.type === 'multi') {
    return (issue.options || []).map((label, i) => ({ key: 'o' + i, label, color: MULTI_COLORS[i % MULTI_COLORS.length] }));
  }
  if (issue.type === 'scale') {
    return [
      { key: '1', label: '매우 반대', color: '#c62f30' },
      { key: '2', label: '반대', color: '#f08a8a' },
      { key: '3', label: '중립', color: '#a8a8a8' },
      { key: '4', label: '찬성', color: '#84b9f3' },
      { key: '5', label: '매우 찬성', color: '#1b64be' },
    ];
  }
  return [
    { key: 'pro', label: '찬성', color: '#257de0' },
    { key: 'con', label: '반대', color: '#ec4647' },
    { key: 'hold', label: '유보', color: '#a8a8a8' },
  ];
}
// 근거 카드를 모으는 칸 (척도형은 반대쪽·중립·찬성쪽 3칸으로)
export function groupsFor(issue) {
  if (issue?.type === 'scale') {
    return [
      { key: 'g-con', label: '반대 쪽', color: '#ec4647', has: ['1', '2'] },
      { key: 'g-mid', label: '중립', color: '#a8a8a8', has: ['3'] },
      { key: 'g-pro', label: '찬성 쪽', color: '#257de0', has: ['4', '5'] },
    ];
  }
  return optionsFor(issue).map((o) => ({ ...o, has: [o.key] }));
}
export function optLabel(issue, key) {
  return optionsFor(issue).find((o) => o.key === key)?.label || '';
}

export const TAGS = { stat: '통계·자료', case: '사례', value: '가치·원칙', law: '법·제도', etc: '기타' };

export const PHASES = ['stance1', 'open', 'stance2', 'result'];
export const PHASE_LABEL = {
  stance1: '① 입장·근거 받기',
  open: '② 근거 공개·토론',
  stance2: '③ 다시 입장 정하기',
  result: '④ 결과 공개',
};
export function phasesFor(issue) {
  return issue?.prepost ? PHASES : PHASES.filter((p) => p !== 'stance2');
}

// 학생끼리 보는 익명 이름 (같은 방에서는 늘 같은 이름)
const ANIMALS = ['고래', '수달', '여우', '판다', '부엉이', '다람쥐', '펭귄', '고양이', '사슴', '토끼', '거북이', '돌고래', '코알라', '너구리', '참새', '두루미', '해달', '알파카', '나무늘보', '물범', '오리', '하마', '기린', '고슴도치', '햄스터', '까치', '치타', '라쿤', '미어캣', '불가사리'];
export function nick(uid, room) {
  let x = 2166136261;
  for (const c of uid + room) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; }
  return `익명 ${ANIMALS[x % ANIMALS.length]} ${(Math.floor(x / ANIMALS.length) % 90) + 10}`;
}

/* ---------- 집계 ---------- */
export function tally(issue, stances, field) {
  const opts = optionsFor(issue);
  const counts = Object.fromEntries(opts.map((o) => [o.key, 0]));
  let total = 0;
  for (const s of Object.values(stances || {})) {
    const v = s?.[field];
    if (v != null && v in counts) { counts[v]++; total++; }
  }
  return { opts, counts, total };
}

// 입장 분포 막대 (가로 막대, 이름·인원·비율을 글자로 함께 표시)
export function bars(issue, stances, field, title) {
  const { opts, counts, total } = tally(issue, stances, field);
  const box = h('div', { class: 'bars' });
  if (title) box.append(h('div', { class: 'bars-title' }, h('b', { text: title }), h('span', { class: 'muted', text: ` · ${total}명` })));
  for (const o of opts) {
    const n = counts[o.key];
    const pct = total ? Math.round((n / total) * 100) : 0;
    box.append(h('div', { class: 'bar-row', title: `${o.label}: ${n}명 (${pct}%)` },
      h('span', { class: 'bar-label', text: o.label }),
      h('span', { class: 'bar-track' }, h('span', { class: 'bar-fill', style: `width:${total ? Math.max(n ? 1.5 : 0, (n / total) * 100) : 0}%;background:${o.color}` })),
      h('span', { class: 'bar-num', text: `${n}명 · ${pct}%` })));
  }
  return box;
}

// 사전→사후 입장 변화 요약
export function changes(issue, stances) {
  const both = Object.values(stances || {}).filter((s) => s?.s1 && s?.s2);
  const moved = both.filter((s) => s.s1 !== s.s2);
  const flows = new Map();
  for (const s of moved) {
    const k = `${s.s1}>${s.s2}`;
    flows.set(k, (flows.get(k) || 0) + 1);
  }
  const list = [...flows.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => {
    const [a, b] = k.split('>');
    return { from: optLabel(issue, a), to: optLabel(issue, b), n };
  });
  let avg = null;
  if (issue?.type === 'scale' && both.length) {
    avg = {
      before: both.reduce((t, s) => t + Number(s.s1), 0) / both.length,
      after: both.reduce((t, s) => t + Number(s.s2), 0) / both.length,
    };
  }
  return { both: both.length, moved: moved.length, list, avg };
}

export function changeBox(issue, stances) {
  const c = changes(issue, stances);
  const box = h('div', { class: 'change' });
  if (!c.both) { box.append(h('p', { class: 'muted', style: 'margin:0', text: '두 번 모두 입장을 낸 학생이 아직 없어요.' })); return box; }
  box.append(h('p', { style: 'margin:0 0 6px' }, h('b', { text: `입장을 바꾼 학생 ${c.moved}명` }), h('span', { class: 'muted', text: ` / 두 번 모두 낸 학생 ${c.both}명` })));
  if (c.avg) box.append(h('p', { class: 'muted', style: 'margin:0 0 6px', text: `평균 점수 ${c.avg.before.toFixed(1)} → ${c.avg.after.toFixed(1)} (1 매우 반대 ~ 5 매우 찬성)` }));
  if (c.list.length) box.append(h('ul', { class: 'flows' }, c.list.map((f) => h('li', {}, h('span', { text: f.from }), ' → ', h('span', { text: f.to }), h('b', { text: ` ${f.n}명` })))));
  return box;
}

export * from './brand.js';
