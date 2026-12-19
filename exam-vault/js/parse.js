// 출제 금고 · 파일 읽기 (시험지, 문항정보표) — 모든 처리는 브라우저 안에서만 합니다.
import initHwp, { hwpToText, hwpToMarkdown } from './vendor/hwp/hwp_parser.js';

let hwpReady = null;
const ready = () => (hwpReady ||= initHwp());

/* ---------- 파일 → 글자/표 ---------- */
// 결과: { format: 'hwp'|'hwpml'|'text', text, rows: [[셀...]...] }
export async function readFile(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const head = new TextDecoder('utf-8').decode(buf.slice(0, 400)).replace(/^\uFEFF/, '');
  if (/^\s*<\?xml/.test(head) && /<HWPML/i.test(new TextDecoder('utf-8').decode(buf.slice(0, 2000)))) {
    return readHwpml(new TextDecoder('utf-8').decode(buf).replace(/^\uFEFF/, ''));
  }
  if (/\.txt$/i.test(file.name)) {
    const text = new TextDecoder('utf-8').decode(buf);
    return { format: 'text', text, rows: [] };
  }
  await ready();
  const text = hwpToText(buf);
  const md = hwpToMarkdown(buf, false);
  return { format: 'hwp', text, rows: mdRows(md) };
}

function mdRows(md) {
  const rows = [];
  for (const line of md.split('\n')) {
    if (!line.startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1).map((s) => s.trim().replace(/\\([\[\]*_])/g, '$1').replace(/\*\*/g, '').trim());
    if (cells.every((c) => /^-*$/.test(c))) continue; // 구분선
    rows.push(cells);
  }
  return rows;
}

function readHwpml(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const txt = (el) => [...el.getElementsByTagName('CHAR')].map((c) => c.textContent).join('').trim();
  const rows = [];
  for (const r of doc.getElementsByTagName('ROW')) {
    rows.push([...r.children].filter((c) => c.tagName === 'CELL').map(txt));
  }
  // 본문 글자: 표 밖 문단 + 표 셀을 순서대로
  const parts = [];
  for (const p of doc.getElementsByTagName('P')) {
    if (p.getElementsByTagName('P').length) continue;
    const t = [...p.getElementsByTagName('CHAR')].map((c) => c.textContent).join('');
    if (t.trim()) parts.push(t);
  }
  return { format: 'hwpml', text: parts.join('\n'), rows };
}

/* ---------- 종류 판별 ---------- */
export function isInfoTable(r) {
  const flat = r.text.replace(/\s+/g, '');
  return flat.includes('문항정보표') && r.rows.some((row) => row.includes('문항번호'));
}

/* ---------- 이름 정리 ---------- */
export const subjKey = (s) => (s || '').replace(/\(\d+\)/g, '').replace(/[\s_·⋅ㆍ.]/g, '').trim();
export function examKey(s) {
  s = s || '';
  if (/중간|1\s*차/.test(s)) return '1차(중간)';
  if (/기말|2\s*차/.test(s)) return '2차(기말)';
  if (/수행/.test(s)) return '수행';
  return s.trim() || '시험';
}
export const groupKey = (m) => [m.year, m.sem, examKey(m.exam), subjKey(m.subject)].join('|');

export function curriculumOf(year, grade) {
  year = +year; grade = +grade;
  if (!year) return '';
  if (!grade) return year >= 2027 ? '2022 개정' : year <= 2024 ? '2015 개정' : '';
  const entry = year - grade + 1; // 입학 연도
  return entry >= 2025 ? '2022 개정' : '2015 개정';
}

