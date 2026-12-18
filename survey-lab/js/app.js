// 우리 반 설문 연구소 — 모둠이 양적 연구(질문지법)를 설계하고, 반 친구들이 응답하고, 결과로 가설을 검증한다.
// 근거: 사회와 문화(박윤경 외) Ⅰ-02 양적 연구 절차·가설 성립 요건, Ⅰ-03 질문지 작성 유의 사항, Ⅰ-04 연구 윤리
import { h, toast, bars, stat, present, tabs, steps, uid8, parse, pack, csv, download, ref, set, update, remove, serverTimestamp, PALETTE } from './core.js';

export const app = {
  key: 'survey',
  headline: '가설을 세우고,<br>우리 반에게<br><em>직접 물어봐요.</em>',
  lead: '모둠이 연구 주제와 가설을 정하고 질문지를 만들면, 선생님의 연구 윤리 심의를 거쳐 친구들이 휴대폰으로 응답해요. 모인 자료로 가설이 맞는지 직접 확인하고 연구 보고서까지 완성해요.',
  teacherPoints: [['🧪', '모둠별 연구 설계(가설·변수·조작적 정의)를 한눈에'], ['🛡️', '선생님이 연구 윤리 심의 위원이 되어 승인하거나 돌려보내요'], ['📈', '응답이 모이면 문항별 그래프와 교차 분석이 바로 나와요']],
  listHint: '방 하나가 한 반이에요. 그 반의 모둠들이 각자 설문을 만들고 서로 응답해요.',
  defaults: { shareResults: false },
  toggles: [{ key: 'shareResults', label: '연구 발표회 열기', hint: '켜면 학생들이 다른 모둠의 결과와 결론을 볼 수 있어요' }],
  features: [
    ['🧪', '5단계 연구 설계', '주제·가설 → 변수와 조작적 정의 → 질문지 → 연구 윤리 점검 → 검토 요청. 가치 판단이 들어간 가설은 바로 알려 줘요.'],
    ['👥', '모둠원이 함께 편집', '대표가 만든 설문에 모둠원이 ‘함께하기’로 들어와 같이 고쳐요.'],
    ['🧾', '다섯 가지 문항 형식', '하나 고르기, 여러 개 고르기, 5단계 척도, 숫자, 짧은 글. 순서도 바꿀 수 있어요.'],
    ['🛡️', '연구 윤리 심의', '선생님이 심의 위원이 되어 승인하거나 의견과 함께 돌려보내요. 응답자는 동의 화면을 먼저 봐요.'],
    ['🗣️', '동료 심의', '응답한 친구가 질문지 작성 유의 사항에 비추어 의견을 남겨요.'],
    ['📈', '교차 분석', '독립 변수 답별로 종속 변수가 어떻게 다른지 비율과 평균으로 비교해요. 다른 문항끼리도 골라서 비교해요.'],
    ['📄', '연구 보고서 자동 완성', '설계·결과·결론·한계를 한 장으로 모아 인쇄하거나 PDF로 저장해요.'],
    ['🎤', '연구 발표회', '선생님이 열면 모든 모둠의 결과와 결론을 서로 볼 수 있어요.'],
  ],
  art() {
    return h('div', { class: 'stack' },
      h('span', { class: 'tag', text: '가설' }),
      h('b', { style: 'font-size:19px', text: '수면 시간이 짧을수록 수업 집중도가 낮을 것이다' }),
      h('div', { class: 'row' }, h('span', { class: 'tag', style: 'background:#e8ecfd', text: '독립 변수 · 수면 시간' }), h('span', { class: 'tag', style: 'background:#fde9ec', text: '종속 변수 · 수업 집중도' })),
      bars([{ label: '6시간 미만', n: 9 }, { label: '6~7시간', n: 12 }, { label: '7시간 이상', n: 6 }]),
      h('p', { class: 'muted small', style: 'margin:0', text: '예시 화면' }));
  },
  teacher: teacherView,
  student: studentView,
};

/* ---------- 교과서 기준 (편집해 정리) ---------- */
const Q_RULES = [
  ['clear', '질문이 분명해서 뜻을 정확히 알 수 있다'],
  ['neutral', '연구자의 생각이나 이해관계가 질문에 들어가 있지 않다 (유도하지 않는다)'],
  ['single', '한 질문에서 한 가지만 묻는다'],
  ['noOverlap', '보기끼리 겹치는 부분이 없다'],
  ['cover', '보기가 모든 경우를 포함해서 누구나 하나를 고를 수 있다'],
];
const ETHICS = [
  ['inform', '참여자에게 연구 목적과 방법을 충분히 알린다'],
  ['consent', '참여자의 자발적 동의를 받고, 원하지 않으면 참여하지 않아도 된다'],
  ['privacy', '이름을 받지 않고, 응답한 사람을 알 수 없게 비밀을 지킨다'],
  ['purpose', '모은 자료를 이 연구 말고 다른 목적으로 쓰지 않는다'],
  ['harm', '참여자에게 상처나 불편을 줄 수 있는 질문을 넣지 않는다'],
  ['honest', '원하는 결과가 나오도록 자료를 고르거나 고치지 않는다'],
];
// 교과서에 나오는 가설 예시 (Ⅰ-02)
const TEMPLATES = [
  { topic: '청소년의 스마트폰 사용과 삶의 만족도', hypothesis: '스마트폰 의존도가 높을수록 삶의 만족도가 낮을 것이다.', iv: '스마트폰 의존도', dv: '삶의 만족도' },
  { topic: '교우 관계와 학교생활 만족도', hypothesis: '교우 관계가 좋을수록 학교생활의 만족도가 높을 것이다.', iv: '교우 관계', dv: '학교생활 만족도' },
];
const VALUE_WORDS = ['좋다', '나쁘다', '좋은', '나쁜', '해야', '바람직', '옳', '그르'];
const STATUS = { draft: ['작성 중', ''], pending: ['검토 기다림', 'warn'], returned: ['고쳐 오기', 'bad'], open: ['응답 받는 중', 'ok'], closed: ['응답 마감', ''] };
const TYPE = { one: '하나 고르기', multi: '여러 개 고르기', scale: '5단계 척도', number: '숫자', text: '짧은 글' };
const SCALE = ['전혀 아니다', '아니다', '보통이다', '그렇다', '매우 그렇다'];
const CATEG = (q) => q && (q.type === 'one' || q.type === 'scale');

export function optionsOf(q) { return q.type === 'scale' ? SCALE : (q.options || []).filter(Boolean); }
function statusTag(st) { const [t, c] = STATUS[st || 'draft']; return h('span', { class: 'tag', style: c === 'ok' ? 'background:#e4f5ec;color:#1f7a55' : c === 'warn' ? 'background:#fff4d6;color:#8a5a00' : c === 'bad' ? 'background:#fde9e7;color:#b4332b' : '', text: t }); }
const newQ = (type = 'one') => ({ id: uid8(), type, text: '', options: type === 'one' || type === 'multi' ? ['', ''] : [], role: '', unit: '' });

// 학생은 review를 쓸 수 없어서, 검토 요청은 설문의 requested 값으로 표시하고 선생님 판단 시각과 비교한다
export function statusOf(it, rv) {
  const s = rv?.status; const sv = parse(it);
  if ((!s || s === 'draft' || s === 'returned') && sv?.requested && (rv?.at || 0) < (it?.updatedAt || 0)) return 'pending';
  return s || 'draft';
}
const canEdit = (it, uid) => it && (it.owner === uid || !!it.editors?.[uid]);

