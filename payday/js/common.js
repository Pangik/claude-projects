import { firebaseConfig } from './config.js';
import {
  initializeApp, getAuth, getDatabase, connectDatabaseEmulator, connectAuthEmulator,
} from './firebase.js';

export * from './firebase.js';

// 로컬 시험용: ?emu=1 이면 Firebase 에뮬레이터에 연결
export const EMU = new URLSearchParams(location.search).has('emu');
export const ROOT = 'payday';

export function setup() {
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
  return { app, auth, db };
}

export const $ = (s, el = document) => el.querySelector(s);

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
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
  setTimeout(() => t.remove(), 2600);
}

export const ROOM_RE = /^[A-Z2-9]{5}$/;
export function newRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (const n of crypto.getRandomValues(new Uint32Array(5))) s += chars[n % chars.length];
  return s;
}

export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('복사했어요'); }
  catch { toast('복사하지 못했어요. 직접 선택해 복사해 주세요.'); }
}

export const LOGO_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="3" y="9" width="34" height="24" rx="6" fill="#8fd3b6"/><rect x="3" y="14" width="34" height="5" fill="#5bb592"/><circle cx="28" cy="26" r="7" fill="#ffd36e" stroke="#e6a93a" stroke-width="1.6"/><text x="28" y="29.3" text-anchor="middle" font-size="9" font-weight="800" fill="#a8701a" font-family="sans-serif">₩</text><rect x="8" y="23" width="10" height="3" rx="1.5" fill="#fff" opacity=".8"/></svg>';
export function brand(sub, href) {
  const el = document.createElement(href ? 'a' : 'span');
  el.className = 'brand';
  if (href) el.href = href;
  el.innerHTML = LOGO_SVG; // 고정 SVG
  const b = document.createElement('b'); b.textContent = '월급날 서바이벌'; el.append(b);
  if (sub) { const s = document.createElement('small'); s.textContent = sub; el.append(s); }
  return el;
}
export const GOOGLE_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

// 순자산 추이 작은 선 그래프 (SVG)
export function sparkline(values, { w = 320, hgt = 90, color = '#5bb592' } = {}) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${hgt}`);
  svg.setAttribute('class', 'spark');
  svg.setAttribute('role', 'img');
  if (values.length < 2) return svg;
  const min = Math.min(0, ...values), max = Math.max(0, ...values);
  const span = max - min || 1;
  const x = (i) => 6 + (i * (w - 12)) / (values.length - 1);
  const y = (v) => 6 + ((max - v) * (hgt - 12)) / span;
  const zero = document.createElementNS(ns, 'line');
  zero.setAttribute('x1', 0); zero.setAttribute('x2', w); zero.setAttribute('y1', y(0)); zero.setAttribute('y2', y(0));
  zero.setAttribute('class', 'zero');
  svg.append(zero);
  const p = document.createElementNS(ns, 'polyline');
  p.setAttribute('points', values.map((v, i) => `${x(i)},${y(v)}`).join(' '));
  p.setAttribute('fill', 'none'); p.setAttribute('stroke', color); p.setAttribute('stroke-width', '3');
  p.setAttribute('stroke-linejoin', 'round'); p.setAttribute('stroke-linecap', 'round');
  svg.append(p);
  const dot = document.createElementNS(ns, 'circle');
  dot.setAttribute('cx', x(values.length - 1)); dot.setAttribute('cy', y(values[values.length - 1])); dot.setAttribute('r', 4.5); dot.setAttribute('fill', color);
  svg.append(dot);
  return svg;
}
