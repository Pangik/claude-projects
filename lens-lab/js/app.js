// 관점 렌즈 연구소 — 기능론·갈등론·상징적 상호 작용론과 거시·미시 관점으로 교과서 곳곳의 사례를 나누고 비교·연결하며 복습한다.
import { h, toast, bars, stat, present, tabs, uid8, parse, pack, csv, download, nick, ref, set, remove, update, onValue, serverTimestamp } from './core.js';
import { LENS, LK, SCALE, SCALE_WHY, TOPICS, UNITS, CASES, PROMPTS, LINKS, BOARD, SRC, scaleOf } from './data.js';

const jit = (id) => { let x = 0; for (const ch of id) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return (x % 5 - 2) * 13; };
const pj = (s) => { try { return JSON.parse(s); } catch { return null; } };
const lensTag = (l, extra = '') => l && LENS[l] ? h('span', { class: 'ltag ' + extra, style: `--c:${LENS[l].color};--cs:${LENS[l].soft}` }, LENS[l].ic + ' ' + LENS[l].name) : h('span', { class: 'ltag', text: '미정' });
const scaleTag = (s) => s && SCALE[s] ? h('span', { class: 'stag', text: `${SCALE[s].ic} ${SCALE[s].short}` }) : null;
const pageTag = (p) => p ? h('span', { class: 'ptag', text: `교과서 ${p}쪽` }) : null;
const allCases = (custom) => [...CASES, ...Object.entries(custom || {}).map(([id, c]) => ({ id, ...c, custom: true }))];
const allPrompts = (custom) => [...PROMPTS, ...Object.entries(custom || {}).map(([id, c]) => ({ id, ic: '📝', ...c, custom: true }))];
const caseById = (id, custom) => allCases(custom).find((c) => c.id === id);
function stackBar(counts, total) {
  const T = total ?? LK.reduce((t, k) => t + (counts[k] || 0), 0);
  return h('div', {},
    h('div', { class: 'stack-bar', role: 'img', 'aria-label': LK.map((k) => `${LENS[k].name} ${counts[k] || 0}명`).join(', ') },
      LK.map((k) => (counts[k] ? h('span', { style: `width:${(counts[k] / (T || 1)) * 100}%;background:${LENS[k].color}`, title: `${LENS[k].name} ${counts[k]}` }) : null))),
    h('div', { class: 'legend' }, LK.map((k) => h('span', {}, h('i', { style: `background:${LENS[k].color}` }), `${LENS[k].short} ${counts[k] || 0}`))));
}
function lensCards() {
  return h('div', { class: 'lens-grid' }, LK.map((k) => {
    const L = LENS[k];
    return h('div', { class: 'lens-card', style: `--c:${L.color};--cs:${L.soft}` },
      h('div', { class: 'lens-head' }, h('span', { class: 'lens-ic', text: L.ic }), h('div', {}, h('b', { text: L.name }), h('div', { class: 'small', text: `${SCALE[L.scale].ic} ${SCALE[L.scale].name} · ${L.person}` }))),
      h('p', { class: 'lens-key', text: L.key }),
      h('div', { class: 'small muted', text: '이렇게 질문해요' }), h('ul', {}, L.look.map((x) => h('li', { text: x }))),
      h('div', { class: 'chips' }, L.words.map((w) => h('span', { class: 'chip', text: w }))),
      h('p', { class: 'small' }, h('b', { text: '장점 ' }), L.good), h('p', { class: 'small' }, h('b', { text: '한계 ' }), L.limit));
  }));
}
function conceptPanel() {
  return h('div', { class: 'stack' },
    h('div', { class: 'grid2' }, Object.entries(SCALE).map(([k, s]) => h('div', { class: 'panel scale-card' }, h('div', { class: 'big-ic', text: s.ic }), h('h3', { text: s.name }), h('p', { style: 'margin:0', text: s.desc })))),
    lensCards(),
    h('div', { class: 'panel' }, h('h3', { text: '왜 기능론·갈등론은 거시, 상징적 상호 작용론은 미시일까?' }), h('p', { style: 'margin:0', text: SCALE_WHY })),
    h('div', { class: 'panel' }, h('h3', { text: '한 관점만 옳을까?' }), h('p', { style: 'margin:0', text: '세 관점은 저마다 장점과 한계가 있어서 어느 하나만 옳다고 할 수 없어요. 한쪽에 치우치기보다 각 관점이 말하는 원인과 의미를 두루 살피며 서로 보완하는 시각으로 보는 것이 필요해요.' })),
    h('p', { class: 'src', text: '출처: ' + SRC }));
}

function heroArt() {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (t, a = {}, txt) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (txt != null) e.textContent = txt; return e; };
  const svg = el('svg', { viewBox: '0 0 420 380', style: 'width:100%;height:auto;display:block' });
  const C = [[150, 150, 'F'], [270, 150, 'C'], [210, 250, 'S']];
  for (const [x, y, k] of C) svg.append(el('circle', { cx: x, cy: y, r: 105, fill: LENS[k].color, 'fill-opacity': 0.22, stroke: LENS[k].color, 'stroke-width': 3 }));
  const T = [[118, 120, 'F'], [302, 120, 'C'], [210, 305, 'S']];
  for (const [x, y, k] of T) { svg.append(el('text', { x, y, 'text-anchor': 'middle', 'font-size': 30 }, LENS[k].ic)); svg.append(el('text', { x, y: y + 30, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 800, fill: LENS[k].color }, LENS[k].short)); }
  svg.append(el('text', { x: 210, y: 190, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800, fill: '#1b1b2f' }, '같은 사회현상'));
  svg.append(el('text', { x: 210, y: 210, 'text-anchor': 'middle', 'font-size': 13, fill: '#55556a' }, '다른 렌즈'));
  svg.append(el('text', { x: 20, y: 30, 'font-size': 15, 'font-weight': 700, fill: '#55556a' }, '🔭 거시'));
  svg.append(el('text', { x: 400, y: 368, 'text-anchor': 'end', 'font-size': 15, 'font-weight': 700, fill: '#55556a' }, '미시 🔬'));
  return svg;
}

export const app = {
  key: 'lens',
  headline: '같은 현상,<br><em>세 개의 렌즈</em>로 보기',
  lead: '학교, 가족, 스포츠, 아르바이트, 사회 불평등까지. 교과서 곳곳에 나온 사례를 기능론·갈등론·상징적 상호 작용론으로 나누고, 거시·미시 관점까지 함께 짚으며 복습해요. 직접 찾은 사례로 친구들과 관점 투표도 해요.',
  footer: '고등학교 「사회와 문화」(박윤경 외) 사회현상을 바라보는 관점(14~17쪽)·사회화(64~68쪽)·사회 불평등(163~164쪽) 종합 복습용 · 학생은 로그인 없이 방 코드로 참여해요',
  teacherPoints: [['🎯', '교과서 사례 35개를 학생이 직접 분류하고 바로 해설을 봐요'], ['⚡', '실시간 렌즈 퀴즈로 반 전체가 동시에 답하고 분포를 함께 봐요'], ['🔥', '자주 헷갈린 사례와 의견이 갈린 사례를 자동으로 모아 줘요']],
  listHint: '방 하나가 한 반이에요. 학생이 분류·해석·사례 사냥을 하면 반 전체 결과가 모여요.',
  defaults: { share: false, hunt: true },
  toggles: [
    { key: 'hunt', label: '사례 사냥 올리기 열기', hint: '끄면 새 사례를 올리지 못하고 투표만 할 수 있어요' },
    { key: 'share', label: '친구 해석·좌표판 보기 열기', hint: '켜면 학생들이 서로의 ‘세 렌즈’ 해석과 좌표판을 익명으로 볼 수 있어요' },
  ],
  features: [
    ['🎯', '사례 분류 게임', '교과서 사례 카드를 세 관점 칸으로 끌어다 놓고 🔭거시·🔬미시도 골라요. 바로 해설과 쪽수가 나와요.'],
    ['🔍', '한 사례, 세 렌즈', '하나의 현상을 세 관점에서 한 줄씩 해석하고, 교과서 속 해석·친구 해석과 비교해요.'],
    ['🕵️', '사례 사냥', '뉴스나 생활에서 찾은 사례를 올리면 친구들이 어느 관점인지 투표해요. 의견이 갈리면 토론거리가 돼요.'],
    ['🗺️', '주제 연결 지도', '세 관점이 학교·가족·스포츠·불평등 등 여러 주제에 어떻게 이어지는지 한눈에 봐요. 일탈 이론·대중문화 관점과의 닮은꼴도 찾아요.'],
    ['📐', '거시-미시 좌표판', '사례를 관점 줄과 거시↔미시 축 위에 직접 놓아 위치를 정해요.'],
    ['⚡', '실시간 렌즈 퀴즈', '선생님이 낸 사례에 반 전체가 동시에 답하고 결과를 함께 봐요.'],
    ['🔥', '헷갈린 사례 모음', '반 학생들이 자주 틀린 사례와 어떤 관점과 헷갈렸는지 선생님 화면에 모여요.'],
    ['✉️', '개별 피드백', '선생님이 학생 이름을 눌러 그 학생에게만 보이는 피드백을 보내요.'],
  ],
  art: heroArt,
  teacher: teacherView,
  student: studentView,
};