/* ---------- 결과 계산·그리기 ---------- */
function answersOf(resp) { return Object.values(resp || {}).map(parse).filter(Boolean); }
const nums = (ans, q) => ans.map((a) => a[q.id]).filter((v) => typeof v === 'number' && isFinite(v));
function median(a) { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
const fmt = (v) => (Math.round(v * 100) / 100).toLocaleString('ko-KR');
function words(list) {
  const stop = new Set(['그리고', '그래서', '하지만', '그냥', '너무', '정말', '진짜', '있다', '없다', '같다', '것', '수', '때문에', '하는', '있는', '없는']);
  const c = new Map();
  for (const t of list) for (let w of t.split(/[\s.,!?·~"'()\[\]]+/)) {
    w = w.replace(/(은|는|이|가|을|를|에|에서|의|도|로|으로|와|과|랑|이랑|요|다)$/, '');
    if (w.length < 2 || stop.has(w)) continue;
    c.set(w, (c.get(w) || 0) + 1);
  }
  return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
}
export function resultView(sv, resp, { big = false, pick = true } = {}) {
  const ans = answersOf(resp);
  const box = h('div', { class: 'stack' });
  box.append(h('div', { class: 'stats' }, stat(ans.length, '응답한 사람'), sv.target ? stat(`${Math.min(100, Math.round((ans.length / sv.target) * 100))}%`, `목표 ${sv.target}명 중`) : null, stat(sv.questions.length, '문항 수')));
  if (!ans.length) { box.append(h('p', { class: 'muted', text: '아직 응답이 없어요.' })); return box; }
  const iv = sv.questions.find((q) => q.role === 'iv'), dv = sv.questions.find((q) => q.role === 'dv');
  if (CATEG(iv) && dv && (CATEG(dv) || dv.type === 'number')) box.append(crossTab(iv, dv, ans, big, '가설 확인: 교차 분석'));
  if (pick) box.append(freeCross(sv, ans));
  sv.questions.forEach((q, i) => box.append(questionResult(q, i, ans)));
  return box;
}
function questionResult(q, i, ans) {
  const p = h('div', { class: 'panel' }, h('h3', { text: `Q${i + 1}. ${q.text}` }));
  if (q.role) p.append(h('span', { class: 'tag', style: 'margin-bottom:8px', text: q.role === 'iv' ? '독립 변수 문항' : '종속 변수 문항' }));
  if (q.type === 'text') {
    const list = ans.map((a) => a[q.id]).filter((v) => typeof v === 'string' && v.trim());
    const w = words(list);
    if (w.length) p.append(h('div', { style: 'margin-bottom:8px' }, h('div', { class: 'muted small', text: '자주 나온 낱말' }), h('div', { class: 'row', style: 'gap:6px' }, w.map(([t, n]) => h('span', { class: 'tag', style: `font-size:${12 + Math.min(n, 6) * 1.5}px`, text: `${t} ${n}` })))));
    p.append(list.length ? h('ul', { style: 'margin:0;padding-left:20px' }, list.map((t) => h('li', { text: t }))) : h('p', { class: 'muted', text: '응답 없음' }));
  } else if (q.type === 'number') {
    const v = nums(ans, q);
    if (!v.length) { p.append(h('p', { class: 'muted', text: '응답 없음' })); return p; }
    const mn = Math.min(...v), mx = Math.max(...v), avg = v.reduce((t, x) => t + x, 0) / v.length;
    p.append(h('div', { class: 'stats' }, stat(fmt(avg) + (q.unit || ''), '평균'), stat(fmt(median(v)) + (q.unit || ''), '중앙값'), stat(`${fmt(mn)}~${fmt(mx)}`, '가장 작은 값~큰 값'), stat(v.length, '응답 수')));
    const bins = 5, w = (mx - mn) / bins || 1;
    const rows = Array.from({ length: mn === mx ? 1 : bins }, (_, k) => {
      const lo = mn + k * w, hi = k === bins - 1 ? mx : mn + (k + 1) * w;
      return { label: mn === mx ? fmt(mn) : `${fmt(lo)}~${fmt(hi)}`, n: v.filter((x) => (k === bins - 1 ? x >= lo && x <= hi : x >= lo && x < hi)).length };
    });
    p.append(bars(rows));
  } else if (q.type === 'multi') {
    const opts = optionsOf(q);
    const answered = ans.filter((a) => Array.isArray(a[q.id]) && a[q.id].length).length;
    p.append(bars(opts.map((o, k) => ({ label: o, n: ans.filter((a) => Array.isArray(a[q.id]) && a[q.id].includes(k)).length })), { total: answered }),
      h('p', { class: 'muted small', style: 'margin:8px 0 0', text: `이 문항에 답한 ${answered}명 기준 비율이에요. 여러 개를 고를 수 있어 합이 100%를 넘을 수 있어요.` }));
  } else {
    const opts = optionsOf(q);
    p.append(bars(opts.map((o, k) => ({ label: o, n: ans.filter((a) => a[q.id] === k).length }))));
    if (q.type === 'scale') {
      const vals = ans.map((a) => a[q.id]).filter((v) => typeof v === 'number');
      if (vals.length) p.append(h('p', { class: 'muted small', style: 'margin:8px 0 0', text: `평균 ${(vals.reduce((t, v) => t + v + 1, 0) / vals.length).toFixed(2)}점 (1 전혀 아니다 ~ 5 매우 그렇다)` }));
    }
  }
  return p;
}
function crossTab(iv, dv, ans, big, title) {
  const io = optionsOf(iv);
  const p = h('div', { class: 'panel', style: 'border:2px solid var(--accentS)' },
    h('h3', { text: title }),
    h('p', { class: 'muted small', style: 'margin:-4px 0 10px', text: `‘${iv.text}’의 답별로 ‘${dv.text}’의 답이 어떻게 다른지 비교해요.` }));
  if (dv.type === 'number') {
    p.append(bars(io.map((o, i) => { const v = nums(ans.filter((a) => a[iv.id] === i), dv); return { label: `${o} (${v.length}명)`, n: v.length ? Math.round((v.reduce((t, x) => t + x, 0) / v.length) * 100) / 100 : 0 }; }), { total: Math.max(1, ...io.map((_, i) => { const v = nums(ans.filter((a) => a[iv.id] === i), dv); return v.length ? v.reduce((t, x) => t + x, 0) / v.length : 0; })), unit: dv.unit || '' }),
      h('p', { class: 'muted small', style: 'margin:6px 0 0', text: '막대 길이와 숫자는 각 집단의 평균이에요. (오른쪽 %는 가장 큰 평균에 대한 비율)' }));
  } else {
    const dO = optionsOf(dv);
    for (let i = 0; i < io.length; i++) {
      const grp = ans.filter((a) => a[iv.id] === i);
      const cnt = dO.map((_, k) => grp.filter((a) => a[dv.id] === k).length);
      const tot = cnt.reduce((t, v) => t + v, 0);
      const mean = dv.type === 'scale' && tot ? (grp.reduce((t, a) => t + (typeof a[dv.id] === 'number' ? a[dv.id] + 1 : 0), 0) / tot).toFixed(2) : null;
      p.append(h('div', { style: 'margin:10px 0' },
        h('div', { class: 'row', style: `font-size:${big ? 20 : 15}px` }, h('b', { text: io[i] }), h('span', { class: 'muted', text: `${tot}명${mean ? ` · 평균 ${mean}점` : ''}` })),
        h('div', { class: 'stack-bar', style: big ? 'height:38px' : '' }, cnt.map((c, k) => h('span', { title: `${dO[k]} ${c}명 (${tot ? Math.round((c / tot) * 100) : 0}%)`, style: `width:${tot ? (c / tot) * 100 : 0}%;background:${PALETTE[k % PALETTE.length]}` })))));
    }
    p.append(h('div', { class: 'legend' }, dO.map((o, k) => h('span', {}, h('i', { style: `background:${PALETTE[k % PALETTE.length]}` }), o))));
  }
  p.append(h('p', { class: 'muted small', style: 'margin:10px 0 0', text: '※ 우리 반 응답만으로 얻은 결과라서 다른 집단에 그대로 일반화하기는 어려워요. 두 변수가 함께 변해도 그것만으로 원인이라고 단정할 수는 없어요.' }));
  return p;
}
function freeCross(sv, ans) {
  const A = sv.questions.filter(CATEG), B = sv.questions.filter((q) => CATEG(q) || q.type === 'number');
  if (!A.length || B.length < 2) return null;
  const s1 = h('select', { 'aria-label': '기준 문항' }, A.map((q) => h('option', { value: q.id, text: q.text })));
  const s2 = h('select', { 'aria-label': '비교 문항' }, B.map((q) => h('option', { value: q.id, text: q.text })));
  if (B[1]) s2.value = B.find((q) => q.id !== A[0].id)?.id || B[1].id;
  const out = h('div');
  const go = () => { const a = sv.questions.find((q) => q.id === s1.value), b = sv.questions.find((q) => q.id === s2.value); out.replaceChildren(a && b && a.id !== b.id ? crossTab(a, b, ans, false, '직접 고른 교차 분석') : h('p', { class: 'muted small', text: '서로 다른 두 문항을 골라 주세요.' })); };
  s1.onchange = s2.onchange = go;
  return h('details', { class: 'panel' }, h('summary', { style: 'cursor:pointer;font-weight:700', text: '🔀 다른 문항끼리도 비교해 보기' }),
    h('div', { class: 'grid2', style: 'margin:10px 0' }, h('label', { class: 'field' }, h('span', { text: '이 문항의 답별로' }), s1), h('label', { class: 'field' }, h('span', { text: '이 문항을 비교' }), s2)), (go(), out));
}
function designView(sv) {
  const row = (k, v) => v ? h('div', { style: 'margin-bottom:8px' }, h('div', { class: 'muted small', text: k }), h('div', { text: v })) : null;
  return h('div', {},
    row('모둠', [sv.team, sv.members].filter(Boolean).join(' · ')),
    row('연구 주제', sv.topic), row('가설', sv.hypothesis),
    row('독립 변수 · 조작적 정의', sv.iv && `${sv.iv} → ${sv.ivDef || '(정의 없음)'}`),
    row('종속 변수 · 조작적 정의', sv.dv && `${sv.dv} → ${sv.dvDef || '(정의 없음)'}`),
    row('조사 대상 · 목표 인원', [sv.population, sv.target ? `${sv.target}명` : ''].filter(Boolean).join(' · ')),
    h('div', { class: 'muted small', text: '질문지' }),
    h('ol', { style: 'margin:4px 0 10px;padding-left:22px' }, (sv.questions || []).map((q) => h('li', { style: 'margin-bottom:6px' },
      h('span', { text: q.text || '(빈 질문)' }), ' ', h('span', { class: 'tag', text: TYPE[q.type] }), q.role ? h('span', { class: 'tag', style: 'margin-left:4px', text: q.role === 'iv' ? '독립 변수' : '종속 변수' }) : null,
      q.type === 'one' || q.type === 'multi' ? h('div', { class: 'muted small', text: '보기: ' + optionsOf(q).join(' / ') }) : null,
      q.type === 'number' && q.unit ? h('div', { class: 'muted small', text: '단위: ' + q.unit }) : null))),
    h('div', { class: 'muted small', text: '연구 윤리 점검' }),
    h('ul', { style: 'margin:4px 0;padding-left:20px' }, ETHICS.map(([k, t]) => h('li', { style: sv.ethics?.[k] ? '' : 'color:var(--bad)', text: `${sv.ethics?.[k] ? '✔' : '✘'} ${t}` }))),
    sv.ethicsNote ? row('윤리 보호 방안', sv.ethicsNote) : null);
}
function hypoWarn(t) { const w = VALUE_WORDS.filter((x) => (t || '').includes(x)); return w.length ? `‘${w.join('’, ‘')}’ 같은 표현은 주관적인 평가일 수 있어요. 가설은 ‘~이다’, ‘~가 높아질 것이다’처럼 가치 중립적으로 써요.` : ''; }
const CONCL = { support: '가설이 맞는 것으로 보인다 (수용)', reject: '가설과 다른 결과가 나왔다 (기각)', unclear: '판단하기 어렵다' };

// 연구 보고서 (인쇄용)
function reportView(sv, resp, peers) {
  const ans = answersOf(resp);
  const c = sv.conclusion || {};
  return h('div', { class: 'report stack' },
    h('div', { class: 'row no-print' }, h('span', { class: 'sp' }), h('button', { class: 'btn primary', type: 'button', text: '🖨️ 인쇄 · PDF로 저장', onclick: () => window.print() })),
    h('div', { class: 'panel' },
      h('div', { class: 'muted small', text: '사회현상 탐구 보고서' }),
      h('h2', { style: 'font-size:24px;margin:6px 0 4px', text: sv.topic || '(연구 주제)' }),
      h('p', { class: 'muted', style: 'margin:0', text: [sv.team, sv.members].filter(Boolean).join(' · ') })),
    h('div', { class: 'panel' }, h('h3', { text: '1. 연구 설계' }), designView(sv), h('p', { class: 'small', style: 'margin:6px 0 0', text: `연구 방법: 양적 연구 · 질문지법 · 응답 ${ans.length}명` })),
    h('div', {}, h('h3', { style: 'margin:6px 0 10px', text: '2. 연구 결과' }), resultView(sv, resp, { pick: false })),
    h('div', { class: 'panel' }, h('h3', { text: '3. 결론' }), h('p', {}, h('b', { text: CONCL[c.result] || '(아직 쓰지 않음)' })), h('p', { style: 'white-space:pre-wrap', text: c.why || '' }),
      h('h3', { style: 'margin-top:12px', text: '4. 연구의 한계' }), h('p', { style: 'white-space:pre-wrap;margin:0', text: c.limits || '(아직 쓰지 않음)' })),
    peers?.length ? h('div', { class: 'panel' }, h('h3', { text: '부록: 동료 심의 의견' }), h('ul', { style: 'margin:0;padding-left:20px' }, peers.map((p) => h('li', { text: p.comment || '' })))) : null);
}

/* ---------- 학생 ---------- */
function studentView(ctx) {
  let items = {}, review = {}, comments = {};
  let cur = 0, editing = false, busy = false;
  const area = h('div');
  const tabNames = ['🧪 우리 모둠 설문', '📝 친구 설문 응답', '📈 결과와 결론', '📄 연구 보고서', '🎤 연구 발표회'];
  const t = tabs(tabNames, (i) => { cur = i; draw(); });
  ctx.root.replaceChildren(t.bar, area);
  const maybe = () => { if (cur === 0 ? !editing : cur === 1 ? !busy : cur === 4) draw(); };
  ctx.sub('items', (v) => { items = v || {}; maybe(); });
  ctx.sub('review', (v) => { review = v || {}; maybe(); });
  ctx.sub('comments', (v) => { comments = v || {}; });
  ctx.onMeta(() => { if (cur === 4) draw(); });
  const mine = () => Object.entries(items).find(([, it]) => canEdit(it, ctx.uid));
  function draw() { editing = false; busy = false; unsubR?.(); unsubR = null; [editor, answerList, results, report, showcase][cur](); }
  let unsubR = null;
  const peerList = (id) => Object.values(comments[id] || {}).map(parse).filter(Boolean);

  // 1. 설문 만들기
  function editor() {
    const m = mine();
    if (!m) {
      const joinable = Object.entries(items).filter(([id, it]) => ['draft', 'returned'].includes(statusOf(it, review[id])));
      area.replaceChildren(
        h('div', { class: 'panel' }, h('h3', { text: '우리 모둠 설문 만들기' }),
          h('p', { class: 'muted', text: '모둠에서 한 사람(대표)이 설문을 만들고, 다른 모둠원은 아래 ‘함께하기’로 들어와 같이 고쳐요.' }),
          h('button', { class: 'btn primary big', type: 'button', text: '＋ 새 설문 만들기', onclick: async () => {
            const nid = uid8();
            const sv = { team: '', members: ctx.name, topic: '', hypothesis: '', iv: '', ivDef: '', dv: '', dvDef: '', population: '우리 반 학생', target: 0, questions: [newQ('one'), newQ('scale')], ethics: {}, qcheck: {}, requested: false };
            try { await set(ref(ctx.db, `${ctx.base}/items/${nid}`), { owner: ctx.uid, ...pack(sv) }); } catch (e) { console.error(e); toast('만들지 못했어요'); }
          } })),
        joinable.length ? h('div', { class: 'panel' }, h('h3', { text: '모둠 설문에 함께하기' }), h('div', { class: 'stack' }, joinable.map(([id, it]) => {
          const sv = parse(it) || {};
          return h('div', { class: 'row' }, h('div', { style: 'flex:1' }, h('b', { text: sv.team || '(모둠 이름 없음)' }), h('div', { class: 'muted small', text: `${sv.topic || '주제 정하는 중'} · ${sv.members || ''}` })),
            h('button', { class: 'btn', type: 'button', text: '함께하기', onclick: async () => {
              if (!confirm(`‘${sv.team || sv.topic || '이 설문'}’에 모둠원으로 들어갈까요?`)) return;
              try { await set(ref(ctx.db, `${ctx.base}/items/${id}/editors/${ctx.uid}`), true); toast('함께하게 됐어요'); } catch (e) { console.error(e); toast('들어가지 못했어요'); }
            } }));
        }))) : null);
      return;
    }
    const [id, it] = m;
    const sv = parse(it);
    const st = statusOf(it, review[id]);
    const locked = st === 'open' || st === 'closed' || st === 'pending';
    const rv = review[id] || {};
    const nEd = Object.keys(it.editors || {}).length;
    const head = h('div', { class: 'row', style: 'margin-bottom:10px' }, h('h3', { style: 'font-size:19px;margin:0', text: sv.topic || '제목 없는 설문' }), statusTag(st), nEd ? h('span', { class: 'tag', text: `함께 편집 ${nEd + 1}명` }) : null);
    const note = rv.note ? h('p', { class: `notice ${st === 'returned' ? 'bad' : ''}`, text: `선생님 의견: ${rv.note}` }) : null;
    if (locked) {
      area.replaceChildren(h('div', { class: 'panel' }, head, note,
        h('p', { class: 'notice', text: st === 'pending' ? '선생님이 연구 계획을 검토하고 있어요. 승인되면 친구들이 응답할 수 있어요.' : st === 'open' ? '친구들이 응답하고 있어요. ‘결과와 결론’ 탭에서 실시간으로 볼 수 있어요.' : '응답이 마감됐어요. ‘결과와 결론’ 탭에서 결론을 써 보세요.' }),
        designView(sv),
        st === 'pending' ? h('button', { class: 'btn', type: 'button', text: '검토 요청 취소하고 고치기', onclick: async () => { await saveSv({ ...sv, requested: false }); draw(); } }) : null));
      return;
    }
    editing = true;
    sv.requested = false; // 고치는 동안은 검토 요청이 아님 (다시 요청해야 함)
    let step = 0;
    const body = h('div');
    const nav = h('div', { class: 'row', style: 'margin-top:16px' });
    const saveNote = h('span', { class: 'muted small' });
    let timer = null;
    const touch = () => { clearTimeout(timer); saveNote.textContent = '저장 중…'; timer = setTimeout(() => saveSv(sv).then(() => { saveNote.textContent = '자동 저장됨'; }).catch(() => { saveNote.textContent = '저장하지 못했어요'; }), 700); };
    const inp = (key, ph, max = 100) => h('input', { type: 'text', value: sv[key] || '', maxlength: max, placeholder: ph, oninput: (e) => { sv[key] = e.target.value; touch(); } });
    const area2 = (key, ph, max = 400) => h('textarea', { maxlength: max, placeholder: ph, oninput: (e) => { sv[key] = e.target.value; touch(); } }, sv[key] || '');
    const STEPS = ['주제·가설', '변수 정하기', '질문지', '연구 윤리', '검토 요청'];
    function show() {
      body.replaceChildren(steps(STEPS, step), [s1, s2, s3, s4, s5][step]());
      nav.replaceChildren(
        step ? h('button', { class: 'btn', type: 'button', text: '← 이전', onclick: () => { step--; show(); } }) : null,
        h('span', { class: 'sp' }), saveNote,
        step < 4 ? h('button', { class: 'btn primary', type: 'button', text: '다음 →', onclick: () => { step++; show(); } }) : null);
      window.scrollTo({ top: 0 });
    }
    function s1() {
      const warn = h('p', { class: 'notice warn hidden' });
      const hy = h('textarea', { maxlength: 200, placeholder: '예: 하루 스마트폰 사용 시간이 길수록 수면 시간이 짧을 것이다.', oninput: (e) => { sv.hypothesis = e.target.value; chk(); touch(); } }, sv.hypothesis || '');
      const chk = () => { const w = hypoWarn(sv.hypothesis); warn.textContent = w; warn.classList.toggle('hidden', !w); };
      chk();
      return h('div', {},
        h('label', { class: 'field' }, h('span', { text: '모둠 이름' }), inp('team', '예: 3모둠', 30)),
        h('label', { class: 'field' }, h('span', { text: '모둠원' }), inp('members', '예: 김가온, 이나래, 박다솜', 80)),
        h('label', { class: 'field' }, h('span', { text: '연구 주제' }), inp('topic', '예: 고등학생의 스마트폰 사용과 수면 시간', 80)),
        h('label', { class: 'field' }, h('span', { text: '가설' }), hy, h('small', { text: '가설은 독립 변수(원인)와 종속 변수(결과)의 관계를 검증할 수 있게 쓴 잠정적인 결론이에요.' })), warn,
        h('div', { class: 'notice' }, h('b', { text: '가설을 쓸 때 확인해요' }), h('ul', { style: 'margin:4px 0 0;padding-left:20px' },
          h('li', { text: '원인(독립 변수)과 결과(종속 변수)가 분명한가요?' }), h('li', { text: '‘좋다/나쁘다’ 같은 평가 대신 가치 중립적으로 썼나요?' }))),
        h('details', { class: 'panel', style: 'margin-top:10px' }, h('summary', { style: 'cursor:pointer;font-weight:700', text: '💡 교과서 예시로 시작하기' }),
          h('div', { class: 'stack', style: 'margin-top:8px' }, TEMPLATES.map((tp) => h('div', { class: 'row' }, h('div', { style: 'flex:1' }, h('b', { text: tp.hypothesis }), h('div', { class: 'muted small', text: `독립 변수: ${tp.iv} · 종속 변수: ${tp.dv}` })),
            h('button', { class: 'btn small', type: 'button', text: '이걸로 채우기', onclick: () => { Object.assign(sv, tp); touch(); show(); } }))))));
    }
    function s2() {
      return h('div', {},
        h('div', { class: 'grid2' },
          h('div', { class: 'panel' }, h('h3', { text: '독립 변수 (원인)' }), inp('iv', '예: 스마트폰 사용 시간', 50),
            h('label', { class: 'field', style: 'margin-top:10px' }, h('span', { text: '조작적 정의: 어떻게 잴까요?' }), area2('ivDef', '예: 평일 하루 평균 스마트폰 사용 시간을 2시간 미만 / 2~4시간 / 4시간 이상으로 나누어 묻는다.'))),
          h('div', { class: 'panel' }, h('h3', { text: '종속 변수 (결과)' }), inp('dv', '예: 수면 시간', 50),
            h('label', { class: 'field', style: 'margin-top:10px' }, h('span', { text: '조작적 정의: 어떻게 잴까요?' }), area2('dvDef', '예: 평일 하루 평균 수면 시간을 숫자(시간)로 묻는다.')))),
        h('div', { class: 'grid2', style: 'margin-top:14px' },
          h('label', { class: 'field' }, h('span', { text: '조사 대상' }), inp('population', '예: 우리 반 학생', 60)),
          h('label', { class: 'field' }, h('span', { text: '목표 응답 인원 (선택)' }), h('input', { type: 'number', min: 0, max: 500, value: sv.target || '', placeholder: '예: 25', oninput: (e) => { sv.target = Math.max(0, Math.min(500, Number(e.target.value) || 0)); touch(); } }))),
        h('p', { class: 'notice', text: '조작적 정의는 ‘행복’, ‘집중도’처럼 추상적인 개념을 측정할 수 있는 지표로 바꾸는 거예요. 질문지 문항이 이 정의와 맞아야 해요.' }));
    }
    function s3() {
      const list = h('div', { class: 'stack' });
      const redraw = () => list.replaceChildren(...sv.questions.map((q, i) => qCard(q, i)), addRow());
      function qCard(q, i) {
        const opts = h('div', { class: 'stack' });
        const drawOpts = () => {
          if (q.type === 'scale') return opts.replaceChildren(h('p', { class: 'muted small', style: 'margin:0', text: '보기: ' + SCALE.join(' / ') }));
          if (q.type === 'text') return opts.replaceChildren(h('p', { class: 'muted small', style: 'margin:0', text: '응답자가 짧게 글로 답해요. 결과에서 자주 나온 낱말을 보여 줘요.' }));
          if (q.type === 'number') return opts.replaceChildren(h('div', { class: 'row' }, h('span', { class: 'muted small', text: '단위' }), h('input', { type: 'text', maxlength: 10, value: q.unit || '', placeholder: '예: 시간, 분, 회', style: 'max-width:160px', oninput: (e) => { q.unit = e.target.value; touch(); } }), h('span', { class: 'muted small', text: '평균·중앙값과 분포를 보여 줘요.' })));
          opts.replaceChildren(...q.options.map((o, k) => h('div', { class: 'row' },
            h('input', { type: 'text', value: o, maxlength: 40, placeholder: `보기 ${k + 1}`, style: 'flex:1', oninput: (e) => { q.options[k] = e.target.value; touch(); } }),
            q.options.length > 2 ? h('button', { class: 'btn small', type: 'button', text: '빼기', 'aria-label': `보기 ${k + 1} 빼기`, onclick: () => { q.options.splice(k, 1); drawOpts(); touch(); } }) : null)),
          q.options.length < 8 ? h('button', { class: 'btn small soft', type: 'button', text: '＋ 보기 추가', onclick: () => { q.options.push(''); drawOpts(); touch(); } }) : null);
        };
        drawOpts();
        const typeSel = h('select', { 'aria-label': '문항 형식', style: 'width:auto', onchange: (e) => { q.type = e.target.value; if ((q.type === 'one' || q.type === 'multi') && (q.options || []).length < 2) q.options = ['', '']; if (!CATEG(q) && q.role === 'iv') q.role = ''; if (q.type === 'text' || q.type === 'multi') q.role = ''; redraw(); touch(); } },
          Object.entries(TYPE).map(([k, v]) => h('option', { value: k, text: v, selected: q.type === k })));
        const roleOpts = [['', '변수 표시 없음']];
        if (CATEG(q)) roleOpts.push(['iv', '독립 변수 문항']);
        if (CATEG(q) || q.type === 'number') roleOpts.push(['dv', '종속 변수 문항']);
        const roleSel = h('select', { 'aria-label': '변수 역할', style: 'width:auto', onchange: (e) => { const r = e.target.value; if (r) sv.questions.forEach((x) => { if (x.role === r) x.role = ''; }); q.role = r; redraw(); touch(); } },
          roleOpts.map(([k, v]) => h('option', { value: k, text: v, selected: q.role === k })));
        const mv = (d) => { const j = i + d; if (j < 0 || j >= sv.questions.length) return; [sv.questions[i], sv.questions[j]] = [sv.questions[j], sv.questions[i]]; redraw(); touch(); };
        return h('div', { class: 'panel' },
          h('div', { class: 'row', style: 'margin-bottom:8px' }, h('b', { text: `Q${i + 1}` }), typeSel, roleSel, h('span', { class: 'sp' }),
            h('button', { class: 'btn small', type: 'button', text: '↑', 'aria-label': '위로', disabled: i === 0, onclick: () => mv(-1) }),
            h('button', { class: 'btn small', type: 'button', text: '↓', 'aria-label': '아래로', disabled: i === sv.questions.length - 1, onclick: () => mv(1) }),
            sv.questions.length > 1 ? h('button', { class: 'btn small danger', type: 'button', text: '삭제', onclick: () => { sv.questions.splice(i, 1); redraw(); touch(); } }) : null),
          h('input', { type: 'text', value: q.text, maxlength: 120, placeholder: '질문을 적어요', oninput: (e) => { q.text = e.target.value; touch(); }, style: 'margin-bottom:8px' }), opts);
      }
      const addRow = () => sv.questions.length < 15 ? h('div', { class: 'row' }, Object.entries(TYPE).map(([k, v]) => h('button', { class: 'btn soft small', type: 'button', text: `＋ ${v}`, onclick: () => { sv.questions.push(newQ(k)); redraw(); touch(); } }))) : h('p', { class: 'muted small', text: '문항은 15개까지 만들 수 있어요.' });
      redraw();
      sv.qcheck = sv.qcheck || {};
      return h('div', {},
        h('p', { class: 'notice', text: '가설을 확인하려면 독립 변수를 재는 문항(하나 고르기·척도)과 종속 변수를 재는 문항(하나 고르기·척도·숫자)에 표시해 주세요. 결과에서 두 문항을 묶어 교차 분석해 줘요.' }),
        list,
        h('div', { class: 'panel', style: 'margin-top:14px' }, h('h3', { text: '질문지 작성 유의 사항 점검' }),
          Q_RULES.map(([k, txt]) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: sv.qcheck[k], onchange: (e) => { sv.qcheck[k] = e.target.checked; touch(); } }), h('span', { text: txt })))));
    }
    function s4() {
      sv.ethics = sv.ethics || {};
      return h('div', {},
        h('p', { class: 'notice', text: '사람을 대상으로 하는 연구는 참여자의 인권과 복지를 지켜야 해요. 우리 연구가 아래 내용을 지키는지 하나씩 확인해요.' }),
        ETHICS.map(([k, txt]) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: sv.ethics[k], onchange: (e) => { sv.ethics[k] = e.target.checked; touch(); } }), h('span', { text: txt }))),
        h('label', { class: 'field', style: 'margin-top:12px' }, h('span', { text: '참여자를 보호하기 위해 우리가 하는 일 (선택)' }), area2('ethicsNote', '예: 성적이나 가정 형편처럼 민감한 내용은 묻지 않는다. 응답은 수업이 끝나면 지운다.')),
        h('div', { class: 'panel' }, h('h3', { text: '응답자가 처음 보게 될 동의 화면' }), consentCard(sv, null)));
    }
    function s5() {
      const probs = [];
      if (!sv.topic) probs.push('연구 주제를 적어 주세요.');
      if (!sv.hypothesis) probs.push('가설을 적어 주세요.');
      if (!sv.iv || !sv.dv) probs.push('독립 변수와 종속 변수를 정해 주세요.');
      if (sv.questions.some((q) => !q.text.trim())) probs.push('비어 있는 질문이 있어요.');
      if (sv.questions.some((q) => (q.type === 'one' || q.type === 'multi') && optionsOf(q).length < 2)) probs.push('‘고르기’ 문항은 보기가 2개 이상 있어야 해요.');
      if (!sv.questions.some((q) => q.role === 'iv') || !sv.questions.some((q) => q.role === 'dv')) probs.push('독립 변수 문항과 종속 변수 문항을 하나씩 표시해 주세요.');
      const unchecked = ETHICS.filter(([k]) => !sv.ethics?.[k]).length;
      if (unchecked) probs.push(`연구 윤리 점검 ${unchecked}개가 아직 확인되지 않았어요.`);
      return h('div', {},
        h('div', { class: 'panel' }, h('h3', { text: '연구 계획 한눈에 보기' }), designView(sv)),
        probs.length ? h('div', { class: 'notice warn' }, h('b', { text: '검토 요청 전에 고칠 점' }), h('ul', { style: 'margin:4px 0 0;padding-left:20px' }, probs.map((p) => h('li', { text: p })))) : h('p', { class: 'notice ok', text: '준비됐어요. 선생님께 검토를 요청하세요.' }),
        h('button', { class: 'btn primary big', type: 'button', disabled: probs.length > 0 || !ctx.meta.open, text: '선생님께 검토 요청하기', onclick: async () => { await saveSv({ ...sv, requested: true }); toast('검토를 요청했어요'); draw(); } }));
    }
    area.replaceChildren(h('div', { class: 'panel' }, head, note, body, nav));
    show();
    async function saveSv(obj) { await update(ref(ctx.db, `${ctx.base}/items/${id}`), pack(obj)); }
  }
  async function saveSv(obj) { const m = mine(); if (m) await update(ref(ctx.db, `${ctx.base}/items/${m[0]}`), pack(obj)); }

  // 2. 친구 설문 응답
  async function answerList() {
    busy = false;
    const open = Object.entries(items).filter(([id, it]) => statusOf(it, review[id]) === 'open' && !canEdit(it, ctx.uid));
    if (!open.length) { area.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '지금 응답할 수 있는 설문이 없어요. 선생님이 승인한 설문이 여기에 나타나요.' }))); return; }
    const done = {};
    await Promise.all(open.map(async ([id]) => { try { done[id] = !!(await ctx.load(`responses/${id}/${ctx.uid}`)); } catch { done[id] = false; } }));
    if (cur !== 1 || busy) return;
    area.replaceChildren(h('p', { class: 'muted', text: `응답할 수 있는 설문 ${open.length}개 · 응답 완료 ${Object.values(done).filter(Boolean).length}개` }), h('div', { class: 'stack' }, open.map(([id, it]) => {
      const sv = parse(it);
      const reviewed = !!comments[id]?.[ctx.uid];
      return h('div', { class: 'panel row' }, h('div', { style: 'flex:1' }, h('b', { text: sv.topic }), h('div', { class: 'muted small', text: `${sv.team || '모둠'} · ${sv.questions.length}문항` })),
        done[id] ? h('span', { class: 'tag', style: 'background:#e4f5ec;color:#1f7a55', text: '응답 완료' }) : h('button', { class: 'btn primary', type: 'button', text: '참여하기', onclick: () => respond(id, sv) }),
        done[id] ? h('button', { class: 'btn small', type: 'button', text: reviewed ? '심의 의견 고치기' : '🗣️ 동료 심의 의견', onclick: () => peerForm(id, sv) }) : null);
    })));
  }
  function respond(id, sv) {
    busy = true;
    area.replaceChildren(h('div', { class: 'panel' }, consentCard(sv, { yes: () => form(), no: () => { toast('참여하지 않기로 했어요'); answerList(); } })));
    function form() {
      const ans = {};
      const err = h('p', { class: 'notice warn hidden' });
      area.replaceChildren(h('div', { class: 'panel' }, h('h3', { text: sv.topic }),
        h('p', { class: 'muted small', text: '답하기 싫은 문항은 비워 둬도 돼요. 중간에 그만두려면 ‘그만두기’를 누르세요.' }),
        sv.questions.map((q, i) => h('fieldset', { style: 'border:0;padding:0;margin:0 0 18px' },
          h('legend', { style: 'font-weight:700;margin-bottom:8px', text: `Q${i + 1}. ${q.text}${q.type === 'multi' ? ' (여러 개 고르기)' : ''}` }),
          q.type === 'text' ? h('textarea', { maxlength: 300, oninput: (e) => { ans[q.id] = e.target.value.slice(0, 300); } })
            : q.type === 'number' ? h('div', { class: 'row' }, h('input', { type: 'number', step: 'any', style: 'max-width:200px', oninput: (e) => { const v = e.target.value === '' ? null : Number(e.target.value); if (v == null || !isFinite(v)) delete ans[q.id]; else ans[q.id] = v; } }), h('span', { text: q.unit || '' }))
              : q.type === 'multi' ? optionsOf(q).map((o, k) => h('label', { class: 'check' }, h('input', { type: 'checkbox', onchange: (e) => { const s = new Set(ans[q.id] || []); e.target.checked ? s.add(k) : s.delete(k); ans[q.id] = [...s].sort(); } }), h('span', { text: o })))
                : optionsOf(q).map((o, k) => h('label', { class: 'check' }, h('input', { type: 'radio', name: q.id, onchange: () => { ans[q.id] = k; } }), h('span', { text: o }))))),
        err,
        h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', text: '그만두기', onclick: () => answerList() }), h('span', { class: 'sp' }),
          h('button', { class: 'btn primary', type: 'button', text: '응답 제출', onclick: async () => {
            if (!Object.keys(ans).length) { err.textContent = '하나 이상 답해 주세요.'; err.classList.remove('hidden'); return; }
            try { await set(ref(ctx.db, `${ctx.base}/responses/${id}/${ctx.uid}`), pack(ans)); toast('응답했어요. 고마워요!'); answerList(); }
            catch (e) { console.error(e); err.textContent = '제출하지 못했어요. 설문이 마감됐을 수 있어요.'; err.classList.remove('hidden'); }
          } }))));
    }
  }
  function peerForm(id, sv) {
    busy = true;
    const prev = parse(comments[id]?.[ctx.uid]) || { rules: {}, comment: '' };
    const ta = h('textarea', { maxlength: 400, placeholder: '예: Q2의 보기 ‘1~2시간’과 ‘2~3시간’이 겹쳐요. 2시간인 사람은 어디를 골라야 할지 모르겠어요.' }, prev.comment || '');
    area.replaceChildren(h('div', { class: 'panel' }, h('h3', { text: `동료 심의 · ${sv.topic}` }),
      h('p', { class: 'muted small', text: '응답해 보니 질문지가 어땠나요? 의견은 이름 없이 그 모둠과 선생님에게만 보여요.' }),
      Q_RULES.map(([k, txt]) => h('div', { class: 'row', style: 'margin-bottom:6px' }, h('span', { style: 'flex:1', text: txt }),
        h('select', { style: 'width:auto', onchange: (e) => { prev.rules[k] = e.target.value; } }, [['', '-'], ['ok', '잘 지켰어요'], ['fix', '고칠 점 있어요']].map(([v, l]) => h('option', { value: v, text: l, selected: prev.rules[k] === v }))))),
      h('label', { class: 'field', style: 'margin-top:10px' }, h('span', { text: '의견' }), ta),
      h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', text: '취소', onclick: () => answerList() }), h('span', { class: 'sp' }),
        h('button', { class: 'btn primary', type: 'button', text: '의견 보내기', onclick: async () => {
          prev.comment = ta.value.trim();
          try { await set(ref(ctx.db, `${ctx.base}/comments/${id}/${ctx.uid}`), { uid: ctx.uid, ...pack(prev) }); toast('보냈어요'); answerList(); } catch (e) { console.error(e); toast('보내지 못했어요'); }
        } }))));
  }

  // 3. 결과와 결론
  function results() {
    const m = mine();
    if (!m) { area.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '먼저 우리 모둠 설문을 만들거나 함께하기로 들어가 주세요.' }))); return; }
    const [id, it] = m; const sv = parse(it);
    const resBox = h('div');
    unsubR = ctx.sub(`responses/${id}`, (r) => { if (cur === 2) resBox.replaceChildren(resultView(sv, r)); });
    sv.conclusion = sv.conclusion || {};
    const c = sv.conclusion;
    const sel = h('div', { class: 'grid2', style: 'gap:6px' }, Object.entries(CONCL).map(([k, v]) =>
      h('label', { class: 'check', style: 'margin:0' }, h('input', { type: 'radio', name: 'concl', checked: c.result === k, onchange: () => { c.result = k; } }), h('span', { text: v }))));
    const why = h('textarea', { maxlength: 800, placeholder: '어떤 결과를 보고 그렇게 판단했나요? 숫자(명, %, 평균)를 들어 설명해요.' }, c.why || '');
    const lim = h('textarea', { maxlength: 800, placeholder: '예: 우리 반 27명만 조사해서 일반화하기 어렵다. 수면 시간은 스스로 답한 값이라 정확하지 않을 수 있다.' }, c.limits || '');
    const peers = peerList(id);
    area.replaceChildren(
      h('div', { class: 'panel' }, h('div', { class: 'row' }, h('h3', { style: 'margin:0', text: sv.topic }), statusTag(statusOf(it, review[id]))), h('p', { class: 'muted', text: '가설: ' + sv.hypothesis })),
      resBox,
      peers.length ? h('div', { class: 'panel' }, h('h3', { text: `🗣️ 동료 심의 의견 ${peers.length}개` }), peerSummary(peers)) : null,
      h('div', { class: 'panel' }, h('h3', { text: '결론 쓰기 (가설 검증)' }), sel,
        h('label', { class: 'field', style: 'margin-top:10px' }, h('span', { text: '근거' }), why),
        h('label', { class: 'field' }, h('span', { text: '연구의 한계' }), lim),
        h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', text: '결론 저장', onclick: async () => { c.why = why.value; c.limits = lim.value; try { await saveSv(sv); toast('저장했어요'); } catch { toast('저장하지 못했어요'); } } }),
          h('button', { class: 'btn', type: 'button', text: '내 설문 응답 CSV', onclick: async () => { const r = await ctx.load(`responses/${id}`); download(`설문-${sv.team || id}.csv`, csv(rawRows(sv, r))); } }))));
  }
  // 4. 연구 보고서
  function report() {
    const m = mine();
    if (!m) { area.replaceChildren(h('p', { class: 'notice', text: '먼저 우리 모둠 설문을 만들어 주세요.' })); return; }
    const [id, it] = m; const sv = parse(it);
    unsubR = ctx.sub(`responses/${id}`, (r) => { if (cur === 3) area.replaceChildren(reportView(sv, r, peerList(id))); });
  }
  // 5. 연구 발표회
  function showcase() {
    if (!ctx.meta.shareResults) { area.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '선생님이 연구 발표회를 열면 모든 모둠의 결과와 결론을 볼 수 있어요.' }))); return; }
    const list = Object.entries(items).filter(([id, it]) => ['open', 'closed'].includes(statusOf(it, review[id])));
    if (!list.length) { area.replaceChildren(h('p', { class: 'muted', text: '아직 발표할 연구가 없어요.' })); return; }
    const box = h('div');
    const pick = h('select', { style: 'max-width:420px', onchange: () => showOne(pick.value) }, list.map(([id, it]) => h('option', { value: id, text: `${parse(it)?.team || ''} · ${parse(it)?.topic || ''}` })));
    area.replaceChildren(h('div', { class: 'row', style: 'margin-bottom:10px' }, pick), box);
    function showOne(id) {
      unsubR?.();
      const sv = parse(items[id]);
      unsubR = ctx.sub(`responses/${id}`, (r) => { if (cur === 4) box.replaceChildren(reportView(sv, r, [])); });
    }
    showOne(list[0][0]);
  }
}
function peerSummary(peers) {
  return h('div', {},
    h('div', { class: 'stack', style: 'gap:4px;margin-bottom:8px' }, Q_RULES.map(([k, txt]) => {
      const fix = peers.filter((p) => p.rules?.[k] === 'fix').length, ok = peers.filter((p) => p.rules?.[k] === 'ok').length;
      return h('div', { class: 'row small' }, h('span', { style: 'flex:1', text: txt }), h('span', { class: 'tag', style: fix ? 'background:#fde9e7;color:#b4332b' : '', text: `고칠 점 ${fix}` }), h('span', { class: 'tag', text: `잘 지킴 ${ok}` }));
    })),
    h('ul', { style: 'margin:0;padding-left:20px' }, peers.filter((p) => p.comment).map((p) => h('li', { text: p.comment }))));
}
function rawRows(sv, resp) {
  const rows = [['응답 번호', ...sv.questions.map((q, i) => `Q${i + 1}. ${q.text}`)]];
  answersOf(resp).forEach((a, n) => rows.push([n + 1, ...sv.questions.map((q) => {
    const v = a[q.id]; if (v == null) return '';
    if (q.type === 'multi') return (v || []).map((k) => optionsOf(q)[k]).join(' / ');
    if (q.type === 'one' || q.type === 'scale') return optionsOf(q)[v];
    return v;
  })]));
  return rows;
}
function consentCard(sv, act) {
  return h('div', {},
    h('div', { class: 'muted small', text: '연구 참여 안내' }),
    h('h3', { style: 'font-size:20px;margin:4px 0 10px', text: sv.topic || '(연구 주제)' }),
    h('p', { text: `${sv.team || '우리 모둠'}은(는) ‘${sv.hypothesis || '(가설)'}’라는 가설을 확인하려고 ${sv.population || '우리 반 학생'}에게 ${sv.questions?.length || 0}개 문항을 물어보려고 해요.` }),
    h('ul', { style: 'padding-left:20px' },
      h('li', { text: '이름은 받지 않아요. 누가 어떻게 답했는지는 모둠원도 알 수 없어요.' }),
      h('li', { text: '응답은 이 수업의 연구에만 써요.' }),
      h('li', { text: '참여하지 않아도 괜찮고, 답하다가 그만둘 수도 있어요. 답하기 싫은 문항은 비워도 돼요.' })),
    sv.ethicsNote ? h('p', { class: 'muted small', text: '모둠이 정한 보호 방안: ' + sv.ethicsNote }) : null,
    act ? h('div', { class: 'row', style: 'margin-top:12px' },
      h('button', { class: 'btn', type: 'button', text: '참여하지 않기', onclick: act.no }), h('span', { class: 'sp' }),
      h('button', { class: 'btn primary', type: 'button', text: '내용을 읽었고, 참여에 동의해요', onclick: act.yes })) : null);
}

