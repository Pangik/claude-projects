// 나의 소속 집단 지도 — 내가 속한(또는 속하지 않은) 집단을 교과서 기준으로 분류하고 지도로 그린다.
// 근거: 사회와 문화(박윤경 외) Ⅱ-02 사회 집단과 사회 조직 (70~77쪽)
import { h, toast, bars, stat, present, tabs, uid8, parse, pack, csv, download, nick, ref, set, remove, PALETTE } from './core.js';

export const app = {
  key: 'groups',
  headline: '나는 어떤 집단 속에서<br><em>살고 있을까?</em>',
  lead: '가족, 친구, 학교, 동아리, 학원, 온라인 모임까지. 내가 속한 집단을 적고 교과서의 기준으로 나누면 나만의 집단 지도가 그려져요. 우리 반 친구들은 같은 집단을 어떻게 나눴는지도 비교해요.',
  teacherPoints: [['🧭', '학생마다 자기 집단 지도를 만들어요'], ['🧮', '같은 집단을 반 학생들이 어떻게 분류했는지 모아 보여 줘요'], ['💬', '의견이 갈린 집단을 토의 거리로 바로 꺼내요']],
  listHint: '방 하나가 한 반이에요. 학생들이 각자 지도를 만들면 반 전체 분류 결과가 모여요.',
  defaults: { share: false },
  toggles: [{ key: 'share', label: '친구 지도 둘러보기 열기', hint: '켜면 학생들이 서로의 지도를 익명으로 볼 수 있어요' }],
  features: [
    ['📝', '내 집단 적기', '속한 집단과, 속하지 않았지만 신경 쓰이는 집단까지 15개까지 적어요.'],
    ['🧭', '교과서 기준으로 나누기', '1차·2차 집단, 공동·이익 사회, 내·외집단, 공식·비공식 조직·자발적 결사체, 준거 집단'],
    ['🗺️', '나만의 집단 지도', '분류에 따라 지도가 자동으로 그려지고, 그림 파일로 저장하거나 인쇄해요.'],
    ['🎯', '개념 확인 퀴즈', '교과서에 나온 예시로 바로 채점되는 퀴즈. 선생님이 사례 카드를 더 넣을 수 있어요.'],
    ['👀', '친구 지도 둘러보기', '선생님이 열면 친구들의 지도를 익명으로 구경해요.'],
    ['💬', '토의 거리 자동 추출', '같은 집단을 반 학생들이 다르게 나눈 곳을 찾아 이유와 함께 보여 줘요.'],
    ['🫧', '우리 반 합친 지도', '반 전체가 적은 집단을 많이 나온 만큼 크게 한 장의 지도로 그려요.'],
    ['✉️', '개별 피드백', '선생님이 학생 이름을 눌러 그 학생에게만 보이는 피드백을 보내요.'],
  ],
  art() {
    return h('div', {}, mapSvg([
      { name: '가족', member: true, contact: '1', will: 'g', feel: 'in' },
      { name: '단짝 친구들', member: true, contact: '1', will: 'g', feel: 'in' },
      { name: '학교', member: true, contact: '2', will: 'i', feel: 'in' },
      { name: '축구 동아리', member: true, contact: '1', will: 'i', feel: 'in', ref: true },
      { name: '학원', member: true, contact: '2', will: 'i', feel: '' },
    ]), h('p', { class: 'muted small', style: 'margin:6px 0 0', text: '예시 지도' }));
  },
  teacher: teacherView,
  student: studentView,
};