/* ================= 학생 ================= */
function studentView(ctx) {
  let W = { sort: {}, lens: {}, board: {}, link: {} };
  let timer = null;
  const saveNote = h('span', { class: 'muted small' });
  const save = () => {
    clearTimeout(timer); saveNote.textContent = '저장 중…';
    timer = setTimeout(async () => {
      try { await ctx.save(`work/${ctx.uid}`, W); await ctx.save(`shared/${ctx.uid}`, { lens: W.lens, board: W.board }); saveNote.textContent = '자동 저장됨'; } catch { saveNote.textContent = '저장하지 못했어요 (방이 닫혔을 수 있어요)'; }
    }, 600);
  };
  let content = {}, items = {}, votes = {}, shared = {}, review = {};
  const area = h('div');
  let cur = 0;
  const views = [sortGame, threeLens, hunt, linkMap, board, () => area.replaceChildren(conceptPanel())];
  const t = tabs(['🎯 사례 분류', '🔍 세 렌즈', '🕵️ 사례 사냥', '🗺️ 연결 지도', '📐 좌표판', '📖 개념'], (i) => { cur = i; views[i](); });
  const rerender = (...which) => { if (which.includes(cur)) views[cur](); };
  const liveBox = h('div');
  ctx.sub('content', (v) => { content = v || {}; rerender(0, 1, 2, 3); live(); });
  ctx.sub('items', (v) => { items = v || {}; rerender(2, 4); });
  ctx.sub('comments', (v) => { votes = v || {}; rerender(2); });
  ctx.sub('review', (v) => { review = v || {}; live(); });
  let unsubS = null;
  ctx.onMeta((m) => {
    if (m.share && !unsubS) unsubS = ctx.sub('shared', (v) => { shared = v || {}; rerender(1, 4); });
    if (!m.share && unsubS) { unsubS(); unsubS = null; shared = {}; }
    rerender(1, 2, 4);
  });
  ctx.root.replaceChildren(liveBox, h('div', { class: 'row' }, h('span', { class: 'sp' }), saveNote), t.bar, area);
  ctx.load(`work/${ctx.uid}`).then((v) => { const x = parse(v); if (x) W = { sort: {}, lens: {}, board: {}, link: {}, ...x }; views[cur](); });

  /* ---- 실시간 렌즈 퀴즈 ---- */
  let liveAns = {};
  function live() {
    const rid = content.live;
    const R = rid && review[rid];
    if (!R || R.status === 'closed') return liveBox.replaceChildren();
    const card = pj(R.card) || {};
    const mine = liveAns[rid] || {};
    const pick = { l: mine.l || '', s: mine.s || '' };
    const sendBtn = h('button', { class: 'btn primary', type: 'button', text: mine.sent ? '다시 보내기' : '답 보내기' });
    const draw = () => {
      const isReveal = R.status === 'reveal';
      liveBox.replaceChildren(h('div', { class: 'live-card' },
        h('div', { class: 'row' }, h('b', { class: 'live-badge', text: isReveal ? '⚡ 정답 공개' : '⚡ 실시간 렌즈 퀴즈' }), h('span', { class: 'sp' }), pageTag(card.p)),
        h('p', { class: 'live-text', text: card.text || '' }),
        isReveal
          ? h('div', {}, h('div', { class: 'row' }, '정답: ', lensTag(card.a), scaleTag(scaleOf(card.a))), card.why ? h('p', { class: 'small', style: 'margin:8px 0 0', text: card.why }) : null,
            mine.sent ? h('p', { class: `notice ${mine.l === card.a ? 'ok' : 'bad'}`, text: mine.l === card.a ? '맞혔어요! 🎉' : `내 답: ${LENS[mine.l]?.name || '-'}` }) : null)
          : h('div', {},
            h('div', { class: 'lens-btns' }, LK.map((k) => h('button', { type: 'button', class: 'lbtn' + (pick.l === k ? ' on' : ''), style: `--c:${LENS[k].color};--cs:${LENS[k].soft}`, onclick: () => { pick.l = k; draw(); } }, h('span', { text: LENS[k].ic }), LENS[k].short))),
            h('div', { class: 'scale-btns' }, Object.entries(SCALE).map(([k, s]) => h('button', { type: 'button', class: 'sbtn' + (pick.s === k ? ' on' : ''), onclick: () => { pick.s = k; draw(); } }, `${s.ic} ${s.name}`))),
            h('div', { class: 'row', style: 'margin-top:10px' }, mine.sent ? h('span', { class: 'muted small', text: '보냈어요. 선생님이 정답을 공개할 때까지 바꿀 수 있어요.' }) : null, h('span', { class: 'sp' }), sendBtn))));
    };
    sendBtn.onclick = async () => {
      if (!pick.l || !pick.s) return toast('관점과 거시·미시를 모두 골라 주세요');
      try { await set(ref(ctx.db, `${ctx.base}/responses/${rid}/${ctx.uid}`), pack({ l: pick.l, s: pick.s })); liveAns[rid] = { ...pick, sent: true }; toast('보냈어요'); live(); } catch { toast('보내지 못했어요 (마감됐을 수 있어요)'); }
    };
    if (!liveAns[rid]) ctx.load(`responses/${rid}/${ctx.uid}`).then((v) => { const x = parse(v); if (x) { liveAns[rid] = { ...x, sent: true }; live(); } else liveAns[rid] = {}; });
    draw();
  }

  /* ---- 1. 사례 분류 게임 ---- */
  let filter = 'all', idx = 0;
  function sortGame() {
    const list = allCases(content.cards).filter((c) => filter === 'all' || (filter === 'wrong' ? W.sort[c.id] && !W.sort[c.id].ok : filter === 'todo' ? !W.sort[c.id] : c.u === filter));
    const total = allCases(content.cards);
    const done = total.filter((c) => W.sort[c.id]);
    const right = done.filter((c) => W.sort[c.id].ok).length;
    const fsel = h('select', { 'aria-label': '사례 고르기', style: 'width:auto', onchange: (e) => { filter = e.target.value; idx = 0; sortGame(); } },
      [['all', '전체 사례'], ['todo', '아직 안 푼 사례'], ['wrong', '틀린 사례만 다시'], ...Object.entries(UNITS), ['custom', '선생님이 낸 사례']].map(([v, n]) => h('option', { value: v, text: n, selected: filter === v })));
    if (filter === 'custom') list.splice(0, list.length, ...total.filter((c) => c.custom));
    idx = Math.min(idx, Math.max(0, list.length - 1));
    const c = list[idx];
    const top = h('div', { class: 'stats' }, stat(`${right} / ${total.length}`, '관점까지 맞힘'), stat(done.filter((x) => W.sort[x.id].sok).length, '거시·미시 맞힘'), stat(`${done.length}`, '푼 카드'));
    if (!c) return area.replaceChildren(top, h('div', { class: 'row' }, fsel), h('div', { class: 'panel', style: 'margin-top:12px' }, h('p', { class: 'muted', style: 'margin:0', text: filter === 'wrong' ? '틀린 사례가 없어요. 멋져요! 👏' : '이 조건에 맞는 사례가 없어요.' })));
    const res = W.sort[c.id];
    const pick = { l: res?.l || '', s: res?.s || '' };
    const card = h('div', { class: 'case-card', draggable: res ? 'false' : 'true' },
      h('div', { class: 'row small' }, h('span', { class: 'muted', text: c.custom ? '선생님이 낸 사례' : UNITS[c.u] }), TOPICS[c.t] ? h('span', { class: 'tag', text: TOPICS[c.t].ic + ' ' + TOPICS[c.t].name }) : null, h('span', { class: 'sp' }), pageTag(c.p)),
      h('p', { class: 'case-text', text: c.text }),
      res ? null : h('p', { class: 'muted small', style: 'margin:0', text: '👇 카드를 알맞은 렌즈 칸으로 끌어 놓거나, 칸을 눌러 고르세요.' }));
    card.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', c.id); card.classList.add('dragging'); });
    card.addEventListener('dragend', () => card.classList.remove('dragging'));
    const zones = h('div', { class: 'zones' }, LK.map((k) => {
      const z = h('button', { type: 'button', class: 'zone' + (pick.l === k ? ' on' : '') + (res ? (k === c.a ? ' right' : pick.l === k ? ' wrong' : '') : ''), style: `--c:${LENS[k].color};--cs:${LENS[k].soft}`, disabled: !!res },
        h('span', { class: 'zone-ic', text: LENS[k].ic }), h('b', { text: LENS[k].name }), h('span', { class: 'small', text: LENS[k].words.slice(0, 3).join(' · ') }));
      z.onclick = () => { pick.l = k; zones.querySelectorAll('.zone').forEach((x, j) => x.classList.toggle('on', LK[j] === k)); };
      z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('over'); });
      z.addEventListener('dragleave', () => z.classList.remove('over'));
      z.addEventListener('drop', (e) => { e.preventDefault(); z.classList.remove('over'); z.onclick(); });
      return z;
    }));
    const scales = h('div', { class: 'scale-btns' }, Object.entries(SCALE).map(([k, s]) => {
      const b = h('button', { type: 'button', class: 'sbtn' + (pick.s === k ? ' on' : '') + (res ? (k === scaleOf(c.a) ? ' right' : pick.s === k ? ' wrong' : '') : ''), disabled: !!res, title: s.desc }, `${s.ic} ${s.name}`);
      b.onclick = () => { pick.s = k; scales.querySelectorAll('.sbtn').forEach((x) => x.classList.toggle('on', x === b)); };
      return b;
    }));
    const check = () => {
      if (!pick.l) return toast('어느 렌즈인지 골라 주세요');
      if (!pick.s) return toast('🔭 거시인지 🔬 미시인지도 골라 주세요');
      W.sort[c.id] = { l: pick.l, s: pick.s, ok: pick.l === c.a, sok: pick.s === scaleOf(c.a), at: Date.now() };
      save(); sortGame();
    };
    area.replaceChildren(top,
      h('div', { class: 'row' }, fsel, h('span', { class: 'sp' }), h('span', { class: 'muted small', text: `${idx + 1} / ${list.length}` }),
        h('button', { class: 'btn small', type: 'button', text: '← 이전', disabled: idx === 0, onclick: () => { idx--; sortGame(); } }),
        h('button', { class: 'btn small', type: 'button', text: '다음 →', disabled: idx >= list.length - 1, onclick: () => { idx++; sortGame(); } })),
      h('div', { class: 'progress' }, h('span', { style: `width:${(done.length / total.length) * 100}%` })),
      card,
      h('h4', { class: 'q-label', text: '① 어느 렌즈로 본 걸까?' }), zones,
      h('h4', { class: 'q-label', text: '② 거시적 관점일까, 미시적 관점일까?' }), scales,
      res
        ? h('div', { class: `feedback ${res.ok && res.sok ? 'ok' : 'bad'}` },
          h('b', { text: res.ok && res.sok ? '정답이에요! 🎉' : res.ok ? '관점은 맞았어요. 거시·미시를 다시 봐요.' : '아쉬워요.' }),
          h('div', { class: 'row', style: 'margin:6px 0' }, '교과서 기준: ', lensTag(c.a), scaleTag(scaleOf(c.a)), pageTag(c.p)),
          h('p', { style: 'margin:0', text: c.why || '' }),
          !res.sok ? h('p', { class: 'small', style: 'margin:6px 0 0', text: `${LENS[c.a].name}은(는) ${SCALE[scaleOf(c.a)].name}이에요. ${SCALE[scaleOf(c.a)].desc}` }) : null,
          h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { class: 'btn small', type: 'button', text: '이 카드 다시 풀기', onclick: () => { delete W.sort[c.id]; save(); sortGame(); } }), h('span', { class: 'sp' }),
            idx < list.length - 1 ? h('button', { class: 'btn primary', type: 'button', text: '다음 카드 →', onclick: () => { idx++; sortGame(); } }) : null))
        : h('div', { class: 'row', style: 'margin-top:14px' }, h('span', { class: 'sp' }), h('button', { class: 'btn primary big-inline', type: 'button', text: '확인하기', onclick: check })),
      h('div', { class: 'row', style: 'margin-top:18px' }, h('span', { class: 'sp' }), h('button', { class: 'btn small', type: 'button', text: '전체 다시 풀기', onclick: () => { if (confirm('분류 기록을 모두 지우고 처음부터 풀까요?')) { W.sort = {}; idx = 0; save(); sortGame(); } } })),
      h('p', { class: 'src', text: '정답 근거: ' + SRC }));
  }

  /* ---- 2. 한 사례, 세 렌즈 ---- */
  let pid = null;
  function threeLens() {
    const list = allPrompts(content.topics);
    pid = pid && list.find((p) => p.id === pid) ? pid : (content.focus && list.find((p) => p.id === content.focus) ? content.focus : list[0].id);
    const P = list.find((p) => p.id === pid);
    const A = W.lens[pid] || (W.lens[pid] = { F: '', C: '', S: '', best: '' });
    const chooser = h('div', { class: 'prompt-pills' }, list.map((p) => h('button', { type: 'button', class: 'ppill' + (p.id === pid ? ' on' : '') + (W.lens[p.id]?.done ? ' done' : ''), onclick: () => { pid = p.id; threeLens(); } }, `${p.ic} ${p.title}`, W.lens[p.id]?.done ? ' ✓' : '', content.focus === p.id ? ' 📌' : '')));
    const box = (k) => h('label', { class: 'lens-write', style: `--c:${LENS[k].color};--cs:${LENS[k].soft}` },
      h('span', { class: 'lw-head' }, h('span', { text: LENS[k].ic }), h('b', { text: LENS[k].name + '의 렌즈로 보면' }), h('small', { text: LENS[k].look[0] })),
      h('textarea', { maxlength: 300, placeholder: `${LENS[k].words.slice(0, 4).join(', ')} 같은 말을 떠올려 보세요`, oninput: (e) => { A[k] = e.target.value; save(); } }, A[k] || ''));
    const model = P.model ? h('div', { class: 'panel' }, h('h3', { text: '📘 교과서 속 해석' }),
      LK.filter((k) => P.model[k]).map((k) => { const c = caseById(P.model[k]); return h('div', { class: 'model-row', style: `--c:${LENS[k].color}` }, lensTag(k), h('p', { style: 'margin:4px 0 0', text: c?.text || '' })); }),
      LK.some((k) => !P.model[k]) ? h('p', { class: 'muted small', text: `교과서는 이 주제를 ${LK.filter((k) => P.model[k]).map((k) => LENS[k].name).join('과 ')}으로만 보여 줘요. 나머지 렌즈 해석은 내가 새로 만든 거예요!` }) : null,
      h('p', { class: 'src', text: `교과서 ${P.p}쪽 내용을 편집해 정리` })) : h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: P.custom ? '선생님이 낸 주제예요. 친구 해석과 비교해 보세요.' : `교과서 ${P.p}쪽이 던진 질문이에요. 정해진 답이 없으니 친구 해석과 비교해 보세요.` }));
    const friends = () => {
      if (!ctx.meta.share) return h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '선생님이 ‘친구 해석 보기’를 열면 친구들의 해석을 익명으로 볼 수 있어요.' }));
      const arr = Object.entries(shared).filter(([u]) => u !== ctx.uid).map(([u, v]) => [u, parse(v)?.lens?.[pid]]).filter(([, x]) => x && x.done);
      const bestC = {}; arr.forEach(([, x]) => { if (x.best) bestC[x.best] = (bestC[x.best] || 0) + 1; });
      return h('div', { class: 'panel' }, h('h3', { text: `👀 친구들의 해석 ${arr.length}개` }),
        arr.length ? h('div', {}, h('div', { class: 'muted small', text: '가장 설득력 있다고 고른 렌즈' }), stackBar(bestC)) : null,
        arr.length ? h('div', { class: 'friend-grid' }, arr.slice(0, 30).map(([u, x]) => h('div', { class: 'friend' }, h('b', { class: 'small', text: nick(u, ctx.room) }), LK.map((k) => x[k] ? h('p', { class: 'fl', style: `--c:${LENS[k].color}`, text: x[k] }) : null)))) : h('p', { class: 'muted small', text: '아직 완성한 친구가 없어요.' }));
    };
    const filled = LK.filter((k) => (A[k] || '').trim().length >= 5).length;
    area.replaceChildren(chooser,
      h('div', { class: 'panel prompt-head' }, h('div', { class: 'big-ic', text: P.ic }), h('div', {}, h('h3', { style: 'margin:0', text: P.title }), h('p', { class: 'muted', style: 'margin:4px 0 0', text: P.q }))),
      h('div', { class: 'lens-write-grid' }, LK.map(box)),
      h('div', { class: 'panel' }, h('h3', { text: '세 해석 중 이 현상을 가장 잘 설명하는 렌즈는?' }),
        h('div', { class: 'lens-btns' }, LK.map((k) => h('button', { type: 'button', class: 'lbtn' + (A.best === k ? ' on' : ''), style: `--c:${LENS[k].color};--cs:${LENS[k].soft}`, onclick: () => { A.best = k; save(); threeLens(); } }, h('span', { text: LENS[k].ic }), LENS[k].short))),
        h('textarea', { maxlength: 300, style: 'margin-top:10px;min-height:60px', placeholder: '그렇게 생각한 이유, 또는 이 렌즈로 보면 놓치는 점', oninput: (e) => { A.why = e.target.value; save(); } }, A.why || ''),
        h('div', { class: 'row', style: 'margin-top:10px' }, h('span', { class: 'muted small', text: `${filled}/3 렌즈 작성` }), h('span', { class: 'sp' }),
          h('button', { class: 'btn primary', type: 'button', text: A.done ? '완성 ✓ (고치면 자동 저장)' : '완성하고 비교하기', onclick: () => { if (filled < 3) return toast('세 렌즈 모두 한 줄 이상 써 주세요'); A.done = true; save(); threeLens(); } }))),
      A.done ? model : h('p', { class: 'muted small', text: '세 렌즈를 모두 쓰고 ‘완성’을 누르면 교과서 속 해석과 친구 해석을 볼 수 있어요.' }),
      A.done ? friends() : null);
  }

  /* ---- 3. 사례 사냥 ---- */
  let hf = 'all';
  function hunt() {
    const list = Object.entries(items).map(([id, v]) => ({ id, owner: v.owner, ...(parse(v) || {}) })).filter((x) => x.title).sort((a, b) => (b.at || 0) - (a.at || 0));
    const tally = (id) => { const c = { F: 0, C: 0, S: 0 }, s = { macro: 0, micro: 0 }; for (const v of Object.values(votes[id] || {})) { const x = parse(v); if (x?.l) c[x.l]++; if (x?.s) s[x.s]++; } return { c, s, n: c.F + c.C + c.S }; };
    const hot = (id) => { const { c, n } = tally(id); return n >= 3 && Math.max(c.F, c.C, c.S) / n <= 0.6; };
    const form = () => {
      if (!ctx.meta.hunt) return h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '지금은 선생님이 사례 올리기를 닫아 두었어요. 친구 사례에 투표는 할 수 있어요.' }));
      const ti = h('input', { type: 'text', maxlength: 60, placeholder: '사례 제목 (예: 학교 축제의 반별 응원전)' });
      const bd = h('textarea', { maxlength: 600, placeholder: '어떤 현상인지 2~3문장으로 적어 주세요. 뉴스라면 언론사와 날짜도 적어 주세요.' });
      const src = h('select', {}, ['생활 속에서 찾음', '뉴스·기사', '영상·SNS', '다른 과목·책'].map((x) => h('option', { text: x })));
      const lk = { l: '', s: '' };
      const lbs = h('div', { class: 'lens-btns' }, LK.map((k) => { const b = h('button', { type: 'button', class: 'lbtn', style: `--c:${LENS[k].color};--cs:${LENS[k].soft}` }, h('span', { text: LENS[k].ic }), LENS[k].short); b.onclick = () => { lk.l = k; lbs.querySelectorAll('.lbtn').forEach((x) => x.classList.toggle('on', x === b)); }; return b; }));
      const sbs = h('div', { class: 'scale-btns' }, Object.entries(SCALE).map(([k, s]) => { const b = h('button', { type: 'button', class: 'sbtn' }, `${s.ic} ${s.short}`); b.onclick = () => { lk.s = k; sbs.querySelectorAll('.sbtn').forEach((x) => x.classList.toggle('on', x === b)); }; return b; }));
      const why = h('input', { type: 'text', maxlength: 160, placeholder: '내가 그렇게 본 이유 (투표가 끝난 뒤 친구들에게 보여요)' });
      const go = h('button', { class: 'btn primary', type: 'submit', text: '사례 올리기' });
      return h('form', { class: 'panel', onsubmit: async (e) => {
        e.preventDefault();
        if (!ti.value.trim() || bd.value.trim().length < 10) return toast('제목과 내용을 적어 주세요');
        if (!lk.l || !lk.s) return toast('내 생각에 맞는 렌즈와 거시·미시를 골라 주세요');
        if (list.filter((x) => x.owner === ctx.uid).length >= 5) return toast('한 사람당 5개까지 올릴 수 있어요');
        go.disabled = true;
        try { await set(ref(ctx.db, `${ctx.base}/items/${uid8()}`), { owner: ctx.uid, data: JSON.stringify({ title: ti.value.trim(), body: bd.value.trim(), src: src.value, l: lk.l, s: lk.s, why: why.value.trim(), at: Date.now() }), updatedAt: serverTimestamp() }); toast('올렸어요! 친구들의 투표를 기다려요'); hunt(); } catch (ex) { console.error(ex); toast('올리지 못했어요'); go.disabled = false; }
      } }, h('h3', { text: '🕵️ 내가 찾은 사례 올리기' }),
        h('p', { class: 'muted small', style: 'margin-top:-4px', text: '친구 이름 같은 개인 정보는 쓰지 마세요. 친구들에게는 익명 이름으로 보여요.' }),
        h('div', { class: 'row' }, h('div', { style: 'flex:2;min-width:220px' }, ti), h('div', { style: 'flex:1;min-width:150px' }, src)),
        h('div', { style: 'margin-top:8px' }, bd),
        h('div', { class: 'small muted', style: 'margin:10px 0 4px;font-weight:700', text: '내가 생각하는 렌즈' }), lbs, sbs,
        h('div', { class: 'row', style: 'margin-top:8px' }, h('div', { style: 'flex:1' }, why), go));
    };
    const shown = list.filter((x) => hf === 'all' || (hf === 'hot' ? hot(x.id) : hf === 'mine' ? x.owner === ctx.uid : !(votes[x.id] || {})[ctx.uid] && x.owner !== ctx.uid));
    area.replaceChildren(form(),
      h('div', { class: 'row', style: 'margin:16px 0 8px' }, h('h3', { style: 'margin:0', text: `올라온 사례 ${list.length}개` }), h('span', { class: 'sp' }),
        [['all', '전체'], ['todo', '아직 투표 안 함'], ['hot', '🔥 의견이 갈린 사례'], ['mine', '내 사례']].map(([k, n]) => h('button', { type: 'button', class: 'btn small' + (hf === k ? ' primary' : ''), text: n, onclick: () => { hf = k; hunt(); } }))),
      shown.length ? h('div', { class: 'hunt-grid' }, shown.map((x) => huntCard(x, tally(x.id), hot(x.id)))) : h('p', { class: 'muted', text: '해당하는 사례가 없어요.' }));
  }
  function huntCard(x, T, isHot) {
    const mineV = parse((votes[x.id] || {})[ctx.uid]);
    const own = x.owner === ctx.uid;
    const verdict = content.verdicts?.[x.id];
    const voted = !!mineV || own;
    const pick = { l: mineV?.l || '', s: mineV?.s || '' };
    const lbs = h('div', { class: 'lens-btns compact' }, LK.map((k) => { const b = h('button', { type: 'button', class: 'lbtn' + (pick.l === k ? ' on' : ''), style: `--c:${LENS[k].color};--cs:${LENS[k].soft}` }, h('span', { text: LENS[k].ic }), LENS[k].short); b.onclick = () => { pick.l = k; lbs.querySelectorAll('.lbtn').forEach((y) => y.classList.toggle('on', y === b)); }; return b; }));
    const sbs = h('div', { class: 'scale-btns compact' }, Object.entries(SCALE).map(([k, s]) => { const b = h('button', { type: 'button', class: 'sbtn' + (pick.s === k ? ' on' : '') }, `${s.ic} ${s.short}`); b.onclick = () => { pick.s = k; sbs.querySelectorAll('.sbtn').forEach((y) => y.classList.toggle('on', y === b)); }; return b; }));
    const vote = async () => {
      if (!pick.l || !pick.s) return toast('렌즈와 거시·미시를 골라 주세요');
      try { await set(ref(ctx.db, `${ctx.base}/comments/${x.id}/${ctx.uid}`), { uid: ctx.uid, data: JSON.stringify({ l: pick.l, s: pick.s }), updatedAt: serverTimestamp() }); toast('투표했어요'); } catch { toast('투표하지 못했어요'); }
    };
    return h('div', { class: 'hunt' + (isHot ? ' hot' : '') },
      h('div', { class: 'row small' }, h('span', { class: 'muted', text: (own ? '내 사례' : nick(x.owner, ctx.room)) + ' · ' + (x.src || '') }), h('span', { class: 'sp' }), isHot ? h('span', { class: 'tag hot-tag', text: '🔥 토론거리' }) : null),
      h('h4', { text: x.title }), h('p', { class: 'small', style: 'white-space:pre-wrap;margin:4px 0 10px', text: x.body }),
      voted
        ? h('div', {}, h('div', { class: 'muted small', text: `친구들의 투표 ${T.n}표 · 🔭 ${T.s.macro} / 🔬 ${T.s.micro}` }), stackBar(T.c),
          h('div', { class: 'row small', style: 'margin-top:8px' }, '올린 사람의 생각: ', lensTag(x.l), scaleTag(x.s)), x.why ? h('p', { class: 'small muted', style: 'margin:4px 0 0', text: `“${x.why}”` }) : null,
          mineV ? h('div', { class: 'row small', style: 'margin-top:6px' }, '내 투표: ', lensTag(mineV.l), scaleTag(mineV.s), h('button', { class: 'btn small', type: 'button', text: '바꾸기', onclick: async () => { await remove(ref(ctx.db, `${ctx.base}/comments/${x.id}/${ctx.uid}`)); } })) : null,
          own ? h('div', { class: 'row', style: 'margin-top:8px' }, h('span', { class: 'sp' }), h('button', { class: 'btn small danger', type: 'button', text: '내 사례 지우기', onclick: async () => { if (confirm('이 사례를 지울까요?')) await remove(ref(ctx.db, `${ctx.base}/items/${x.id}`)); } })) : null)
        : h('div', {}, h('div', { class: 'muted small', style: 'font-weight:700', text: '어느 렌즈로 본 사례일까? (투표하면 결과가 보여요)' }), lbs, sbs, h('div', { class: 'row', style: 'margin-top:8px' }, h('span', { class: 'sp' }), h('button', { class: 'btn primary small', type: 'button', text: '투표하기', onclick: vote }))),
      verdict ? h('div', { class: 'verdict' }, h('b', { text: '🧑‍🏫 선생님 의견 ' }), verdict.l ? lensTag(verdict.l) : null, verdict.s ? scaleTag(verdict.s) : null, verdict.note ? h('div', { class: 'small', style: 'margin-top:4px', text: verdict.note }) : null) : null);
  }

  /* ---- 4. 주제 연결 지도 ---- */
  let topicSel = null;
  function linkMap() {
    const cases = allCases(content.cards).filter((c) => c.t);
    const detail = h('div');
    const svg = topicMapSvg(cases, (t) => { topicSel = t; drawDetail(); }, (c) => W.sort[c.id]);
    function drawDetail() {
      if (!topicSel) return detail.replaceChildren(h('p', { class: 'muted', text: '지도의 주제 동그라미를 누르면 그 주제에 나온 사례를 관점별로 볼 수 있어요.' }));
      const T = TOPICS[topicSel];
      if (T.extra) return detail.replaceChildren(h('div', { class: 'panel' }, h('h3', { text: `${T.ic} ${T.name}: 닮은꼴 찾기` }),
        h('p', { class: 'muted small', text: '교과서는 이 이론들에 세 관점의 이름을 직접 붙이지 않았어요. 설명에 쓰인 핵심어를 보고 어느 렌즈와 가장 닮았는지 골라 보세요.' }),
        LINKS.filter((k) => k.t === topicSel).map((k) => {
          const mine = W.link[k.id];
          return h('div', { class: 'link-card' }, h('div', { class: 'row' }, h('b', { text: k.name }), h('span', { class: 'sp' }), pageTag(k.p)), h('p', { class: 'small', style: 'margin:4px 0 8px', text: k.text }),
            h('div', { class: 'lens-btns compact' }, LK.map((l) => h('button', { type: 'button', class: 'lbtn' + (mine === l ? ' on' : ''), style: `--c:${LENS[l].color};--cs:${LENS[l].soft}`, onclick: () => { W.link[k.id] = l; save(); drawDetail(); } }, h('span', { text: LENS[l].ic }), LENS[l].short))),
            mine ? h('div', { class: 'notice ' + (mine === k.near ? 'ok' : ''), style: 'margin-top:8px' }, h('div', { class: 'row small' }, '많이 연결하는 렌즈: ', lensTag(k.near)), h('div', { class: 'small', style: 'margin-top:4px', text: k.clue })) : null);
        })));
      const inT = cases.filter((c) => c.t === topicSel);
      detail.replaceChildren(h('div', { class: 'panel' }, h('h3', { text: `${T.ic} ${T.name}` }),
        h('p', { class: 'muted small', text: `이 주제는 ${[...new Set(inT.map((c) => c.custom ? '선생님 사례' : UNITS[c.u]))].join(', ')}에 나와요.` }),
        h('div', { class: 'col3' }, LK.map((l) => h('div', { class: 'col', style: `--c:${LENS[l].color};--cs:${LENS[l].soft}` }, h('div', { class: 'col-head', text: `${LENS[l].ic} ${LENS[l].short}` }),
          inT.filter((c) => c.a === l).map((c) => { const r = W.sort[c.id]; return h('div', { class: 'mini' + (r ? (r.ok ? ' ok' : ' bad') : '') }, r ? h('p', { class: 'small', style: 'margin:0', text: c.text }) : h('p', { class: 'small muted', style: 'margin:0', text: '🔒 사례 분류에서 풀면 열려요' }), pageTag(c.p)); }),
          inT.filter((c) => c.a === l).length ? null : h('p', { class: 'muted small', text: '교과서에 이 렌즈 사례는 없어요. 직접 만들어 볼까요?' }))))));
    }
    drawDetail();
    const solved = Object.keys(W.sort).length;
    area.replaceChildren(h('div', { class: 'panel' }, h('div', { class: 'row' }, h('h3', { style: 'margin:0', text: '세 렌즈는 어떤 주제에 쓰였을까?' }), h('span', { class: 'sp' }), h('span', { class: 'muted small', text: `내가 연 사례 ${solved}개` })),
      h('p', { class: 'muted small', text: '선 굵기는 그 주제에 나온 사례 수예요. 점선 주제는 교과서가 관점 이름을 붙이지 않아 닮은꼴을 찾아보는 곳이에요.' }), svg), detail);
  }

  /* ---- 5. 거시-미시 좌표판 ---- */
  let guide = false, sel = null;
  function board() {
    const mineHunts = Object.entries(items).filter(([, v]) => v.owner === ctx.uid).map(([id, v]) => ['h_' + id, (parse(v) || {}).title || '내 사례']);
    const list = [...BOARD.map(([id, n]) => [id, n]), ...mineHunts];
    const placed = W.board;
    const chips = h('div', { class: 'chips board-chips' }, list.map(([id, n]) => h('button', { type: 'button', class: 'chip-btn' + (sel === id ? ' on' : '') + (placed[id] ? ' placed' : ''), text: (placed[id] ? '📍 ' : '') + n, onclick: () => { sel = sel === id ? null : id; board(); } })));
    const B0 = h('div', { class: 'board' + (guide ? ' guide' : '') + (sel ? ' picking' : ''), role: 'application', 'aria-label': '거시-미시 좌표판' });
    const B = h('div', { class: 'bplot' });
    B0.append(B);
    LK.forEach((k, r) => B.append(h('div', { class: 'brow', style: `--c:${LENS[k].color};--cs:${LENS[k].soft};top:${r * 33.33}%`, 'data-r': k }, h('span', { class: 'brow-lab', text: `${LENS[k].ic} ${LENS[k].short}` }))));
    B0.append(h('div', { class: 'baxis' }, h('span', { text: '🔭 거시 (사회 전체·제도·구조)' }), h('span', { text: '미시 (개인·상호 작용·의미) 🔬' })));
    if (guide) LK.forEach((k, r) => B.append(h('div', { class: 'gzone', style: `top:${r * 33.33}%;left:${LENS[k].scale === 'macro' ? 0 : 50}%;--c:${LENS[k].color}` }, h('span', { text: '교과서 기준 자리' }))));
    const name = (id) => list.find((x) => x[0] === id)?.[1] || '';
    if (ctx.meta.share) {
      for (const [u, v] of Object.entries(shared)) { if (u === ctx.uid) continue; const bd = parse(v)?.board || {}; for (const [id, p] of Object.entries(bd)) if (sel ? id === sel : false) B.append(h('span', { class: 'ghost', style: `left:${p.x}%;top:calc(${LK.indexOf(p.r) * 33.33 + 16.6}% + ${jit(u)}px)`, title: '친구가 놓은 자리' })); }
    }
    for (const [id, p] of Object.entries(placed)) {
      if (!list.find((x) => x[0] === id)) continue;
      const d = h('span', { class: 'pin' + (sel === id ? ' on' : ''), style: `left:${p.x}%;top:calc(${LK.indexOf(p.r) * 33.33 + 18}% + ${jit(id)}px);--c:${LENS[p.r].color}`, text: name(id), tabindex: 0 });
      d.addEventListener('pointerdown', (e) => { if (sel && sel !== id && !placed[sel]) return; e.stopPropagation(); sel = id; drag(e, id); });
      B.append(d);
    }
    const posOf = (e) => { const r = B.getBoundingClientRect(); const x = Math.max(3, Math.min(97, ((e.clientX - r.left) / r.width) * 100)); const y = (e.clientY - r.top) / r.height; return { x: Math.round(x), r: LK[Math.max(0, Math.min(2, Math.floor(y * 3)))] }; };
    B.addEventListener('click', (e) => { if (!sel || dragging) return; W.board[sel] = posOf(e); save(); board(); });
    let dragging = false;
    function drag(e0, id) {
      dragging = false;
      const pin = e0.target;
      const mv = (e) => { dragging = true; const p = posOf(e); pin.style.left = p.x + '%'; pin.style.top = (LK.indexOf(p.r) * 33.33 + 16.6) + '%'; };
      const up = (e) => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); if (dragging) { W.board[id] = posOf(e); save(); } setTimeout(() => { dragging = false; board(); }); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    }
    const selCase = sel && BOARD.find((b) => b[0] === sel);
    const c = selCase && caseById(selCase[2]);
    area.replaceChildren(h('div', { class: 'panel' },
      h('div', { class: 'row' }, h('h3', { style: 'margin:0', text: '📐 거시-미시 좌표판' }), h('span', { class: 'sp' }),
        h('label', { class: 'row small', style: 'gap:6px;cursor:pointer' }, h('input', { type: 'checkbox', checked: guide, onchange: (e) => { guide = e.target.checked; board(); } }), '교과서 기준 자리 보기')),
      h('p', { class: 'muted small', text: '① 아래 사례를 고르고 ② 좌표판에서 알맞은 관점 줄과 거시↔미시 위치를 눌러요. 놓은 핀은 끌어서 옮길 수 있어요. 직접 올린 사냥 사례도 놓을 수 있어요.' }),
      chips, sel ? h('div', { class: 'notice', style: 'margin:8px 0' }, h('b', { text: name(sel) }), c ? h('div', { class: 'small', text: c.text }) : null, ctx.meta.share ? h('div', { class: 'small muted', text: '회색 점은 친구들이 이 사례를 놓은 자리예요.' }) : null) : null,
      B0,
      h('div', { class: 'row', style: 'margin-top:10px' }, h('span', { class: 'muted small', text: `${Object.keys(placed).length}개 놓음` }), h('span', { class: 'sp' }), sel && placed[sel] ? h('button', { class: 'btn small', type: 'button', text: '이 핀 빼기', onclick: () => { delete W.board[sel]; save(); board(); } }) : null)),
    h('div', { class: 'panel' }, h('h3', { text: '생각해 보기' }), h('p', { class: 'small', style: 'margin:0', text: '같은 줄 안에서도 더 거시 쪽, 더 미시 쪽에 놓은 사례가 있나요? 왜 그렇게 놓았는지, 교과서 기준 자리와 다른 곳에 놓은 사례가 있다면 그 이유를 친구와 이야기해 보세요.' }), h('p', { class: 'src', text: SCALE_WHY })));
  }
}