/* ---------- 선생님 ---------- */
function teacherView(ctx) {
  let items = {}, review = {}, counts = {}, resp = {}, comments = {}, openId = null;
  const statsBox = h('div', { class: 'stats' });
  const listBox = h('div', { class: 'stack' });
  const detail = h('div');
  ctx.root.replaceChildren(
    h('h2', { style: 'font-size:22px;margin-bottom:12px', text: '모둠 설문 현황' }), statsBox,
    h('div', { class: 'row no-print', style: 'margin-bottom:12px' },
      h('button', { class: 'btn small', type: 'button', text: '전체 응답 CSV 내려받기', onclick: exportCsv }),
      h('button', { class: 'btn small', type: 'button', text: '검토 기다리는 설문 모두 승인', onclick: approveAll })),
    listBox, detail);
  ctx.sub('items', (v) => { items = v || {}; draw(); if (openId) showDetail(openId); });
  ctx.sub('review', (v) => { review = v || {}; draw(); });
  ctx.sub('comments', (v) => { comments = v || {}; if (openId) showDetail(openId); });
  ctx.sub('responses', (v) => { resp = v || {}; counts = Object.fromEntries(Object.entries(resp).map(([k, r]) => [k, Object.keys(r || {}).length])); draw(); if (openId) showDetail(openId); });
  ctx.onMembers(() => draw());
  const stOf = (id) => statusOf(items[id], review[id]);
  const editorsOf = (it) => [it.owner, ...Object.keys(it.editors || {})].map((u) => ctx.name(u)).join(', ');
  function draw() {
    const ids = Object.keys(items);
    statsBox.replaceChildren(stat(ids.length, '만든 설문'), stat(ids.filter((i) => stOf(i) === 'pending').length, '검토 기다림'), stat(ids.filter((i) => stOf(i) === 'open').length, '응답 받는 중'), stat(Object.values(counts).reduce((t, v) => t + v, 0), '전체 응답 수'));
    if (!ids.length) { listBox.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '아직 만든 설문이 없어요. 학생 화면의 ‘새 설문 만들기’로 모둠 대표가 시작해요.' }))); return; }
    const order = { pending: 0, open: 1, returned: 2, draft: 3, closed: 4 };
    listBox.replaceChildren(...ids.sort((a, b) => order[stOf(a)] - order[stOf(b)]).map((id) => {
      const sv = parse(items[id]) || {};
      return h('div', { class: 'panel row', style: openId === id ? 'border-color:var(--accent)' : '' },
        h('div', { style: 'flex:1' }, h('b', { text: sv.topic || '(제목 없음)' }), h('div', { class: 'muted small', text: `${sv.team || ''} · ${editorsOf(items[id])} · 응답 ${counts[id] || 0}명${sv.target ? `/${sv.target}` : ''}` })),
        statusTag(stOf(id)), h('button', { class: 'btn small', type: 'button', text: '열기', onclick: () => showDetail(id) }));
    }));
  }
  async function setSt(id, status, note) { await set(ref(ctx.db, `${ctx.base}/review/${id}`), { status, note: (note || '').slice(0, 400), at: serverTimestamp() }); }
  async function approveAll() {
    const ids = Object.keys(items).filter((i) => stOf(i) === 'pending');
    if (!ids.length) return toast('검토를 기다리는 설문이 없어요');
    if (!confirm(`${ids.length}개 설문을 모두 승인할까요?`)) return;
    for (const id of ids) await setSt(id, 'open', review[id]?.note || '');
    toast('승인했어요');
  }
  function showDetail(id) {
    openId = id;
    const sv = parse(items[id]); if (!sv) return;
    const st = stOf(id);
    const noteIn = h('textarea', { maxlength: 400, placeholder: '학생에게 남길 의견 (예: Q3은 두 가지를 한꺼번에 묻고 있어요.)' }, review[id]?.note || '');
    const go = async (s) => { await setSt(id, s, noteIn.value.trim()); toast('반영했어요'); };
    const peers = Object.values(comments[id] || {}).map(parse).filter(Boolean);
    const rawBox = h('div');
    const raw = () => {
      const entries = Object.entries(resp[id] || {});
      rawBox.replaceChildren(h('details', {}, h('summary', { style: 'cursor:pointer;font-weight:700', text: `응답 원자료 ${entries.length}개 (이상한 응답 지우기)` }),
        h('div', { class: 'scroll', style: 'margin-top:8px' }, h('table', { class: 't' }, h('thead', {}, h('tr', {}, h('th', { text: '#' }), sv.questions.map((q, i) => h('th', { text: `Q${i + 1}` })), h('th', { text: '' }))),
          h('tbody', {}, entries.map(([uid, v], n) => { const a = parse(v) || {}; return h('tr', {}, h('td', { text: n + 1 }), sv.questions.map((q) => { const x = a[q.id]; return h('td', { class: 'small', text: x == null ? '' : q.type === 'multi' ? (x || []).map((k) => optionsOf(q)[k]).join('/') : (q.type === 'one' || q.type === 'scale') ? optionsOf(q)[x] : String(x) }); }),
            h('td', {}, h('button', { class: 'btn small danger', type: 'button', text: '지우기', onclick: async () => { if (confirm('이 응답을 지울까요?')) await remove(ref(ctx.db, `${ctx.base}/responses/${id}/${uid}`)); } }))); }))))));
    };
    raw();
    detail.replaceChildren(h('div', { class: 'panel', style: 'margin-top:16px;border:2px solid var(--accentS)' },
      h('div', { class: 'row' }, h('h3', { style: 'margin:0;font-size:20px', text: sv.topic }), statusTag(st), h('span', { class: 'sp' }),
        h('button', { class: 'btn small', type: 'button', text: '보고서 보기', onclick: () => present(sv.topic, h('div', { style: 'max-width:980px;margin:0 auto' }, reportView(sv, resp[id], peers))) }),
        h('button', { class: 'btn small', type: 'button', text: '닫기', onclick: () => { openId = null; detail.replaceChildren(); draw(); } })),
      h('div', { class: 'grid2', style: 'margin-top:12px' },
        h('div', {}, h('h4', { style: 'margin-bottom:8px', text: '연구 계획' }), designView(sv), h('p', { class: 'muted small', text: `질문지 유의 사항 자가 점검: ${Q_RULES.filter(([k]) => sv.qcheck?.[k]).length}/${Q_RULES.length}` })),
        h('div', {}, h('h4', { style: 'margin-bottom:8px', text: '연구 윤리 심의' }),
          h('p', { class: 'muted small', text: '선생님이 심의 위원이 되어 참여자에게 미칠 위험이 최소화되었는지, 질문지에 문제가 없는지 살펴봐요.' }),
          noteIn,
          h('div', { class: 'row', style: 'margin-top:8px' },
            h('button', { class: 'btn primary', type: 'button', text: '승인 · 응답 받기 시작', onclick: () => go('open') }),
            h('button', { class: 'btn', type: 'button', text: '고쳐 오기로 돌려보내기', onclick: () => go('returned') }),
            st === 'open' ? h('button', { class: 'btn', type: 'button', text: '응답 마감', onclick: () => go('closed') }) : null,
            st === 'closed' ? h('button', { class: 'btn', type: 'button', text: '응답 다시 받기', onclick: () => go('open') }) : null),
          sv.conclusion?.result ? h('div', { class: 'notice', style: 'margin-top:14px' }, h('b', { text: '모둠 결론: ' + CONCL[sv.conclusion.result] }), h('div', { text: sv.conclusion.why || '' }), sv.conclusion.limits ? h('div', { class: 'muted small', text: '한계: ' + sv.conclusion.limits }) : null) : null,
          peers.length ? h('div', { style: 'margin-top:14px' }, h('h4', { style: 'margin-bottom:6px', text: `동료 심의 의견 ${peers.length}개` }), peerSummary(peers)) : null)),
      h('div', { class: 'row', style: 'margin:16px 0 8px' }, h('h4', { style: 'margin:0', text: '결과' }), h('span', { class: 'sp' }), h('button', { class: 'btn small', type: 'button', text: '발표 모드', onclick: () => present(sv.topic, h('div', { style: 'max-width:1100px;margin:0 auto' }, h('p', { style: 'font-size:22px', text: '가설: ' + sv.hypothesis }), resultView(sv, resp[id], { big: true, pick: false }))) })),
      resultView(sv, resp[id]), rawBox));
    draw();
  }
  function exportCsv() {
    const rows = [['설문', '모둠', '응답 번호', '문항', '답']];
    for (const [id, it] of Object.entries(items)) {
      const sv = parse(it); if (!sv) continue;
      rawRows(sv, resp[id]).slice(1).forEach((r) => sv.questions.forEach((q, i) => { if (r[i + 1] !== '') rows.push([sv.topic, sv.team, r[0], `Q${i + 1}. ${q.text}`, r[i + 1]]); }));
    }
    download(`설문연구소-${ctx.room}.csv`, csv(rows));
  }
}