/* ---------- 분류 기준 (교과서 내용을 편집해 정리) ---------- */
export const AXES = {
  contact: { title: '접촉 방식과 친밀도', opts: { 1: ['1차 집단', '직접 만나고 서로를 깊이 아는 전인격적 관계 (예: 가족, 또래 집단)'], 2: ['2차 집단', '특정한 목적을 위해 간접적·수단적으로 관계를 맺음 (예: 회사, 시민 단체)'] } },
  will: { title: '결합 의지', opts: { g: ['공동 사회', '본질 의지에 따라 자연스럽게 생겨남, 결합 자체가 목적 (예: 가족, 친족)'], i: ['이익 사회', '선택 의지에 따라 의도적으로 만듦, 목적 지향적 관계 (예: 회사, 학교)'] } },
  feel: { title: '소속감', opts: { in: ['내집단', '내가 속해 있고 ‘우리’라는 소속감을 느끼는 집단'], out: ['외집단', '내가 속하지 않았고 이질감·경쟁심을 느끼는 집단'], '': ['둘 다 아님', '속해 있지만 소속감을 별로 못 느끼는 등'] } },
  org: { title: '사회 조직으로 보면', opts: { formal: ['공식 조직', '특정 목적을 위해 공식 절차와 규범으로 운영 (예: 학교, 회사)'], informal: ['비공식 조직', '공식 조직 안에서 관심사·취미로 생긴 모임 (예: 회사 동호회)'], vol: ['자발적 결사체', '공통 관심사·목표를 위해 스스로 모여 만든 조직 (예: 시민 단체, 동호회)'], none: ['조직이라 보기 어려움', '가족, 친구 무리처럼 조직 형태가 아닌 경우'] } },
};
const AX_ORDER = ['contact', 'will', 'feel', 'org'];
const label = (ax, v) => AXES[ax].opts[v]?.[0] || '';
const SRC = '사회와 문화(박윤경 외) Ⅱ-02 사회 집단과 사회 조직의 내용을 바탕으로 정리';
// 교과서 본문·자료에 나온 예시만 정답으로 씀
const QUIZ = [
  { id: 'q1', name: '가족', ax: 'contact', ans: '1', why: '구성원이 직접 만나 전인격적 관계를 맺는 1차 집단의 대표 예예요.' },
  { id: 'q2', name: '또래 집단', ax: 'contact', ans: '1', why: '교과서가 든 1차 집단의 예예요.' },
  { id: 'q3', name: '회사', ax: 'contact', ans: '2', why: '특정한 목적을 위해 수단적 관계를 맺는 2차 집단의 예예요.' },
  { id: 'q4', name: '시민 단체', ax: 'contact', ans: '2', why: '교과서가 든 2차 집단의 예예요.' },
  { id: 'q5', name: '친족', ax: 'will', ans: 'g', why: '본질 의지에 따라 자연스럽게 생긴 공동 사회의 예예요.' },
  { id: 'q6', name: '학교', ax: 'will', ans: 'i', why: '선택 의지에 따라 의도적으로 만든 이익 사회의 예예요.' },
  { id: 'q7', name: '학교', ax: 'org', ans: 'formal', why: '특정 목적을 위해 공식 절차와 규범으로 운영되는 공식 조직의 예예요.' },
  { id: 'q8', name: '회사 안의 동호회', ax: 'org', ans: 'informal', why: '공식 조직 안에서 관심사·취미로 생긴 비공식 조직의 예예요.' },
  { id: 'q9', name: '동창회', ax: 'org', ans: 'informal', why: '교과서가 든 비공식 조직의 예예요.' },
  { id: 'q10', name: '귀농 청년들이 만든 협동조합', ax: 'will', ans: 'i', why: '교과서 자료에서 목적 지향적 활동을 하는 이익 사회의 모습으로 소개돼요.' },
];
const QUIZ_AX = { contact: '1차 집단일까, 2차 집단일까?', will: '공동 사회일까, 이익 사회일까?', org: '어떤 사회 조직일까?' };
const norm = (s) => String(s || '').replace(/\s+/g, '').replace(/(우리|나의|내)/g, '').toLowerCase();