/* ---------- 주제 연결 지도 SVG ---------- */
function topicMapSvg(cases, onPick, solvedFn, W = 900) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (t, a = {}, txt) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (txt != null) e.textContent = txt; return e; };
  const H = 520;
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '세 관점과 주제 연결 지도', class: 'tmap' });
  const LP = { F: [W * 0.2, 80], C: [W * 0.5, 80], S: [W * 0.8, 80] };
  const keys = Object.keys(TOPICS);
  const TP = {};
  keys.forEach((k, i) => { const row = i < 5 ? 0 : 1; const n = row ? keys.length - 5 : 5; const j = row ? i - 5 : i; TP[k] = [W * ((j + 1) / (n + 1)), row ? 440 : 320]; });
  const cnt = {};
  for (const c of cases) { const key = c.t + c.a; cnt[key] = (cnt[key] || 0) + 1; }
  for (const k of LINKS) { const key = k.t + k.near; cnt[key] = (cnt[key] || 0) + 1; }
  for (const t of keys) for (const l of LK) {
    const n = cnt[t + l]; if (!n) continue;
    const [x1, y1] = LP[l], [x2, y2] = TP[t];
    svg.append(el('path', { d: `M${x1} ${y1 + 34} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2 - 30}`, fill: 'none', stroke: LENS[l].color, 'stroke-width': 1.5 + n * 1.6, 'stroke-opacity': 0.55, 'stroke-dasharray': TOPICS[t].extra ? '6 6' : '' }));
  }
  for (const l of LK) {
    const [x, y] = LP[l];
    svg.append(el('circle', { cx: x, cy: y, r: 40, fill: LENS[l].color }));
    svg.append(el('text', { x, y: y + 8, 'text-anchor': 'middle', 'font-size': 26 }, LENS[l].ic));
    svg.append(el('text', { x, y: y - 50, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 800, fill: LENS[l].color }, `${LENS[l].name} ${SCALE[LENS[l].scale].ic}`));
  }
  for (const t of keys) {
    const [x, y] = TP[t];
    const total = cases.filter((c) => c.t === t).length;
    const done = solvedFn ? cases.filter((c) => c.t === t && solvedFn(c)).length : 0;
    const g = el('g', { class: 'tnode', tabindex: 0, role: 'button', 'aria-label': TOPICS[t].name });
    g.append(el('circle', { cx: x, cy: y, r: 32, fill: '#fff', stroke: TOPICS[t].extra ? '#9a97ad' : '#1b1b2f', 'stroke-width': 2.5, 'stroke-dasharray': TOPICS[t].extra ? '5 4' : '' }));
    g.append(el('text', { x, y: y + 9, 'text-anchor': 'middle', 'font-size': 24 }, TOPICS[t].ic));
    g.append(el('text', { x, y: y + 54, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800, fill: '#1b1b2f' }, TOPICS[t].name));
    if (!TOPICS[t].extra && solvedFn) g.append(el('text', { x, y: y + 72, 'text-anchor': 'middle', 'font-size': 12.5, fill: '#6b6880' }, `${done}/${total} 열림`));
    if (onPick) { g.style.cursor = 'pointer'; g.addEventListener('click', () => onPick(t)); g.addEventListener('keydown', (e) => { if (e.key === 'Enter') onPick(t); }); }
    svg.append(g);
  }
  return svg;
}

