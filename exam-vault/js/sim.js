// 출제 금고 · 문항 비교 (일치율, 형광 표시, 시험지 안 중복)
export const norm = (s) => (s || '').replace(/\[\s*\d+(?:\.\d+)?\s*점\s*\]/g, '').replace(/[\s\p{P}\p{S}①②③④⑤]/gu, '');
const noDigits = (s) => s.replace(/\d+/g, '#');

export function grams(s, n = 3) {
  const t = norm(s), g = new Set();
  if (t.length < n) { if (t) g.add(t); return g; }
  for (let i = 0; i <= t.length - n; i++) g.add(t.slice(i, i + n));
  return g;
}
export function setSim(A, B) {
  if (!A.size || !B.size) return 0;
  let c = 0;
  const [s, l] = A.size < B.size ? [A, B] : [B, A];
  for (const x of s) if (l.has(x)) c++;
  return c / Math.max(A.size, B.size);
}

// 비교용으로 미리 계산 (저장하지 않고 열 때마다 계산)
export function prep(item) {
  if (item._p) return item._p;
  const stem = item.stem || '';
  const opts = item.opts || [];
  const all = norm(stem + opts.join(''));
  item._p = {
    gStem: grams(stem), gOpts: grams(opts.join('|')), all,
    stemN: norm(stem), optsN: opts.map(norm), allD: noDigits(all),
  };
  return item._p;
}

// 결과: { score 0~100, stem, opts, exact, orderOnly, digitsOnly }
export function compare(a, b) {
  const A = prep(a), B = prep(b);
  if (!A.all || !B.all) return { score: 0 };
  const exact = A.all === B.all;
  const stem = setSim(A.gStem, B.gStem);
  const hasOpts = A.optsN.length && B.optsN.length;
  const opts = hasOpts ? setSim(A.gOpts, B.gOpts) : null;
  const orderOnly = !exact && A.optsN.length >= 2 && A.optsN.length === B.optsN.length && A.stemN === B.stemN
    && [...A.optsN].sort().join('|') === [...B.optsN].sort().join('|');
  const digitsOnly = !exact && A.allD === B.allD;
  let score = exact ? 100 : hasOpts ? (stem * 0.5 + opts * 0.5) * 100 : stem * 100;
  if (!exact) score = Math.min(score, 99.9);
  return { score, stem: stem * 100, opts: opts == null ? null : opts * 100, exact, orderOnly, digitsOnly };
}

export const level = (s) => (s >= 100 ? 'red' : s >= 90 ? 'yellow' : 'green');
export const levelName = { red: '100% 일치 · 재시험 위험', yellow: '거의 같음', green: '참고' };

// 가장 비슷한 문항들
export function topMatches(item, pool, k = 5) {
  const out = [];
  for (const p of pool) {
    if (p === item) continue;
    const r = compare(item, p);
    if (r.score > 0) out.push({ p, ...r });
  }
  out.sort((x, y) => y.score - x.score);
  return out.slice(0, k);
}

// a의 글자 중 b에도 있는 3글자 묶음에 속한 글자를 표시해 HTML 조각 배열로 (텍스트 노드만 사용)
export function highlight(text, otherText) {
  const g = grams(otherText);
  const chars = [...(text || '')];
  // 정리된 글자 위치 ↔ 원래 위치
  const keep = [];
  chars.forEach((c, i) => { if (!/[\s\p{P}\p{S}①②③④⑤]/u.test(c)) keep.push(i); });
  const mark = new Array(chars.length).fill(false);
  for (let k = 0; k + 2 < keep.length; k++) {
    const tri = chars[keep[k]] + chars[keep[k + 1]] + chars[keep[k + 2]];
    if (g.has(tri)) { mark[keep[k]] = mark[keep[k + 1]] = mark[keep[k + 2]] = true; }
  }
  // 사이 공백·부호는 양옆이 표시면 같이 표시
  for (let i = 1; i < chars.length - 1; i++) if (!mark[i] && !keep.includes(i) && mark[i - 1] && mark[i + 1]) mark[i] = true;
  const parts = [];
  let buf = '', on = null;
  chars.forEach((c, i) => {
    if (on === null) on = mark[i];
    if (mark[i] !== on) { parts.push([on, buf]); buf = ''; on = mark[i]; }
    buf += c;
  });
  if (buf) parts.push([on, buf]);
  return parts; // [[표시여부, 글자]]
}

// 시험지 안 점검: 비슷한 발문, 한 문항의 선지가 다른 문항 발문에 들어 있는 경우
export function innerChecks(items) {
  const out = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j];
      const s = setSim(prep(a).gStem, prep(b).gStem) * 100;
      if (s >= 60 && prep(a).stemN.length >= 25 && prep(b).stemN.length >= 25) out.push({ a, b, kind: '발문·자료가 비슷함', score: s });
    }
  }
  for (const a of items) {
    for (const o of a.opts || []) {
      const on = norm(o);
      if (on.length < 6) continue;
      for (const b of items) {
        if (b === a) continue;
        if (prep(b).stemN.includes(on)) out.push({ a, b, kind: `${a.no}번 선지가 ${b.no}번 발문·자료에 그대로 나옴 (답 힌트 가능)`, score: null });
      }
    }
  }
  return out;
}

// 성취기준 후보 (2글자 묶음 겹침)
const bi = (s) => { const t = norm(s), g = new Set(); for (let i = 0; i + 1 < t.length; i++) g.add(t.slice(i, i + 2)); return g; };
export function suggestStd(item, stds, k = 3) {
  const q = bi((item.stem || '') + ' ' + (item.opts || []).join(' '));
  const scored = stds.map((s) => { const g = s._g ||= bi(s.text); let c = 0; for (const x of g) if (q.has(x)) c++; return { s, v: g.size ? c / g.size : 0 }; });
  scored.sort((a, b) => b.v - a.v);
  return scored.slice(0, k);
}