// 지도: 가로 = 1차 ↔ 2차, 세로 = 공동 ↔ 이익. 외집단은 바깥 띠에.
export function mapSvg(groups, size = 520) {
  const W = size, H = size * 0.78, pad = 34;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (t, a = {}, txt) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (txt != null) e.textContent = txt; return e; };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '나의 소속 집단 지도', style: 'width:100%;height:auto;display:block;font-family:inherit' });
  const midX = W / 2, midY = (H - 40) / 2 + 6;
  svg.append(el('rect', { x: pad, y: 10, width: W - pad * 2, height: H - 60, rx: 18, fill: '#f6f8fb', stroke: '#dfe3ea' }));
  svg.append(el('line', { x1: midX, y1: 16, x2: midX, y2: H - 56, stroke: '#cfd5df', 'stroke-dasharray': '4 5' }));
  svg.append(el('line', { x1: pad + 6, y1: midY, x2: W - pad - 6, y2: midY, stroke: '#cfd5df', 'stroke-dasharray': '4 5' }));
  const lab = (x, y, t, anchor = 'middle') => svg.append(el('text', { x, y, 'text-anchor': anchor, 'font-size': 13, fill: '#7a8394', 'font-weight': 700 }, t));
  lab(pad + 12, 30, '1차 · 공동', 'start'); lab(W - pad - 12, 30, '2차 · 공동', 'end');
  lab(pad + 12, H - 66, '1차 · 이익', 'start'); lab(W - pad - 12, H - 66, '2차 · 이익', 'end');
  lab(midX, H - 34, '◀ 1차 집단       2차 집단 ▶');
  svg.append(el('text', { x: 14, y: midY, 'font-size': 13, fill: '#7a8394', 'font-weight': 700, transform: `rotate(-90 14 ${midY})`, 'text-anchor': 'middle' }, '이익 ◀   ▶ 공동'));
  const mine = groups.filter((g) => g.member);
  const out = groups.filter((g) => !g.member);
  const cells = {};
  mine.forEach((g) => { const k = (g.contact || '?') + (g.will || '?'); (cells[k] = cells[k] || []).push(g); });
  for (const [k, arr] of Object.entries(cells)) {
    const cx = k[0] === '1' ? midX - (W / 4 - pad / 2) : k[0] === '2' ? midX + (W / 4 - pad / 2) : midX;
    const cy = k[1] === 'g' ? midY - (H - 60) / 4 : k[1] === 'i' ? midY + (H - 60) / 4 : midY;
    arr.forEach((g, i) => {
      const n = arr.length, ang = (i / n) * Math.PI * 2 - Math.PI / 2, r = n > 1 ? Math.min(56, 22 + n * 8) : 0;
      const x = cx + Math.cos(ang) * r * 1.5, y = cy + Math.sin(ang) * r * 0.75;
      const fill = g.feel === 'in' ? '#99c2ff' : '#dfe6f2';
      const w = Math.max(54, [...g.name].length * 13 + 20);
      svg.append(el('rect', { x: x - w / 2, y: y - 15, width: w, height: 30, rx: 15, fill, stroke: g.ref ? '#e0a400' : '#ffffff', 'stroke-width': g.ref ? 3 : 1.5 }));
      svg.append(el('text', { x, y: y + 5, 'text-anchor': 'middle', 'font-size': 13.5, fill: '#1d2433', 'font-weight': 700 }, (g.ref ? '★ ' : '') + g.name.slice(0, 10)));
    });
  }
  if (out.length) {
    let x = pad;
    svg.append(el('text', { x: pad, y: H - 8, 'font-size': 12.5, fill: '#b4332b', 'font-weight': 700 }, '외집단·속하지 않은 집단:'));
    x = pad + 150;
    out.slice(0, 5).forEach((g) => { const t = (g.ref ? '★' : '') + g.name.slice(0, 8); svg.append(el('text', { x, y: H - 8, 'font-size': 12.5, fill: '#1d2433' }, t)); x += t.length * 13 + 14; });
  }
  return svg;
}
function legend() {
  return h('div', { class: 'legend' }, h('span', {}, h('i', { style: 'background:#99c2ff' }), '내집단'), h('span', {}, h('i', { style: 'background:#dfe6f2' }), '소속감이 약한 집단'), h('span', { text: '★ 테두리 = 준거 집단' }));
}