/* ---------- 파일 이름·머리에서 정보 채우기 ---------- */
export function guessMeta(fileName, text) {
  const m = { year: '', sem: '', exam: '', subject: '', grade: '' };
  const base = fileName.replace(/\.[^.]+$/, '');
  let y = base.match(/(20\d\d)\s*[.년\-_ ]\s*([12])(?:\s*학기)?/);
  if (y) { m.year = y[1]; m.sem = y[2]; }
  const ex = base.match(/중간|기말|정기시험\s*\(?\s*[12]\s*차\)?|[12]\s*차|수행/);
  if (ex) m.exam = examKey(ex[0]);
  // 과목: 알려진 낱말을 빼고 남은 것
  let rest = base.replace(/(20\d\d)\s*[.년\-_ ]\s*[12](\s*학기)?/, ' ')
    .replace(/지필평가|출제\s*원안|출제원안|문항\s*정보표|문항정보표|정기시험|중간|기말|고사|수행|평가|[12]\s*차|download-\d+/g, ' ')
    .replace(/[._\-()[\]]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (rest && !/^\d+$/.test(rest)) m.subject = rest;

  const t = text.slice(0, 1500);
  const ty = t.match(/(20\d\d)\s*년도?\s*([12])\s*학기\s*([^\s|]*)/);
  if (ty) { m.year ||= ty[1]; m.sem ||= ty[2]; if (!m.exam && ty[3]) m.exam = examKey(ty[3]); }
  const d = t.match(/(20\d\d)\s*년\s*(\d{1,2})\s*월/);
  if (d && !m.year) {
    const yy = +d[1], mo = +d[2];
    m.year = String(mo <= 2 ? yy - 1 : yy);
    m.sem = mo >= 3 && mo <= 8 ? '1' : '2';
  }
  const g = t.match(/([123])\s*학년/);
  if (g) m.grade = g[1];
  const s = t.match(/\(\s*([^()\n]+?(?:\(\d+\))?)\s*\)\s*과목/);
  if (s) m.subject = s[1].replace(/\(\d+\)/, '').trim();
  return m;
}

/* ---------- 시험지 → 문항 ---------- */
const OPT_RE = /[①②③④⑤]/;
export function splitExam(text) {
  const lines = text.replace(/\r/g, '').split('\n');
  const items = [];
  let cur = null;
  const notice = (text.match(/총\s*(\d+)\s*문항/) || [])[1];
  const noticeSel = (text.match(/선택형\s*(\d+)\s*문항/) || [])[1];
  const noticeEss = (text.match(/서답형\s*(\d+)\s*문항/) || [])[1];
  for (const raw of lines) {
    const L = raw.replace(/\u00a0/g, ' ');
    if (/^\s*(\[?다음\s*장에|※\s*다음은|수고하였습니다|<\s*답\s*>)/.test(L)) { if (!/^\s*<\s*답/.test(L)) cur = null; else if (cur) cur.ans_area = true; continue; }
    let m = L.match(/^\s*[<〈\[]\s*(?:서\s*[ㆍ·.]?\s*논술형|서답형|서술형|논술형)\s*(\d+)\s*[>〉\]]\s*(.*)$/);
    if (m) { cur = { sec: '서답형', no: +m[1], lines: [m[2]] }; items.push(cur); continue; }
    m = L.match(/^\s*(\d{1,2})\s*[.．]\s+(.*)$/);
    if (m && !/^\s*[ㄱ-ㅎ]\s*\./.test(L) && (+m[1] <= 60)) {
      const no = +m[1];
      const prevSel = items.filter((i) => i.sec === '선택형');
      const expect = prevSel.length ? prevSel[prevSel.length - 1].no + 1 : null;
      // 문항 번호가 순서에 맞을 때만 새 문항으로 (제시문 속 "1. ..." 목록 방지)
      if (expect === null || no === expect || (cur && cur.sec === '서답형' && false)) {
        if (!(cur && cur.sec === '서답형')) { cur = { sec: '선택형', no, lines: [m[2]] }; items.push(cur); continue; }
      }
    }
    if (cur && !cur.ans_area) cur.lines.push(L);
  }
  return {
    items: items.map(finishItem),
    notice: notice ? { total: +notice, sel: noticeSel ? +noticeSel : null, ess: noticeEss ? +noticeEss : null } : null,
  };
}

function finishItem(it) {
  let body = it.lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const pts = +((body.match(/\[\s*(\d+(?:\.\d+)?)\s*점\s*\]/) || [])[1] || 0);
  let rubric = '';
  const ri = body.search(/※\s*(배점|채점)\s*기준/);
  if (ri >= 0) { rubric = body.slice(ri).trim(); body = body.slice(0, ri).trim(); }
  body = body.replace(/\s*\[\s*\d+(?:\.\d+)?\s*점\s*\]\s*/g, ' ').trim();
  let stem = body, opts = [];
  if (it.sec === '선택형') {
    const i = body.search(OPT_RE);
    if (i >= 0) {
      stem = body.slice(0, i).trim();
      opts = body.slice(i).split(OPT_RE).slice(1).map((s) => s.replace(/\s+/g, ' ').trim());
    }
  }
  return { sec: it.sec, no: it.no, pts, stem, opts, rubric };
}

/* ---------- 문항정보표 → 행 ---------- */
export function parseInfo(r) {
  let sec = null, last = null;
  const items = [];
  let total = null;
  for (const c0 of r.rows) {
    const c = c0.map((x) => (x || '').trim());
    if (!c.length) continue;
    if (/^선택형\s*문항/.test(c[0])) { sec = '선택형'; continue; }
    if (/^서답형\s*문항/.test(c[0])) { sec = '서답형'; continue; }
    if (!sec) continue;
    if (c[0] === '총합계') { total = c; continue; }
    if (/^\d+$/.test(c[0]) && c.length >= 8) {
      const lv = c[3] ? '어려움' : c[4] ? '보통' : c[5] ? '쉬움' : '';
      last = { sec, no: +c[0], area: c[1], std: c[2], lv, pts: +c[6] || 0, ans: c[7] || '', rate: c[8] || '' };
      items.push(last);
    } else if (c[0] === '' && last) {
      // 쪽이 넘어가며 잘린 칸 이어 붙이기 (칸 수가 줄어든 경우도 처리)
      const filled = c.map((x, i) => [x, i]).filter(([x]) => x);
      for (const [x, i] of filled) {
        if (c.length >= 8) {
          if (i === 2) last.std += ' ' + x;
          else if (i === 7) last.ans += ' ' + x;
          else if (i === 1) last.area += ' ' + x;
        } else if (/^\s*[가-힣]/.test(x) && !/^\d/.test(x)) last.std += ' ' + x;
      }
    }
  }
  for (const it of items) {
    it.std = it.std.replace(/\s+/g, ' ').trim();
    const m = it.std.match(/^\[([^\]]+)\]\s*(.*)$/);
    it.stdCode = m ? m[1].trim() : '';
    it.stdText = m ? m[2] : it.std;
    it.rate = it.rate && !isNaN(+it.rate) ? +it.rate : null;
    it.ans = it.ans.replace(/\s+/g, ' ').trim();
  }
  return { items, total };
}
