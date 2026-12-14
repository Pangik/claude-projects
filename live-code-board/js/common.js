import { firebaseConfig } from './config.js';
import {
  initializeApp, getAuth, getDatabase, connectDatabaseEmulator, connectAuthEmulator,
} from './firebase.js';

export * from './firebase.js';

// 로컬 시험용: ?emu=1 이면 Firebase 에뮬레이터에 연결
const EMU = new URLSearchParams(location.search).has('emu');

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
  for (const c of kids.flat()) if (c != null) el.append(c);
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
  const r = crypto.getRandomValues(new Uint32Array(5));
  for (const n of r) s += chars[n % chars.length];
  return s;
}

// API 키·토큰·비밀번호처럼 보이는 문자열을 가립니다.
const SECRET_PATTERNS = [
  /sk-[A-Za-z0-9_\-]{16,}/g,             // OpenAI, Anthropic 등
  /AIza[0-9A-Za-z_\-]{30,}/g,            // Google API key
  /gh[pousr]_[A-Za-z0-9]{20,}/g,         // GitHub token
  /xox[abpr]-[A-Za-z0-9-]{10,}/g,        // Slack
  /\b\d{6}-?[1-4]\d{6}\b/g,              // 주민등록번호 형태
  /((?:password|passwd|pwd|비밀번호|api[_-]?key|secret|token)\s*[:=]\s*["']?)([^\s"'<>\[\];,]{4,})/gi,
];
export function maskSecrets(text) {
  let found = false;
  let out = text;
  for (const re of SECRET_PATTERNS) {
    out = out.replace(re, (m, pre, val) => {
      found = true;
      return val !== undefined && typeof pre === 'string' ? pre + '[가림]' : '[가림]';
    });
  }
  return { text: out, found };
}

export function ago(ts) {
  if (!ts) return '';
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 10) return '방금';
  if (s < 60) return `${s}초 전`;
  if (s < 3600) return `${Math.floor(s / 60)}분 전`;
  return `${Math.floor(s / 3600)}시간 전`;
}

export const KIND_LABEL = { prompt: '프롬프트', html: 'HTML/웹', js: 'JavaScript', python: 'Python', other: '기타 코드' };

// HTML 미리보기: 스크립트는 실행하되 이 사이트와 분리된 샌드박스에서
export function previewFrame(html) {
  const f = h('iframe', { class: 'preview', sandbox: 'allow-scripts allow-modals', title: '미리보기' });
  f.srcdoc = html;
  return f;
}

// textarea에서 Tab 키로 들여쓰기
export function tabIndent(ta) {
  ta.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    const { selectionStart: a, selectionEnd: b, value } = ta;
    ta.value = value.slice(0, a) + '  ' + value.slice(b);
    ta.selectionStart = ta.selectionEnd = a + 2;
    ta.dispatchEvent(new Event('input'));
  });
}

export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('복사했어요'); }
  catch { toast('복사하지 못했어요. 직접 선택해 복사해 주세요.'); }
}

export function notConfigured(root) {
  root.replaceChildren(h('div', { class: 'center' }, h('div', { class: 'panel' },
    h('h2', { text: '아직 설정 전이에요' }),
    h('p', { class: 'muted', text: 'Firebase 연결 정보가 아직 들어가지 않았어요. 설정이 끝나면 바로 쓸 수 있어요.' }))));
}