/* ---------- 학생 ---------- */
function studentView(ctx) {
  let W = { groups: [], reflect: {} };
  let timer = null;
  const saveNote = h('span', { class: 'muted small' });
  const save = () => { clearTimeout(timer); saveNote.textContent = '저장 중…'; timer = setTimeout(async () => { try { await ctx.save(`work/${ctx.uid}`, W); await ctx.save(`shared/${ctx.uid}`, { groups: W.groups.map(({ why, ...g }) => g) }); saveNote.textContent = '자동 저장됨'; } catch { saveNote.textContent = '저장하지 못했어요 (방이 닫혔을 수 있어요)'; } }, 600); };
  const area = h('div');
  let cur = 0, cases = {}, shared = {};
  const t = tabs(['① 집단 적기', '② 기준으로 나누기', '③ 나의 집단 지도', '🎯 개념 퀴즈', '👀 친구 지도', '📖 개념 정리'], (i) => { cur = i; [s1, s2, s3, quiz, friends, concepts][i](); });
  ctx.sub('content/cases', (v) => { cases = v || {}; if (cur === 3) quiz(); });
  let unsubS = null;
  ctx.onMeta((m) => {
    if (m.share && !unsubS) unsubS = ctx.sub('shared', (v) => { shared = v || {}; if (cur === 4) friends(); });
    if (!m.share && unsubS) { unsubS(); unsubS = null; shared = {}; }
    if (cur === 4) friends();
  });
  function quiz() {
    W.quiz = W.quiz || {};
    const list = [...QUIZ, ...Object.entries(cases).map(([id, c]) => ({ id, ...c }))];
    const done = list.filter((q) => W.quiz[q.id]);
    const right = done.filter((q) => W.quiz[q.id] === q.ans).length;
    area.replaceChildren(h('div', { class: 'stats' }, stat(`${right} / ${list.length}`, '맞힌 문제'), stat(done.length, '푼 문제')),
      h('div', { class: 'stack' }, list.map((q) => {
        const mine = W.quiz[q.id];
        return h('div', { class: 'panel' }, h('div', { class: 'muted small', text: QUIZ_AX[q.ax] }), h('h3', { style: 'margin:4px 0 10px', text: q.name }),
          h('div', { class: 'row' }, Object.entries(AXES[q.ax].opts).filter(([k]) => k !== 'none').map(([k, [nm]]) => h('button', { type: 'button', class: 'btn' + (mine === k ? (k === q.ans ? ' primary' : ' danger') : ''), disabled: !!mine, text: nm, onclick: () => { W.quiz[q.id] = k; save(); quiz(); } }))),
          mine ? h('p', { class: `notice ${mine === q.ans ? 'ok' : 'bad'}`, style: 'margin:10px 0 0', text: `${mine === q.ans ? '정답이에요!' : `아쉬워요. 정답은 ${label(q.ax, q.ans)}.`} ${q.why || ''}` }) : null);
      })),
      h('div', { class: 'row', style: 'margin-top:12px' }, h('span', { class: 'sp' }), h('button', { class: 'btn small', type: 'button', text: '다시 풀기', onclick: () => { W.quiz = {}; save(); quiz(); } })),
      h('p', { class: 'src', text: '정답 근거: ' + SRC }));
  }
  function friends() {
    if (!ctx.meta.share) return area.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '선생님이 ‘친구 지도 둘러보기’를 열면 친구들의 지도를 익명으로 볼 수 있어요.' })));
    const list = Object.entries(shared).filter(([u]) => u !== ctx.uid).map(([u, v]) => [u, parse(v)]).filter(([, v]) => v?.groups?.length);
    area.replaceChildren(list.length ? h('div', { class: 'grid2' }, list.map(([u, v]) => h('div', { class: 'panel' }, h('h3', { text: nick(u, ctx.room) }), mapSvg(v.groups), legend()))) : h('p', { class: 'muted', text: '아직 지도를 만든 친구가 없어요.' }));
  }
  ctx.root.replaceChildren(h('div', { class: 'row' }, h('span', { class: 'sp' }), saveNote), t.bar, area);
  ctx.load(`work/${ctx.uid}`).then((v) => { W = parse(v) || W; W.reflect = W.reflect || {}; t.pick(W.groups.length ? 1 : 0); });

  function s1() {
    const nameIn = h('input', { type: 'text', maxlength: 20, placeholder: '예: 가족, 3반, 밴드부, 학원, 동네 친구들, 게임 길드' });
    const mem = h('select', { 'aria-label': '소속 여부' }, h('option', { value: '1', text: '내가 속한 집단' }), h('option', { value: '0', text: '내가 속하지 않은 집단' }));
    const list = h('div', { class: 'stack' });
    const draw = () => list.replaceChildren(...(W.groups.length ? W.groups.map((g, i) => h('div', { class: 'panel row', style: 'padding:12px 14px' },
      h('b', { style: 'flex:1', text: g.name }), h('span', { class: 'tag', text: g.member ? '속한 집단' : '속하지 않은 집단' }),
      h('button', { class: 'btn small danger', type: 'button', text: '삭제', onclick: () => { W.groups.splice(i, 1); draw(); save(); } }))) : [h('p', { class: 'muted', text: '아직 적은 집단이 없어요.' })]));
    const add = (e) => {
      e.preventDefault();
      const n = nameIn.value.trim(); if (!n) return;
      if (W.groups.length >= 15) return toast('15개까지 적을 수 있어요');
      W.groups.push({ id: uid8(), name: n, member: mem.value === '1', contact: '', will: '', feel: mem.value === '1' ? 'in' : 'out', ref: false, org: '', why: '' });
      nameIn.value = ''; draw(); save(); nameIn.focus();
    };
    draw();
    area.replaceChildren(h('div', { class: 'panel' },
      h('h3', { text: '내가 속한 집단을 모두 적어 보세요' }),
      h('p', { class: 'muted', text: '5개 이상 적어 보세요. 내가 속하지 않았지만 신경 쓰이거나 닮고 싶은 집단(예: 좋아하는 프로 구단, 가고 싶은 대학의 동아리)도 적을 수 있어요.' }),
      h('form', { class: 'row', onsubmit: add }, h('div', { style: 'flex:2;min-width:200px' }, nameIn), h('div', { style: 'flex:1;min-width:160px' }, mem), h('button', { class: 'btn primary', type: 'submit', text: '추가' }))),
    h('div', { style: 'margin-top:14px' }, list),
    h('div', { class: 'row', style: 'margin-top:14px' }, h('span', { class: 'sp' }), h('button', { class: 'btn primary', type: 'button', text: '다음: 기준으로 나누기 →', onclick: () => t.pick(1) })));
  }

  function s2() {
    if (!W.groups.length) { area.replaceChildren(h('p', { class: 'notice', text: '먼저 ① 집단 적기에서 집단을 추가해 주세요.' })); return; }
    const done = (g) => (g.member ? g.contact && g.will && g.org : true);
    area.replaceChildren(h('p', { class: 'muted', text: '집단마다 기준을 하나씩 골라요. 헷갈리면 아래 설명을 읽고, 왜 그렇게 골랐는지 한 줄로 적어요.' }),
      h('div', { class: 'stack' }, W.groups.map((g) => {
        const card = h('div', { class: 'panel' });
        const draw = () => {
          const axes = g.member ? AX_ORDER : ['feel'];
          card.replaceChildren(
            h('div', { class: 'row', style: 'margin-bottom:8px' }, h('h3', { style: 'margin:0', text: g.name }), h('span', { class: 'tag', text: g.member ? '속한 집단' : '속하지 않은 집단' }), done(g) ? h('span', { class: 'tag', style: 'background:#e4f5ec;color:#1f7a55', text: '완료' }) : null),
            axes.map((ax) => h('fieldset', { style: 'border:0;padding:0;margin:0 0 10px' },
              h('legend', { class: 'muted small', style: 'font-weight:700;margin-bottom:4px', text: AXES[ax].title }),
              h('div', { class: 'grid2', style: 'gap:6px' }, Object.entries(AXES[ax].opts).filter(([k]) => ax !== 'feel' || (g.member ? k !== 'out' : k !== 'in')).map(([k, [nm, desc]]) => h('label', { class: 'check', style: 'margin:0' },
                h('input', { type: 'radio', name: g.id + ax, checked: g[ax] === k, onchange: () => { g[ax] = k; save(); draw(); } }),
                h('span', {}, h('b', { text: nm }), h('div', { class: 'muted small', text: desc }))))))),
            h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: g.ref, onchange: (e) => { g.ref = e.target.checked; save(); } }),
              h('span', {}, h('b', { text: '준거 집단이에요' }), h('div', { class: 'muted small', text: '내 행동과 판단의 기준으로 삼는 집단 (속해 있지 않아도 될 수 있어요)' }))),
            h('input', { type: 'text', maxlength: 120, value: g.why, placeholder: '왜 그렇게 나눴나요? (예: 매일 만나고 고민도 다 털어놓는 사이라서 1차 집단)', oninput: (e) => { g.why = e.target.value; save(); } }));
        };
        draw();
        return card;
      })),
      h('div', { class: 'row', style: 'margin-top:14px' }, h('span', { class: 'sp' }), h('button', { class: 'btn primary', type: 'button', text: '다음: 나의 집단 지도 →', onclick: () => t.pick(2) })));
  }

  function s3() {
    const R = W.reflect;
    const ta = (k, ph) => h('textarea', { maxlength: 500, placeholder: ph, oninput: (e) => { R[k] = e.target.value; save(); } }, R[k] || '');
    const counts = (ax) => Object.entries(AXES[ax].opts).map(([k, [nm]]) => `${nm} ${W.groups.filter((g) => g.member && g[ax] === k).length}`).join(' · ');
    area.replaceChildren(
      h('div', { class: 'panel' }, h('div', { class: 'row' }, h('h3', { style: 'margin:0', text: `${ctx.name}의 집단 지도` }), h('span', { class: 'sp' }),
        h('button', { class: 'btn small no-print', type: 'button', text: '그림으로 저장', onclick: () => download(`${ctx.name}-집단지도.svg`, mapSvg(W.groups, 900).outerHTML.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml') }),
        h('button', { class: 'btn small no-print', type: 'button', text: '인쇄', onclick: () => window.print() })), mapSvg(W.groups), legend(),
        h('p', { class: 'muted small', style: 'margin:10px 0 0', text: `${counts('contact')} | ${counts('will')} | ${counts('org')}` })),
      h('div', { class: 'panel' }, h('h3', { text: '생각해 보기' }),
        h('label', { class: 'field' }, h('span', { text: '나의 준거 집단은 무엇이고, 내 행동에 어떤 영향을 주나요? 준거 집단과 소속 집단이 다르다면 어떤 마음이 드나요?' }), ta('ref', '예: 프로 게이머 팀을 보며 연습 시간을 정한다. 내가 속한 동아리와 달라서 아쉬울 때가 있다.')),
        h('label', { class: 'field' }, h('span', { text: '내 삶에 영향을 준 자발적 결사체나 내집단이 있다면 소개해 보세요.' }), ta('vol', '예: 봉사 동아리에 들어가서 지역 문제에 관심이 생겼다.')),
        h('label', { class: 'field' }, h('span', { text: '내집단 의식이 너무 강해서 외집단을 배척한 경험을 보거나 겪은 적이 있나요?' }), ta('out', '예: 반 대항 경기 뒤에 다른 반 친구를 놀린 일'))));
  }
  function concepts() { area.replaceChildren(conceptPanel()); }
}

function conceptPanel() {
  return h('div', { class: 'stack' }, AX_ORDER.map((ax) => h('div', { class: 'panel' }, h('h3', { text: AXES[ax].title }),
    Object.values(AXES[ax].opts).filter(([n]) => n !== '둘 다 아님' && n !== '조직이라 보기 어려움').map(([n, d]) => h('p', { style: 'margin:0 0 6px' }, h('b', { text: n + ' ' }), h('span', { class: 'muted', text: d }))))),
  h('div', { class: 'panel' }, h('h3', { text: '준거 집단' }), h('p', { style: 'margin:0', text: '개인이 행동과 판단의 기준으로 삼는 집단이에요. 속해 있는 집단일 수도, 아닐 수도 있어요. 준거 집단과 소속 집단이 다르면 소속 집단에 불만이나 상대적 박탈감을 느낄 수 있어요.' })),
  h('p', { class: 'src', text: '출처: ' + SRC }));
}

/* ---------- 선생님 ---------- */
function teacherView(ctx) {
  let works = {};
  const statsBox = h('div', { class: 'stats' });
  const area = h('div');
  const t = tabs(['🧮 반 전체 분류 결과', '🫧 우리 반 합친 지도', '🗺️ 학생별 지도', '🎯 퀴즈 결과·사례 카드', '📖 개념 정리'], (i) => { cur = i; draw(); });
  let cur = 0, cases = {};
  ctx.sub('content/cases', (v) => { cases = v || {}; if (cur === 3) draw(); });
  ctx.root.replaceChildren(h('h2', { style: 'font-size:22px;margin-bottom:12px', text: '우리 반 집단 지도' }), statsBox, t.bar, area);
  ctx.sub('work', (v) => { works = Object.fromEntries(Object.entries(v || {}).map(([k, x]) => [k, parse(x)]).filter(([, x]) => x)); draw(); });
  ctx.onMembers(() => draw());

  function aggregate() {
    const map = new Map();
    for (const [uid, w] of Object.entries(works)) for (const g of w.groups || []) {
      const k = norm(g.name); if (!k) continue;
      if (!map.has(k)) map.set(k, { name: g.name, people: [], names: new Map() });
      const e = map.get(k); e.people.push({ uid, g }); e.names.set(g.name, (e.names.get(g.name) || 0) + 1);
    }
    return [...map.values()].map((e) => ({ ...e, name: [...e.names.entries()].sort((a, b) => b[1] - a[1])[0][0] })).sort((a, b) => b.people.length - a.people.length);
  }
  function split(e, ax) {
    const ppl = e.people.filter((p) => p.g.member && p.g[ax]);
    const c = {}; ppl.forEach((p) => { c[p.g[ax]] = (c[p.g[ax]] || 0) + 1; });
    const arr = Object.entries(c).sort((a, b) => b[1] - a[1]);
    return { n: ppl.length, arr, top: arr[0] ? arr[0][1] / ppl.length : 1 };
  }
  function draw() {
    const ws = Object.values(works);
    const all = ws.flatMap((w) => w.groups || []);
    statsBox.replaceChildren(stat(ws.length, '지도를 만든 학생'), stat(all.length, '적은 집단 수'), stat(ws.length ? (all.length / ws.length).toFixed(1) : 0, '1인당 평균'), stat(all.filter((g) => g.ref).length, '준거 집단 표시'));
    if (cur === 4) return area.replaceChildren(conceptPanel());
    if (cur === 2) return students();
    if (cur === 1) return classMap();
    if (cur === 3) return quizResults();
    const ag = aggregate();
    if (!ag.length) return area.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '학생들이 집단을 적으면 여기에 모여요.' })));
    const disputed = ag.filter((e) => e.people.length >= 2 && ['contact', 'will', 'org'].some((ax) => { const s = split(e, ax); return s.n >= 2 && s.top <= 0.7; }));
    const table = h('table', { class: 't' }, h('thead', {}, h('tr', {}, h('th', { text: '집단' }), h('th', { text: '적은 학생' }), ['contact', 'will', 'org'].map((ax) => h('th', { text: AXES[ax].title })), h('th', { text: '준거 집단' }))),
      h('tbody', {}, ag.slice(0, 30).map((e) => h('tr', {},
        h('td', {}, h('b', { text: e.name })), h('td', { text: `${e.people.length}명` }),
        ['contact', 'will', 'org'].map((ax) => { const s = split(e, ax); return h('td', { style: s.n >= 2 && s.top <= 0.7 ? 'background:#fff4d6' : '' }, s.arr.map(([k, n]) => h('div', { class: 'small', text: `${label(ax, k)} ${n}` }))); }),
        h('td', { text: `${e.people.filter((p) => p.g.ref).length}명` })))));
    const pres = () => present('우리 반이 가장 많이 적은 집단', h('div', { style: 'max-width:1000px;margin:0 auto' }, bars(ag.slice(0, 10).map((e) => ({ label: e.name, n: e.people.length })), { total: ws.length })));
    area.replaceChildren(
      h('div', { class: 'row no-print', style: 'margin-bottom:10px' }, h('button', { class: 'btn small', type: 'button', text: '발표 모드: 많이 적은 집단', onclick: pres }), h('button', { class: 'btn small', type: 'button', text: 'CSV 내려받기', onclick: exportCsv })),
      disputed.length ? h('div', { class: 'panel', style: 'border:2px solid #ffdf82' }, h('h3', { text: '💬 의견이 갈린 집단 (토의 거리)' }),
        h('p', { class: 'muted small', text: '같은 집단을 학생마다 다르게 분류했어요. 학생들이 적은 이유를 비교하며 기준을 다시 짚어 보세요.' }),
        disputed.slice(0, 6).map((e) => h('div', { style: 'margin-bottom:12px' }, h('b', { text: e.name }),
          ['contact', 'will', 'org'].map((ax) => { const s = split(e, ax); return s.n >= 2 && s.top <= 0.7 ? h('div', { class: 'small' }, h('span', { class: 'muted', text: AXES[ax].title + ': ' }), s.arr.map(([k, n]) => `${label(ax, k)} ${n}명`).join(' / ')) : null; }),
          h('ul', { class: 'small', style: 'margin:4px 0 0;padding-left:20px' }, e.people.filter((p) => p.g.why).slice(0, 4).map((p) => h('li', { text: `“${p.g.why}”` })))))) : null,
      h('div', { class: 'panel scroll' }, h('h3', { text: '집단별 분류 결과' }), table, h('p', { class: 'muted small', style: 'margin:8px 0 0', text: '이름이 조금 달라도(띄어쓰기, ‘우리’ 등) 같은 집단으로 묶어요. 노란 칸은 의견이 30% 넘게 갈린 곳이에요.' })));
  }
  function classMap() {
    const ag = aggregate().filter((e) => e.people.some((p) => p.g.member));
    if (!ag.length) return area.replaceChildren(h('p', { class: 'muted', text: '학생들이 집단을 적으면 여기에 그려져요.' }));
    const maj = (e, ax) => { const s = split(e, ax); return s.arr[0]?.[0] || ''; };
    const groups = ag.slice(0, 16).map((e) => ({ name: `${e.name} ${e.people.length}`, member: true, contact: maj(e, 'contact'), will: maj(e, 'will'), feel: 'in', ref: e.people.filter((p) => p.g.ref).length * 2 >= e.people.length }));
    const refs = aggregate().map((e) => ({ label: e.name, n: e.people.filter((p) => p.g.ref).length })).filter((r) => r.n).sort((a, b) => b.n - a.n).slice(0, 8);
    const body = () => h('div', {}, mapSvg(groups, 900), legend(), h('p', { class: 'muted small', text: '반 학생들이 가장 많이 고른 분류 자리에 놓았어요. 이름 옆 숫자는 그 집단을 적은 학생 수예요. (많이 나온 16개)' }));
    area.replaceChildren(h('div', { class: 'row no-print', style: 'margin-bottom:10px' }, h('button', { class: 'btn small', type: 'button', text: '발표 모드', onclick: () => present('우리 반 합친 집단 지도', h('div', { style: 'max-width:1100px;margin:0 auto' }, body())) })),
      h('div', { class: 'panel' }, body()),
      refs.length ? h('div', { class: 'panel' }, h('h3', { text: '⭐ 준거 집단으로 많이 고른 집단' }), bars(refs, { total: Object.keys(works).length })) : null);
  }
  function quizResults() {
    const list = [...QUIZ, ...Object.entries(cases).map(([id, c]) => ({ id, ...c, custom: true }))];
    const ws = Object.values(works).filter((w) => w.quiz && Object.keys(w.quiz).length);
    const nm = h('input', { type: 'text', maxlength: 30, placeholder: '사례 (예: 학급 단체 대화방)' });
    const ax = h('select', { style: 'width:auto' }, Object.entries(QUIZ_AX).map(([k, v]) => h('option', { value: k, text: v })));
    const ans = h('select', { style: 'width:auto' });
    const fill = () => ans.replaceChildren(...Object.entries(AXES[ax.value].opts).filter(([k]) => k !== 'none').map(([k, [n]]) => h('option', { value: k, text: '정답: ' + n })));
    ax.onchange = fill; fill();
    const why = h('input', { type: 'text', maxlength: 120, placeholder: '해설 (학생이 답한 뒤 보여요)' });
    area.replaceChildren(
      h('div', { class: 'panel' }, h('h3', { text: '문제별 정답률' }), ws.length ? bars(list.map((q) => { const tried = ws.filter((w) => w.quiz[q.id]); return { label: `${q.name} (${AXES[q.ax].title})`, n: tried.filter((w) => w.quiz[q.id] === q.ans).length }; }), { total: ws.length }) : h('p', { class: 'muted', text: '아직 퀴즈를 푼 학생이 없어요.' })),
      h('form', { class: 'panel', onsubmit: async (e) => { e.preventDefault(); if (!nm.value.trim()) return; await set(ref(ctx.db, `${ctx.base}/content/cases/${uid8()}`), { name: nm.value.trim(), ax: ax.value, ans: ans.value, why: why.value.trim() }); nm.value = why.value = ''; toast('사례 카드를 넣었어요'); } },
        h('h3', { text: '사례 카드 추가' }), h('p', { class: 'muted small', style: 'margin-top:-4px', text: '교과서 예시 10개 뒤에 선생님이 만든 카드가 붙어요. 정답이 분명한 사례만 넣어 주세요.' }),
        h('div', { class: 'row' }, h('div', { style: 'flex:1;min-width:180px' }, nm), ax, ans), h('div', { class: 'row', style: 'margin-top:8px' }, h('div', { style: 'flex:1' }, why), h('button', { class: 'btn primary', type: 'submit', text: '추가' })),
        Object.entries(cases).length ? h('ul', { style: 'margin:12px 0 0;padding-left:20px' }, Object.entries(cases).map(([id, c]) => h('li', {}, `${c.name} → ${label(c.ax, c.ans)} `, h('button', { class: 'btn small danger', type: 'button', text: '삭제', onclick: () => remove(ref(ctx.db, `${ctx.base}/content/cases/${id}`)) })))) : null));
  }
  ctx.studentSummary = (uid) => works[uid] ? h('div', { style: 'margin-bottom:10px' }, mapSvg(works[uid].groups || [])) : null;
  function students() {
    const ids = Object.keys(works).sort((a, b) => ctx.name(a).localeCompare(ctx.name(b), 'ko'));
    if (!ids.length) return area.replaceChildren(h('p', { class: 'muted', text: '아직 지도를 만든 학생이 없어요.' }));
    area.replaceChildren(h('div', { class: 'grid2' }, ids.map((uid) => {
      const w = works[uid];
      return h('div', { class: 'panel' }, h('div', { class: 'row' }, h('h3', { style: 'margin:0', text: ctx.name(uid) }), h('span', { class: 'muted small', text: `${w.groups.length}개` }), h('span', { class: 'sp' }),
        h('button', { class: 'btn small', type: 'button', text: '크게', onclick: () => present(ctx.name(uid) + '의 집단 지도', h('div', { style: 'max-width:900px;margin:0 auto' }, mapSvg(w.groups), legend())) })),
        mapSvg(w.groups), legend(),
        w.reflect?.ref ? h('p', { class: 'small', style: 'margin:8px 0 0' }, h('b', { text: '준거 집단: ' }), w.reflect.ref) : null,
        w.reflect?.vol ? h('p', { class: 'small', style: 'margin:4px 0 0' }, h('b', { text: '영향을 준 집단: ' }), w.reflect.vol) : null,
        w.reflect?.out ? h('p', { class: 'small', style: 'margin:4px 0 0' }, h('b', { text: '외집단 경험: ' }), w.reflect.out) : null);
    })));
  }
  function exportCsv() {
    const rows = [['학생', '집단', '소속', '접촉 방식', '결합 의지', '소속감', '사회 조직', '준거 집단', '이유']];
    for (const [uid, w] of Object.entries(works)) for (const g of w.groups || []) rows.push([ctx.name(uid), g.name, g.member ? '속함' : '속하지 않음', label('contact', g.contact), label('will', g.will), label('feel', g.feel), label('org', g.org), g.ref ? 'O' : '', g.why]);
    download(`집단지도-${ctx.room}.csv`, csv(rows));
  }
}
