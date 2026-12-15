// 로고·아이콘 (다른 파일을 불러오지 않아 첫 화면이 가벼움)
/* ---------- 로고 ---------- */
export const LOGO_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 9a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6v6a6 6 0 0 1-6 6h-7l-6 5v-5a6 6 0 0 1-5-6z" fill="#2f6fde"/><path d="M35 21a6 6 0 0 0-6-6H19a6 6 0 0 0-6 6v5a6 6 0 0 0 6 6h6l6 5v-5.2A6 6 0 0 0 35 26z" fill="#e5534b"/><path d="M13 21a6 6 0 0 1 6-6h10v0.5a6 6 0 0 1-6 5.5h-7l-3 2.5z" fill="#1f2a44" opacity=".85"/></svg>';
export function brand(sub, href) {
  const el = document.createElement(href ? 'a' : 'span');
  el.className = 'brand';
  if (href) el.href = href;
  el.innerHTML = LOGO_SVG; // 우리가 만든 고정 SVG
  const b = document.createElement('b'); b.textContent = '토론 보드'; el.append(b);
  if (sub) { const s = document.createElement('small'); s.textContent = sub; el.append(s); }
  return el;
}
export const GOOGLE_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
export function logo() {
  const s = document.createElement('span');
  s.className = 'brand';
  s.innerHTML = LOGO_SVG; // 고정 SVG
  s.firstElementChild.style.cssText = 'width:30px;height:30px';
  return s;
}