/* ================= 선생님 ================= */
function teacherView(ctx) {
  let works = {}, content = {}, items = {}, votes = {}, review = {}, responses = {};
  const statsBox = h('div', { class: 'stats' });
  const area = h('div');
  let cur = 0;
  const views = [results, liveQuiz, lensBoard, huntBoard, boardAll, students, cardsAdmin, () => area.replaceChildren(conceptPanel())];
  const t = tabs(['📊 분류 결과', '⚡ 실시간 퀴즈', '🔍 세 렌즈 모아 보기', '🕵️ 사례 사냥', '📐 좌표판 모아 보기', '👩‍🎓 학생별', '🃏 사례·주제 추가', '📖 개념'], (i) => { cur = i; draw(); });
  ctx.root.replaceChildren(h('h2', { style: 'font-size:22px;margin-bottom:12px', text: '우리 반 관점 렌즈 연구소' }), statsBox, t.bar, area);
  const draw = () => { header(); views[cur](); };
  const redraw = (...w) => { header(); if (w.includes(cur)) views[cur](); };
  ctx.sub('work', (v) => { works = Object.fromEntries(Object.entries(v || {}).map(([k, x]) => [k, parse(x)]).filter(([, x]) => x)); redraw(0, 2, 4, 5); });
  ctx.sub('content', (v) => { content = v || {}; redraw(0, 1, 2, 3, 6); });
  ctx.sub('items', (v) => { items = v || {}; redraw(3, 5); });
  ctx.sub('comments', (v) => { votes = v || {}; redraw(3); });
  ctx.sub('review', (v) => { review = v || {}; redraw(1); });
  ctx.sub('responses', (v) => { responses = v || {}; redraw(1); });
  ctx.onMembers(() => redraw(5));
  ctx.studentSummary = (uid) => summary(uid);

  function header() {
    const ws = Object.values(works);
    const solved = ws.reduce((t2, w) => t2 + Object.keys(w.sort || {}).length, 0);
    const ok = ws.reduce((t2, w) => t2 + Object.values(w.sort || {}).filter((x) => x.ok).length, 0);
    statsBox.replaceChildren(stat(ws.length, '활동한 학생'), stat(solved, '분류한 카드'), stat(solved ? Math.round((ok / solved) * 100) + '%' : '-', '관점 정답률'), stat(Object.keys(items).length, '사냥한 사례'));
  }
  const caseStats = () => allCases(content.cards).map((c) => {
    const counts = { F: 0, C: 0, S: 0 }; let n = 0, sok = 0;
    for (const w of Object.values(works)) { const r = w.sort?.[c.id]; if (!r) continue; n++; counts[r.l] = (counts[r.l] || 0) + 1; if (r.sok) sok++; }
    return { c, counts, n, ok: counts[c.a] || 0, sok };
  });

  function results() {
    const S = caseStats();
    const tried = S.filter((s) => s.n);
    if (!tried.length) return area.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '학생들이 사례 분류를 하면 여기에 결과가 모여요.' })));
    const confused = tried.filter((s) => s.n >= 2).sort((a, b) => a.ok / a.n - b.ok / b.n).slice(0, 6);
    const byLens = LK.map((k) => { const xs = tried.filter((s) => s.c.a === k); const n = xs.reduce((t2, s) => t2 + s.n, 0); return { label: LENS[k].short, n: xs.reduce((t2, s) => t2 + s.ok, 0), total: n, color: LENS[k].color }; });
    const mix = {}; for (const s of tried) for (const k of LK) if (k !== s.c.a && s.counts[k]) mix[s.c.a + k] = (mix[s.c.a + k] || 0) + s.counts[k];
    const mixTop = Object.entries(mix).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const confusedBox = () => h('div', { class: 'stack' }, confused.map((s) => h('div', { class: 'conf' }, h('div', { class: 'row small' }, h('b', { text: `정답률 ${Math.round((s.ok / s.n) * 100)}%` }), h('span', { class: 'muted', text: `${s.n}명 풀이` }), h('span', { class: 'sp' }), '정답: ', lensTag(s.c.a), pageTag(s.c.p)), h('p', { style: 'margin:6px 0', text: s.c.text }), stackBar(s.counts, s.n))));
    area.replaceChildren(
      h('div', { class: 'row no-print', style: 'margin-bottom:10px' },
        h('button', { class: 'btn small', type: 'button', text: '발표 모드: 헷갈린 사례', onclick: () => present('🔥 우리 반이 가장 헷갈린 사례', h('div', { style: 'max-width:1000px;margin:0 auto', class: 'present-big' }, confusedBox())) }),
        h('button', { class: 'btn small', type: 'button', text: 'CSV 내려받기', onclick: exportCsv })),
      h('div', { class: 'grid2' },
        h('div', { class: 'panel' }, h('h3', { text: '관점별 정답률' }), h('div', { class: 'bars' }, byLens.map((b) => h('div', { class: 'bar-row' }, h('span', { text: b.label }), h('span', { class: 'bar-track' }, h('span', { class: 'bar-fill', style: `width:${b.total ? (b.n / b.total) * 100 : 0}%;background:${b.color}` })), h('span', { class: 'bar-num', text: b.total ? `${Math.round((b.n / b.total) * 100)}%` : '-' }))))),
        h('div', { class: 'panel' }, h('h3', { text: '자주 섞인 관점' }), mixTop.length ? [h('p', { class: 'muted small', style: 'margin:-4px 0 8px', text: '정답 관점 → 학생이 잘못 고른 관점' }), ...mixTop.map(([k, n]) => h('div', { class: 'row', style: 'margin-bottom:8px' }, lensTag(k[0]), h('b', { text: '→' }), lensTag(k[1]), h('span', { class: 'sp' }), h('b', { text: `${n}번` })))] : h('p', { class: 'muted small', text: '아직 섞인 경우가 없어요.' }),
          h('p', { class: 'muted small', style: 'margin:8px 0 0', text: `거시·미시 정답률 ${Math.round((tried.reduce((t2, s) => t2 + s.sok, 0) / tried.reduce((t2, s) => t2 + s.n, 0)) * 100)}%` }))),
      confused.length ? h('div', { class: 'panel', style: 'border:2px solid var(--hot)' }, h('h3', { text: '🔥 자주 헷갈린 사례' }), h('p', { class: 'muted small', text: '정답률이 낮은 순서예요. 실시간 퀴즈 탭에서 바로 다시 낼 수 있어요.' }), confusedBox()) : null,
      h('details', { class: 'panel scroll' }, h('summary', { style: 'cursor:pointer;font-weight:800;font-size:18px', text: `사례별 결과 전체 보기 (${S.length}개)` }),
        h('table', { class: 't' }, h('thead', {}, h('tr', {}, h('th', { text: '사례' }), h('th', { text: '정답' }), h('th', { text: '푼 학생' }), h('th', { text: '정답률' }), h('th', { text: '고른 관점' }))),
          h('tbody', {}, S.map((s) => h('tr', {}, h('td', { class: 'small', text: s.c.text.slice(0, 60) + (s.c.text.length > 60 ? '…' : '') }), h('td', {}, lensTag(s.c.a)), h('td', { text: s.n }), h('td', { text: s.n ? Math.round((s.ok / s.n) * 100) + '%' : '-', style: s.n && s.ok / s.n < 0.6 ? 'background:var(--hotF);font-weight:700' : '' }), h('td', { style: 'min-width:160px' }, s.n ? stackBar(s.counts, s.n) : '')))))));
  }
  function exportCsv() {
    const C = allCases(content.cards);
    const rows = [['학번', '이름', '분류 정답', '분류 풀이', ...C.map((c) => c.id), '세 렌즈 완성', '좌표판 핀']];
    for (const [uid, w] of Object.entries(works)) {
      const m = ctx.members[uid] || {};
      rows.push([m.sid || '', m.name || '(나간 학생)', Object.values(w.sort || {}).filter((x) => x.ok).length, Object.keys(w.sort || {}).length, ...C.map((c) => w.sort?.[c.id] ? LENS[w.sort[c.id].l]?.short + (w.sort[c.id].ok ? '(O)' : '(X)') : ''), Object.values(w.lens || {}).filter((x) => x.done).length, Object.keys(w.board || {}).length]);
    }
    download(`관점렌즈-${ctx.room}.csv`, csv(rows));
  }

  /* ---- 실시간 퀴즈 ---- */
  function liveQuiz() {
    const rid = content.live; const R = rid && review[rid];
    const card = R ? pj(R.card) : null;
    const resp = Object.values(responses[rid] || {}).map(parse).filter(Boolean);
    const counts = { F: 0, C: 0, S: 0 }, sc = { macro: 0, micro: 0 };
    resp.forEach((r) => { counts[r.l]++; sc[r.s]++; });
    const S = caseStats();
    const sel = h('select', {}, h('option', { value: '', text: '— 낼 사례를 고르세요 (정답률 낮은 순) —' }), [...S].sort((a, b) => (a.n ? a.ok / a.n : 2) - (b.n ? b.ok / b.n : 2)).map((s) => h('option', { value: s.c.id, text: `${s.n ? Math.round((s.ok / s.n) * 100) + '% · ' : ''}${s.c.text.slice(0, 50)}…` })));
    const start = async (c) => {
      const id = uid8();
      await set(ref(ctx.db, `${ctx.base}/review/${id}`), { status: 'open', card: JSON.stringify({ id: c.id, text: c.text, a: c.a, p: c.p || null, why: c.why || '' }), at: serverTimestamp() });
      await set(ref(ctx.db, `${ctx.base}/content/live`), id);
      toast('학생 화면에 띄웠어요');
    };
    const randomPick = () => { const pool = allCases(content.cards); start(pool[Math.floor(Math.random() * pool.length)]); };
    const body = (big) => h('div', { class: big ? 'present-big' : '' },
      h('p', { class: 'live-text', text: card.text }),
      h('div', { class: 'muted small', text: `응답 ${resp.length}명 / 참여 ${Object.keys(ctx.members).length}명` }),
      R.status === 'reveal' || !big ? stackBar(counts, resp.length || 1) : h('p', { class: 'muted', text: '응답을 모으는 중이에요…' }),
      R.status === 'reveal' || !big ? h('div', { class: 'muted small', style: 'margin-top:6px', text: `🔭 거시 ${sc.macro} · 🔬 미시 ${sc.micro}` }) : null,
      R.status === 'reveal' ? h('div', { class: 'feedback ok', style: 'margin-top:12px' }, h('div', { class: 'row' }, '정답: ', lensTag(card.a), scaleTag(scaleOf(card.a)), pageTag(card.p)), h('p', { style: 'margin:6px 0 0', text: card.why })) : null);
    area.replaceChildren(
      h('div', { class: 'panel' }, h('h3', { text: '⚡ 사례 내기' }), h('p', { class: 'muted small', text: '고른 사례가 모든 학생 화면 맨 위에 떠요. 학생은 렌즈와 거시·미시를 골라 보내요.' }),
        h('div', { class: 'row' }, h('div', { style: 'flex:1;min-width:240px' }, sel), h('button', { class: 'btn primary', type: 'button', text: '이 사례 내기', onclick: () => { const c = caseById(sel.value, content.cards); if (!c) return toast('사례를 골라 주세요'); start(c); } }), h('button', { class: 'btn', type: 'button', text: '🎲 아무거나', onclick: randomPick }))),
      R && card && R.status !== 'closed' ? h('div', { class: 'panel live-panel' },
        h('div', { class: 'row' }, h('b', { class: 'live-badge', text: R.status === 'open' ? '● 응답 받는 중' : '정답 공개됨' }), h('span', { class: 'sp' }),
          h('button', { class: 'btn small', type: 'button', text: '발표 모드', onclick: () => present('⚡ 실시간 렌즈 퀴즈', h('div', { style: 'max-width:1000px;margin:0 auto' }, body(true))) }),
          R.status === 'open' ? h('button', { class: 'btn small primary', type: 'button', text: '마감하고 정답 공개', onclick: () => update(ref(ctx.db, `${ctx.base}/review/${rid}`), { status: 'reveal' }) }) : null,
          h('button', { class: 'btn small', type: 'button', text: '학생 화면에서 내리기', onclick: async () => { await update(ref(ctx.db, `${ctx.base}/review/${rid}`), { status: 'closed' }); } })),
        body(false)) : h('p', { class: 'muted', text: '지금 띄운 퀴즈가 없어요.' }),
      historyBox());
  }
  function historyBox() {
    const past = Object.entries(review).filter(([, r]) => r.status === 'closed' || r.status === 'reveal').sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 10);
    if (!past.length) return null;
    return h('div', { class: 'panel' }, h('h3', { text: '지난 퀴즈' }), past.map(([id, r]) => {
      const c = pj(r.card) || {}; const rs = Object.values(responses[id] || {}).map(parse).filter(Boolean);
      const ok = rs.filter((x) => x.l === c.a).length;
      return h('div', { class: 'row small', style: 'margin-bottom:6px' }, lensTag(c.a), h('span', { style: 'flex:1', text: (c.text || '').slice(0, 60) + '…' }), h('b', { text: rs.length ? `${Math.round((ok / rs.length) * 100)}% (${rs.length}명)` : '응답 없음' }));
    }));
  }

  /* ---- 세 렌즈 모아 보기 ---- */
  let tp = null;
  function lensBoard() {
    const list = allPrompts(content.topics);
    tp = tp && list.find((p) => p.id === tp) ? tp : list[0].id;
    const P = list.find((p) => p.id === tp);
    const arr = Object.entries(works).map(([u, w]) => [u, w.lens?.[tp]]).filter(([, x]) => x && LK.some((k) => (x[k] || '').trim()));
    const best = {}; arr.forEach(([, x]) => { if (x.best) best[x.best] = (best[x.best] || 0) + 1; });
    const col = (k, big) => h('div', { class: 'col', style: `--c:${LENS[k].color};--cs:${LENS[k].soft}` }, h('div', { class: 'col-head', text: `${LENS[k].ic} ${LENS[k].name}` }),
      arr.filter(([, x]) => (x[k] || '').trim()).map(([u, x]) => h('div', { class: 'mini' }, h('p', { style: `margin:0;font-size:${big ? 19 : 14.5}px`, text: x[k] }), h('span', { class: 'muted small', text: big ? '' : ctx.name(u) }))));
    area.replaceChildren(
      h('div', { class: 'prompt-pills' }, list.map((p) => h('button', { type: 'button', class: 'ppill' + (p.id === tp ? ' on' : ''), onclick: () => { tp = p.id; lensBoard(); } }, `${p.ic} ${p.title}`, content.focus === p.id ? ' 📌' : ''))),
      h('div', { class: 'row no-print', style: 'margin:8px 0' },
        h('button', { class: 'btn small' + (content.focus === tp ? ' primary' : ''), type: 'button', text: content.focus === tp ? '📌 학생 화면에 고정됨 (해제)' : '📌 이 주제를 학생 첫 화면으로', onclick: () => set(ref(ctx.db, `${ctx.base}/content/focus`), content.focus === tp ? null : tp) }),
        h('button', { class: 'btn small', type: 'button', text: '발표 모드(이름 숨김)', onclick: () => present(`${P.ic} ${P.title}`, h('div', {}, h('div', { class: 'col3' }, LK.map((k) => col(k, true))))) })),
      h('div', { class: 'panel' }, h('div', { class: 'row' }, h('h3', { style: 'margin:0', text: `${P.ic} ${P.title}` }), h('span', { class: 'sp' }), h('span', { class: 'muted small', text: `${arr.length}명 작성 · 완성 ${arr.filter(([, x]) => x.done).length}명` })),
        h('div', { class: 'muted small', style: 'margin:8px 0 2px', text: '가장 설득력 있다고 고른 렌즈' }), stackBar(best)),
      h('div', { class: 'col3' }, LK.map((k) => col(k, false))));
  }

  /* ---- 사례 사냥 ---- */
  function huntBoard() {
    const list = Object.entries(items).map(([id, v]) => ({ id, owner: v.owner, ...(parse(v) || {}) })).filter((x) => x.title);
    const tally = (id) => { const c = { F: 0, C: 0, S: 0 }, s = { macro: 0, micro: 0 }; for (const v of Object.values(votes[id] || {})) { const x = parse(v); if (x?.l) c[x.l]++; if (x?.s) s[x.s]++; } return { c, s, n: c.F + c.C + c.S }; };
    const spread = (x) => { const { c, n } = tally(x.id); return n ? Math.max(c.F, c.C, c.S) / n : 1; };
    list.sort((a, b) => spread(a) - spread(b));
    if (!list.length) return area.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '학생이 사례를 올리면 여기에 모여요. 의견이 많이 갈린 사례가 위로 와요.' })));
    const card = (x, big) => {
      const T = tally(x.id); const V = content.verdicts?.[x.id] || {};
      const vl = h('select', { style: 'width:auto' }, h('option', { value: '', text: '렌즈' }), LK.map((k) => h('option', { value: k, text: LENS[k].name, selected: V.l === k })));
      const vs = h('select', { style: 'width:auto' }, h('option', { value: '', text: '거시·미시' }), Object.entries(SCALE).map(([k, s]) => h('option', { value: k, text: s.name, selected: V.s === k })));
      const vn = h('input', { type: 'text', maxlength: 200, value: V.note || '', placeholder: '선생님 의견 (학생 화면에 보여요)' });
      return h('div', { class: 'hunt' + (T.n >= 3 && spread(x) <= 0.6 ? ' hot' : '') },
        h('div', { class: 'row small' }, h('b', { text: big ? '' : ctx.name(x.owner) }), h('span', { class: 'muted', text: x.src }), h('span', { class: 'sp' }), T.n >= 3 && spread(x) <= 0.6 ? h('span', { class: 'tag hot-tag', text: '🔥 토론거리' }) : null),
        h('h4', { style: big ? 'font-size:28px' : '', text: x.title }), h('p', { style: `white-space:pre-wrap;margin:4px 0 10px;font-size:${big ? 20 : 14.5}px`, text: x.body }),
        h('div', { class: 'muted small', text: `투표 ${T.n}표 · 🔭 ${T.s.macro} / 🔬 ${T.s.micro}` }), stackBar(T.c),
        h('div', { class: 'row small', style: 'margin-top:6px' }, '올린 학생: ', lensTag(x.l), scaleTag(x.s), x.why ? h('span', { class: 'muted', text: `“${x.why}”` }) : null),
        big ? null : h('div', { class: 'row no-print', style: 'margin-top:10px' }, vl, vs, h('div', { style: 'flex:1;min-width:160px' }, vn),
          h('button', { class: 'btn small primary', type: 'button', text: '의견 저장', onclick: async () => { await set(ref(ctx.db, `${ctx.base}/content/verdicts/${x.id}`), (vl.value || vs.value || vn.value.trim()) ? { l: vl.value || null, s: vs.value || null, note: vn.value.trim() || null } : null); toast('저장했어요'); } }),
          h('button', { class: 'btn small', type: 'button', text: '발표', onclick: () => present('🕵️ 이 사례는 어느 렌즈?', h('div', { style: 'max-width:900px;margin:0 auto' }, card(x, true))) }),
          h('button', { class: 'btn small danger', type: 'button', text: '삭제', onclick: async () => { if (!confirm('이 사례를 지울까요?')) return; await remove(ref(ctx.db, `${ctx.base}/items/${x.id}`)); await remove(ref(ctx.db, `${ctx.base}/comments/${x.id}`)); } })));
    };
    area.replaceChildren(h('p', { class: 'muted small', text: '투표가 많이 갈린 사례부터 보여요. 선생님 의견을 저장하면 학생 화면 카드 아래에 나와요.' }), h('div', { class: 'hunt-grid' }, list.map((x) => card(x, false))));
  }

  /* ---- 좌표판 모아 보기 ---- */
  let bsel = BOARD[0][0];
  function boardAll() {
    const B0 = h('div', { class: 'board guide' });
    const B = h('div', { class: 'bplot' }); B0.append(B);
    LK.forEach((k, r) => B.append(h('div', { class: 'brow', style: `--c:${LENS[k].color};--cs:${LENS[k].soft};top:${r * 33.33}%` }, h('span', { class: 'brow-lab', text: `${LENS[k].ic} ${LENS[k].short}` }))));
    LK.forEach((k, r) => B.append(h('div', { class: 'gzone', style: `top:${r * 33.33}%;left:${LENS[k].scale === 'macro' ? 0 : 50}%;--c:${LENS[k].color}` }, h('span', { text: '교과서 기준 자리' }))));
    B0.append(h('div', { class: 'baxis' }, h('span', { text: '🔭 거시' }), h('span', { text: '미시 🔬' })));
    let n = 0; const rows = { F: 0, C: 0, S: 0 };
    for (const w of Object.values(works)) { const p = w.board?.[bsel]; if (!p) continue; n++; rows[p.r]++; B.append(h('span', { class: 'dotp', style: `left:${p.x}%;top:${LK.indexOf(p.r) * 33.33 + 6 + Math.random() * 22}%;--c:${LENS[p.r].color}` })); }
    const c = caseById(BOARD.find((b) => b[0] === bsel)?.[2]);
    area.replaceChildren(h('div', { class: 'chips board-chips' }, BOARD.map(([id, nm]) => h('button', { type: 'button', class: 'chip-btn' + (id === bsel ? ' on' : ''), text: nm, onclick: () => { bsel = id; boardAll(); } }))),
      h('div', { class: 'panel' }, h('div', { class: 'row' }, h('h3', { style: 'margin:0', text: BOARD.find((b) => b[0] === bsel)[1] }), h('span', { class: 'sp' }), c ? lensTag(c.a) : null, h('button', { class: 'btn small', type: 'button', text: '발표 모드', onclick: () => present('📐 우리 반 좌표판', h('div', { style: 'max-width:1100px;margin:0 auto' }, boardAllClone())) })),
        c ? h('p', { class: 'small muted', text: c.text }) : null, B0, h('p', { class: 'muted small', style: 'margin:8px 0 0', text: `${n}명이 놓았어요 · ${LK.map((k) => `${LENS[k].short} ${rows[k]}`).join(' · ')}` })));
    function boardAllClone() { return B0.cloneNode(true); }
  }

  /* ---- 학생별 ---- */
  function students() {
    const C = allCases(content.cards);
    const arr = Object.entries(ctx.members).sort((a, b) => String(a[1].sid || a[1].name).localeCompare(String(b[1].sid || b[1].name), 'ko'));
    if (!arr.length) return area.replaceChildren(h('p', { class: 'muted', text: '아직 들어온 학생이 없어요.' }));
    const hunts = (u) => Object.values(items).filter((v) => v.owner === u).length;
    area.replaceChildren(h('div', { class: 'panel scroll' }, h('table', { class: 't' },
      h('thead', {}, h('tr', {}, ['학생', '분류', '관점 정답', '거시·미시 정답', '세 렌즈 완성', '사냥', '좌표판', '닮은꼴', ''].map((x) => h('th', { text: x })))),
      h('tbody', {}, arr.map(([u, m]) => { const w = works[u] || {}; const s = Object.values(w.sort || {}); return h('tr', {},
        h('td', {}, h('b', { text: ctx.name(u) })), h('td', { text: `${s.length}/${C.length}` }), h('td', { text: s.length ? Math.round((s.filter((x) => x.ok).length / s.length) * 100) + '%' : '-' }), h('td', { text: s.length ? Math.round((s.filter((x) => x.sok).length / s.length) * 100) + '%' : '-' }),
        h('td', { text: Object.values(w.lens || {}).filter((x) => x.done).length }), h('td', { text: hunts(u) }), h('td', { text: Object.keys(w.board || {}).length }), h('td', { text: Object.keys(w.link || {}).length }),
        h('td', {}, h('button', { class: 'btn small', type: 'button', text: '자세히·피드백', onclick: () => ctx.feedback(u) }))); })))));
  }
  function summary(u) {
    const w = works[u] || {};
    const wrong = allCases(content.cards).filter((c) => w.sort?.[c.id] && !w.sort[c.id].ok);
    const lens = Object.entries(w.lens || {}).filter(([, x]) => x.done);
    return h('div', { class: 'panel', style: 'margin-bottom:12px' },
      h('div', { class: 'row small' }, `분류 ${Object.keys(w.sort || {}).length}개 · 틀린 카드 ${wrong.length}개 · 세 렌즈 완성 ${lens.length}개`),
      wrong.length ? h('div', { style: 'margin-top:8px' }, h('b', { class: 'small', text: '틀린 카드' }), wrong.slice(0, 6).map((c) => h('div', { class: 'row small', style: 'margin-top:4px' }, lensTag(w.sort[c.id].l), '→ 정답', lensTag(c.a), h('span', { class: 'muted', text: c.text.slice(0, 40) + '…' })))) : null,
      lens.slice(0, 2).map(([id, x]) => h('div', { style: 'margin-top:8px' }, h('b', { class: 'small', text: (allPrompts(content.topics).find((p) => p.id === id)?.title || '') }), LK.map((k) => x[k] ? h('p', { class: 'fl small', style: `--c:${LENS[k].color};margin:2px 0`, text: x[k] }) : null))));
  }

  /* ---- 사례·주제 추가 ---- */
  function cardsAdmin() {
    const tx = h('textarea', { maxlength: 300, placeholder: '사례 내용 (예: 학급 회의에서 정한 규칙이 반 분위기를 안정시키는 역할을 한다.)' });
    const al = h('select', { style: 'width:auto' }, LK.map((k) => h('option', { value: k, text: '정답: ' + LENS[k].name })));
    const tt = h('select', { style: 'width:auto' }, Object.entries(TOPICS).filter(([, t2]) => !t2.extra).map(([k, t2]) => h('option', { value: k, text: `${t2.ic} ${t2.name}` })));
    const wy = h('input', { type: 'text', maxlength: 160, placeholder: '해설 (학생이 답한 뒤 보여요)' });
    const pt = h('input', { type: 'text', maxlength: 40, placeholder: '주제 이름 (예: 수능 시험)' });
    const pq = h('input', { type: 'text', maxlength: 120, placeholder: '질문 (예: 수능이라는 제도를 세 렌즈로 바라보세요.)' });
    const cards = Object.entries(content.cards || {}), tops = Object.entries(content.topics || {});
    area.replaceChildren(
      h('form', { class: 'panel', onsubmit: async (e) => { e.preventDefault(); if (tx.value.trim().length < 8) return toast('사례 내용을 적어 주세요'); await set(ref(ctx.db, `${ctx.base}/content/cards/${uid8()}`), { text: tx.value.trim(), a: al.value, t: tt.value, why: wy.value.trim() }); tx.value = wy.value = ''; toast('사례 카드를 넣었어요'); } },
        h('h3', { text: '🃏 사례 카드 추가' }), h('p', { class: 'muted small', style: 'margin-top:-4px', text: '교과서 사례 35개 뒤에 붙어요. 정답이 분명한 사례만 넣어 주세요. 거시·미시는 고른 관점에 맞춰 자동으로 정해져요.' }),
        tx, h('div', { class: 'row', style: 'margin-top:8px' }, al, tt), h('div', { class: 'row', style: 'margin-top:8px' }, h('div', { style: 'flex:1' }, wy), h('button', { class: 'btn primary', type: 'submit', text: '추가' })),
        cards.length ? h('ul', { class: 'small', style: 'margin:12px 0 0;padding-left:18px' }, cards.map(([id, c]) => h('li', { style: 'margin-bottom:4px' }, lensTag(c.a), ' ', c.text, ' ', h('button', { class: 'btn small danger', type: 'button', text: '삭제', onclick: () => remove(ref(ctx.db, `${ctx.base}/content/cards/${id}`)) })))) : null),
      h('form', { class: 'panel', onsubmit: async (e) => { e.preventDefault(); if (!pt.value.trim()) return toast('주제 이름을 적어 주세요'); await set(ref(ctx.db, `${ctx.base}/content/topics/${uid8()}`), { title: pt.value.trim(), q: pq.value.trim() || `${pt.value.trim()}을(를) 세 렌즈로 바라보세요.` }); pt.value = pq.value = ''; toast('주제를 넣었어요'); } },
        h('h3', { text: '🔍 ‘세 렌즈’ 주제 추가' }), h('p', { class: 'muted small', style: 'margin-top:-4px', text: '교과서 주제 8개 뒤에 붙어요. 정해진 답 없이 학생 해석을 모아 비교해요.' }),
        h('div', { class: 'row' }, h('div', { style: 'flex:1;min-width:160px' }, pt), h('div', { style: 'flex:2;min-width:220px' }, pq), h('button', { class: 'btn primary', type: 'submit', text: '추가' })),
        tops.length ? h('ul', { class: 'small', style: 'margin:12px 0 0;padding-left:18px' }, tops.map(([id, c]) => h('li', {}, `${c.title} — ${c.q} `, h('button', { class: 'btn small danger', type: 'button', text: '삭제', onclick: () => remove(ref(ctx.db, `${ctx.base}/content/topics/${id}`)) })))) : null),
      h('div', { class: 'panel' }, h('h3', { text: '🗺️ 주제 연결 지도 (교과서 사례 기준)' }), topicMapSvg(allCases(content.cards), null, null)));
  }
}
