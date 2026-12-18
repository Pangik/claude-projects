// 우리 반 설문 연구소 — 모둠이 양적 연구(질문지법)를 설계하고, 반 친구들이 응답하고, 결과로 가설을 검증한다.
// 근거: 사회와 문화(박윤경 외) Ⅰ-02 양적 연구 절차·가설 성립 요건, Ⅰ-03 질문지 작성 유의 사항, Ⅰ-04 연구 윤리
import { h, toast, bars, stat, present, tabs, steps, uid8, parse, pack, csv, download, ref, set, update, serverTimestamp, PALETTE } from '../core/core.js';

export const app = {
  key: 'survey',
  headline: '가설을 세우고,<br>우리 반에게<br>직접 물어봐요.',
  lead: '모둠이 연구 주제와 가설을 정하고 질문지를 만들면, 선생님 검토(연구 윤리 심의)를 거쳐 친구들이 휴대폰으로 응답해요. 모인 자료로 가설이 맞는지 직접 확인해요.',
  teacherPoints: [['🧪', '모둠별 연구 설계(가설·변수·조작적 정의)를 한눈에'], ['🛡️', '선생님이 연구 윤리 심의 위원이 되어 승인하거나 돌려보내요'], ['📈', '응답이 모이면 문항별 그래프와 교차 분석이 바로 나와요']],
  listHint: '방 하나가 한 반이에요. 그 반의 모둠들이 각자 설문을 만들고 서로 응답해요.',
  defaults: {},
  art() {
    return h('div', { class: 'stack' },
      h('span', { class: 'tag', text: '가설' }),
      h('b', { style: 'font-size:19px', text: '수면 시간이 짧을수록 수업 집중도가 낮을 것이다' }),
      h('div', { class: 'row' }, h('span', { class: 'tag', style: 'background:#e9efff', text: '독립 변수 · 수면 시간' }), h('span', { class: 'tag', style: 'background:#fde9ec', text: '종속 변수 · 수업 집중도' })),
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
const VALUE_WORDS = ['좋다', '나쁘다', '좋은', '나쁜', '해야', '바람직', '옳', '그르'];
const STATUS = { draft: ['작성 중', ''], pending: ['검토 기다림', 'warn'], returned: ['고쳐 오기', 'bad'], open: ['응답 받는 중', 'ok'], closed: ['응답 마감', ''] };
const TYPE = { one: '하나 고르기', scale: '5단계 척도', text: '짧은 글' };
const SCALE = ['전혀 아니다', '아니다', '보통이다', '그렇다', '매우 그렇다'];

export function optionsOf(q) { return q.type === 'scale' ? SCALE : (q.options || []).filter(Boolean); }
function statusTag(st) { const [t, c] = STATUS[st || 'draft']; return h('span', { class: 'tag', style: c === 'ok' ? 'background:#e4f5ec;color:#1f7a55' : c === 'warn' ? 'background:#fff4d6;color:#8a5a00' : c === 'bad' ? 'background:#fde9e7;color:#b4332b' : '', text: t }); }
const newQ = (type = 'one') => ({ id: uid8(), type, text: '', options: type === 'one' ? ['', ''] : [], role: '' });

/* ---------- 결과 계산·그리기 (학생·선생님 같이 씀) ---------- */
// 학생은 review를 쓸 수 없어서, 검토 요청은 설문의 requested 값으로 표시하고 선생님 판단 시각과 비교한다
export function statusOf(it, rv) {
  const s = rv?.status; const sv = parse(it);
  if ((!s || s === 'draft' || s === 'returned') && sv?.requested && (rv?.at || 0) < (it?.updatedAt || 0)) return 'pending';
  return s || 'draft';
}
function answersOf(resp) { return Object.values(resp || {}).map(parse).filter(Boolean); }
export function resultView(sv, resp, { big = false } = {}) {
  const ans = answersOf(resp);
  const box = h('div', { class: 'stack' });
  box.append(h('div', { class: 'stats' }, stat(ans.length, '응답한 사람'), stat(sv.questions.length, '문항 수')));
  if (!ans.length) { box.append(h('p', { class: 'muted', text: '아직 응답이 없어요.' })); return box; }
  const iv = sv.questions.find((q) => q.role === 'iv'), dv = sv.questions.find((q) => q.role === 'dv');
  if (iv && dv && iv.type !== 'text' && dv.type !== 'text') box.append(crossTab(iv, dv, ans, big));
  sv.questions.forEach((q, i) => {
    const p = h('div', { class: 'panel' }, h('h3', { text: `Q${i + 1}. ${q.text}` }));
    if (q.role) p.append(h('span', { class: 'tag', style: 'margin-bottom:8px', text: q.role === 'iv' ? '독립 변수 문항' : '종속 변수 문항' }));
    if (q.type === 'text') {
      const list = ans.map((a) => a[q.id]).filter((v) => typeof v === 'string' && v.trim());
      p.append(list.length ? h('ul', { style: 'margin:0;padding-left:20px' }, list.map((t) => h('li', { text: t }))) : h('p', { class: 'muted', text: '응답 없음' }));
    } else {
      const opts = optionsOf(q);
      const n = opts.map((_, k) => ans.filter((a) => a[q.id] === k).length);
      p.append(bars(opts.map((o, k) => ({ label: o, n: n[k] }))));
      if (q.type === 'scale') {
        const vals = ans.map((a) => a[q.id]).filter((v) => typeof v === 'number');
        if (vals.length) p.append(h('p', { class: 'muted small', style: 'margin:8px 0 0', text: `평균 ${(vals.reduce((t, v) => t + v + 1, 0) / vals.length).toFixed(2)}점 (1 전혀 아니다 ~ 5 매우 그렇다)` }));
      }
    }
    box.append(p);
  });
  return box;
}
function crossTab(iv, dv, ans, big) {
  const io = optionsOf(iv), dO = optionsOf(dv);
  const p = h('div', { class: 'panel', style: 'border:2px solid var(--accentS)' },
    h('h3', { text: '가설 확인: 교차 분석' }),
    h('p', { class: 'muted small', style: 'margin:-4px 0 10px', text: `독립 변수(${iv.text})의 답별로 종속 변수(${dv.text})의 답이 어떻게 나뉘는지 비율로 비교해요.` }));
  for (let i = 0; i < io.length; i++) {
    const grp = ans.filter((a) => a[iv.id] === i);
    const cnt = dO.map((_, k) => grp.filter((a) => a[dv.id] === k).length);
    const tot = cnt.reduce((t, v) => t + v, 0);
    const mean = dv.type === 'scale' && tot ? (grp.reduce((t, a) => t + (typeof a[dv.id] === 'number' ? a[dv.id] + 1 : 0), 0) / tot).toFixed(2) : null;
    p.append(h('div', { style: 'margin:10px 0' },
      h('div', { class: 'row', style: `font-size:${big ? 20 : 15}px` }, h('b', { text: io[i] }), h('span', { class: 'muted', text: `${tot}명${mean ? ` · 평균 ${mean}점` : ''}` })),
      h('div', { class: 'stack-bar', style: big ? 'height:38px' : '' }, cnt.map((c, k) => h('span', { title: `${dO[k]} ${c}명`, style: `width:${tot ? (c / tot) * 100 : 0}%;background:${PALETTE[k % PALETTE.length]}` })))));
  }
  p.append(h('div', { class: 'legend' }, dO.map((o, k) => h('span', {}, h('i', { style: `background:${PALETTE[k % PALETTE.length]}` }), o))));
  p.append(h('p', { class: 'muted small', style: 'margin:10px 0 0', text: '※ 우리 반 응답만으로 얻은 결과라서 다른 집단에 그대로 일반화하기는 어려워요. 두 변수가 함께 변해도 그것만으로 원인이라고 단정할 수는 없어요.' }));
  return p;
}
function designView(sv) {
  const row = (k, v) => v ? h('div', { style: 'margin-bottom:8px' }, h('div', { class: 'muted small', text: k }), h('div', { text: v })) : null;
  return h('div', {},
    row('모둠', [sv.team, sv.members].filter(Boolean).join(' · ')),
    row('연구 주제', sv.topic), row('가설', sv.hypothesis),
    row('독립 변수 · 조작적 정의', sv.iv && `${sv.iv} → ${sv.ivDef || '(정의 없음)'}`),
    row('종속 변수 · 조작적 정의', sv.dv && `${sv.dv} → ${sv.dvDef || '(정의 없음)'}`),
    row('조사 대상', sv.population),
    h('div', { class: 'muted small', text: '질문지' }),
    h('ol', { style: 'margin:4px 0 10px;padding-left:22px' }, (sv.questions || []).map((q) => h('li', { style: 'margin-bottom:6px' },
      h('span', { text: q.text || '(빈 질문)' }), ' ', h('span', { class: 'tag', text: TYPE[q.type] }), q.role ? h('span', { class: 'tag', style: 'margin-left:4px', text: q.role === 'iv' ? '독립 변수' : '종속 변수' }) : null,
      q.type === 'one' ? h('div', { class: 'muted small', text: '보기: ' + optionsOf(q).join(' / ') }) : null))),
    h('div', { class: 'muted small', text: '연구 윤리 점검' }),
    h('ul', { style: 'margin:4px 0;padding-left:20px' }, ETHICS.map(([k, t]) => h('li', { style: sv.ethics?.[k] ? '' : 'color:var(--bad)', text: `${sv.ethics?.[k] ? '✔' : '✘'} ${t}` }))),
    sv.ethicsNote ? row('윤리 보호 방안', sv.ethicsNote) : null);
}
function hypoWarn(t) { const w = VALUE_WORDS.filter((x) => (t || '').includes(x)); return w.length ? `‘${w.join('’, ‘')}’ 같은 표현은 주관적인 평가일 수 있어요. 가설은 ‘~이다’, ‘~가 높아질 것이다’처럼 가치 중립적으로 써요.` : ''; }

/* ---------- 학생 ---------- */
function studentView(ctx) {
  const area = h('div');
  let items = {}, review = {};
  const t = tabs(['🧪 우리 모둠 설문', '📝 친구 설문 응답', '📈 결과와 결론'], (i) => { cur = i; draw(); });
  let cur = 0;
  ctx.root.replaceChildren(t.bar, area);
  let editing = false, busy = false;
  const maybe = () => { if (cur === 0 ? !editing : cur === 1 ? !busy : false) draw(); };
  ctx.sub('items', (v) => { items = v || {}; maybe(); });
  ctx.sub('review', (v) => { review = v || {}; maybe(); });
  const mine = () => Object.entries(items).find(([, it]) => it.owner === ctx.uid);
  function draw() { editing = false; busy = false; [editor, answerList, results][cur](); }

  // 1. 설문 만들기
  function editor() {
    const m = mine();
    const id = m ? m[0] : null;
    const st = id ? statusOf(m[1], review[id]) : 'draft';
    if (!m) {
      area.replaceChildren(h('div', { class: 'panel' },
        h('h3', { text: '우리 모둠 설문 만들기' }),
        h('p', { class: 'muted', text: '모둠에서 한 사람(대표)이 설문을 만들어요. 모둠원 이름은 안에 적을 수 있어요.' }),
        h('button', { class: 'btn primary big', type: 'button', text: '＋ 새 설문 만들기', onclick: async () => {
          const nid = uid8();
          const sv = { team: '', members: '', topic: '', hypothesis: '', iv: '', ivDef: '', dv: '', dvDef: '', population: '우리 반 학생', questions: [newQ('one'), newQ('scale')], ethics: {}, qcheck: {}, requested: false };
          await set(ref(ctx.db, `${ctx.base}/items/${nid}`), { owner: ctx.uid, ...pack(sv) });
        } })));
      return;
    }
    const sv = parse(m[1]);
    const locked = st === 'open' || st === 'closed' || st === 'pending';
    const rv = review[id] || {};
    const head = h('div', { class: 'row', style: 'margin-bottom:10px' }, h('h3', { style: 'font-size:19px', text: sv.topic || '제목 없는 설문' }), statusTag(st));
    const note = rv.note ? h('p', { class: `notice ${st === 'returned' ? 'bad' : ''}`, text: `선생님 의견: ${rv.note}` }) : null;
    if (locked) {
      area.replaceChildren(h('div', { class: 'panel' }, head, note,
        h('p', { class: 'notice', text: st === 'pending' ? '선생님이 연구 계획을 검토하고 있어요. 승인되면 친구들이 응답할 수 있어요.' : st === 'open' ? '친구들이 응답하고 있어요. 결과 탭에서 실시간으로 볼 수 있어요.' : '응답이 마감됐어요. 결과 탭에서 결론을 써 보세요.' }),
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
    const touch = () => { clearTimeout(timer); saveNote.textContent = '저장 중…'; timer = setTimeout(() => saveSv(sv).then(() => { saveNote.textContent = '자동 저장됨'; }), 700); };
    const inp = (key, ph, max = 100) => h('input', { type: 'text', value: sv[key] || '', maxlength: max, placeholder: ph, oninput: (e) => { sv[key] = e.target.value; touch(); } });
    const area2 = (key, ph, max = 400) => h('textarea', { maxlength: max, placeholder: ph, oninput: (e) => { sv[key] = e.target.value; touch(); } }, sv[key] || '');
    const STEPS = ['주제·가설', '변수 정하기', '질문지', '연구 윤리', '검토 요청'];
    function show() {
      const s = [s1, s2, s3, s4, s5][step]();
      body.replaceChildren(steps(STEPS, step), s);
      nav.replaceChildren(
        step ? h('button', { class: 'btn', type: 'button', text: '← 이전', onclick: () => { step--; show(); } }) : null,
        h('span', { class: 'sp' }), saveNote,
        step < 4 ? h('button', { class: 'btn primary', type: 'button', text: '다음 →', onclick: () => { step++; show(); } }) : null);
      window.scrollTo({ top: 0 });
    }
    function s1() {
      const warn = h('p', { class: 'notice warn hidden' });
      const hy = h('textarea', { maxlength: 200, placeholder: '예: 하루 스마트폰 사용 시간이 길수록 수면 시간이 짧을 것이다.', oninput: (e) => { sv.hypothesis = e.target.value; const w = hypoWarn(sv.hypothesis); warn.textContent = w; warn.classList.toggle('hidden', !w); touch(); } }, sv.hypothesis || '');
      const w0 = hypoWarn(sv.hypothesis); if (w0) { warn.textContent = w0; warn.classList.remove('hidden'); }
      return h('div', {},
        h('label', { class: 'field' }, h('span', { text: '모둠 이름' }), inp('team', '예: 3모둠', 30)),
        h('label', { class: 'field' }, h('span', { text: '모둠원' }), inp('members', '예: 김가온, 이나래, 박다솜', 80)),
        h('label', { class: 'field' }, h('span', { text: '연구 주제' }), inp('topic', '예: 고등학생의 스마트폰 사용과 수면 시간', 80)),
        h('label', { class: 'field' }, h('span', { text: '가설' }), hy, h('small', { text: '가설은 독립 변수(원인)와 종속 변수(결과)의 관계를 검증할 수 있게 쓴 잠정적인 결론이에요.' })), warn,
        h('div', { class: 'notice' }, h('b', { text: '가설을 쓸 때 확인해요' }), h('ul', { style: 'margin:4px 0 0;padding-left:20px' },
          h('li', { text: '원인(독립 변수)과 결과(종속 변수)가 분명한가요?' }), h('li', { text: '‘좋다/나쁘다’ 같은 평가 대신 가치 중립적으로 썼나요?' }))));
    }
    function s2() {
      return h('div', {},
        h('div', { class: 'grid2' },
          h('div', { class: 'panel' }, h('h3', { text: '독립 변수 (원인)' }), inp('iv', '예: 스마트폰 사용 시간', 50),
            h('label', { class: 'field', style: 'margin-top:10px' }, h('span', { text: '조작적 정의: 어떻게 잴까요?' }), area2('ivDef', '예: 평일 하루 평균 스마트폰 사용 시간을 2시간 미만 / 2~4시간 / 4시간 이상으로 나누어 묻는다.'))),
          h('div', { class: 'panel' }, h('h3', { text: '종속 변수 (결과)' }), inp('dv', '예: 수면 시간', 50),
            h('label', { class: 'field', style: 'margin-top:10px' }, h('span', { text: '조작적 정의: 어떻게 잴까요?' }), area2('dvDef', '예: 평일 하루 평균 수면 시간을 6시간 미만 / 6~7시간 / 7시간 이상으로 묻는다.')))),
        h('label', { class: 'field', style: 'margin-top:14px' }, h('span', { text: '조사 대상' }), inp('population', '예: 우리 반 학생', 60)),
        h('p', { class: 'notice', text: '조작적 정의는 ‘행복’, ‘집중도’처럼 추상적인 개념을 측정할 수 있는 지표로 바꾸는 거예요. 질문지 문항이 이 정의와 맞아야 해요.' }));
    }
    function s3() {
      const list = h('div', { class: 'stack' });
      const redraw = () => list.replaceChildren(...sv.questions.map((q, i) => qCard(q, i)), addRow());
      function qCard(q, i) {
        const opts = h('div', { class: 'stack' });
        const drawOpts = () => {
          if (q.type === 'scale') return opts.replaceChildren(h('p', { class: 'muted small', style: 'margin:0', text: '보기: ' + SCALE.join(' / ') }));
          if (q.type === 'text') return opts.replaceChildren(h('p', { class: 'muted small', style: 'margin:0', text: '응답자가 짧게 글로 답해요. (교차 분석에는 쓰이지 않아요)' }));
          opts.replaceChildren(...q.options.map((o, k) => h('div', { class: 'row' },
            h('input', { type: 'text', value: o, maxlength: 40, placeholder: `보기 ${k + 1}`, style: 'flex:1', oninput: (e) => { q.options[k] = e.target.value; touch(); } }),
            q.options.length > 2 ? h('button', { class: 'btn small', type: 'button', text: '빼기', 'aria-label': `보기 ${k + 1} 빼기`, onclick: () => { q.options.splice(k, 1); drawOpts(); touch(); } }) : null)),
          q.options.length < 7 ? h('button', { class: 'btn small soft', type: 'button', text: '＋ 보기 추가', onclick: () => { q.options.push(''); drawOpts(); touch(); } }) : null);
        };
        drawOpts();
        const typeSel = h('select', { 'aria-label': '문항 형식', onchange: (e) => { q.type = e.target.value; if (q.type === 'one' && q.options.length < 2) q.options = ['', '']; drawOpts(); touch(); } },
          Object.entries(TYPE).map(([k, v]) => h('option', { value: k, text: v, selected: q.type === k })));
        const roleSel = h('select', { 'aria-label': '변수 역할', onchange: (e) => { const r = e.target.value; if (r) sv.questions.forEach((x) => { if (x.role === r) x.role = ''; }); q.role = r; redraw(); touch(); } },
          [['', '변수 표시 없음'], ['iv', '독립 변수 문항'], ['dv', '종속 변수 문항']].map(([k, v]) => h('option', { value: k, text: v, selected: q.role === k })));
        return h('div', { class: 'panel' },
          h('div', { class: 'row', style: 'margin-bottom:8px' }, h('b', { text: `Q${i + 1}` }), typeSel, roleSel, h('span', { class: 'sp' }),
            sv.questions.length > 1 ? h('button', { class: 'btn small danger', type: 'button', text: '삭제', onclick: () => { sv.questions.splice(i, 1); redraw(); touch(); } }) : null),
          h('input', { type: 'text', value: q.text, maxlength: 120, placeholder: '질문을 적어요', oninput: (e) => { q.text = e.target.value; touch(); }, style: 'margin-bottom:8px' }), opts);
      }
      const addRow = () => sv.questions.length < 12 ? h('div', { class: 'row' }, Object.entries(TYPE).map(([k, v]) => h('button', { class: 'btn soft', type: 'button', text: `＋ ${v}`, onclick: () => { sv.questions.push(newQ(k)); redraw(); touch(); } }))) : h('p', { class: 'muted small', text: '문항은 12개까지 만들 수 있어요.' });
      redraw();
      sv.qcheck = sv.qcheck || {};
      return h('div', {},
        h('p', { class: 'notice', text: '가설을 확인하려면 독립 변수를 재는 문항과 종속 변수를 재는 문항에 표시해 주세요. 결과 화면에서 두 문항을 묶어 교차 분석해 줘요.' }),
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
      if (sv.questions.some((q) => q.type === 'one' && optionsOf(q).length < 2)) probs.push('‘하나 고르기’ 문항은 보기가 2개 이상 있어야 해요.');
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
    async function saveSv(obj, status) {
      await update(ref(ctx.db, `${ctx.base}/items/${id}`), pack(obj));
    }
  }
  async function saveSv(obj) {
    const m = mine(); if (!m) return;
    await update(ref(ctx.db, `${ctx.base}/items/${m[0]}`), pack(obj));
  }

  // 2. 친구 설문 응답
  async function answerList() {
    busy = false;
    const open = Object.entries(items).filter(([id, it]) => statusOf(it, review[id]) === 'open' && it.owner !== ctx.uid);
    if (!open.length) { area.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '지금 응답할 수 있는 설문이 없어요. 선생님이 승인한 설문이 여기에 나타나요.' }))); return; }
    const done = {};
    await Promise.all(open.map(async ([id]) => { try { done[id] = !!(await ctx.load(`responses/${id}/${ctx.uid}`)); } catch { done[id] = false; } }));
    area.replaceChildren(h('div', { class: 'stack' }, open.map(([id, it]) => {
      const sv = parse(it);
      return h('div', { class: 'panel row' }, h('div', { style: 'flex:1' }, h('b', { text: sv.topic }), h('div', { class: 'muted small', text: `${sv.team || '모둠'} · ${sv.questions.length}문항` })),
        done[id] ? h('span', { class: 'tag', style: 'background:#e4f5ec;color:#1f7a55', text: '응답 완료' }) : h('button', { class: 'btn primary', type: 'button', text: '참여하기', onclick: () => respond(id, sv) }));
    })));
  }
  function respond(id, sv) {
    busy = true;
    area.replaceChildren(h('div', { class: 'panel' }, consentCard(sv, {
      yes: () => form(),
      no: () => { toast('참여하지 않기로 했어요'); answerList(); },
    })));
    function form() {
      const ans = {};
      const err = h('p', { class: 'notice warn hidden' });
      area.replaceChildren(h('div', { class: 'panel' }, h('h3', { text: sv.topic }),
        h('p', { class: 'muted small', text: '모르는 문항은 비워 둬도 돼요. 중간에 그만두려면 ‘그만두기’를 누르세요.' }),
        sv.questions.map((q, i) => h('fieldset', { style: 'border:0;padding:0;margin:0 0 18px' },
          h('legend', { style: 'font-weight:700;margin-bottom:8px', text: `Q${i + 1}. ${q.text}` }),
          q.type === 'text'
            ? h('textarea', { maxlength: 300, oninput: (e) => { ans[q.id] = e.target.value.slice(0, 300); } })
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

  // 3. 결과와 결론
  let unsubR = null;
  function results() {
    unsubR?.(); unsubR = null;
    const m = mine();
    if (!m) { area.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '먼저 우리 모둠 설문을 만들어 주세요.' }))); return; }
    const [id, it] = m; const sv = parse(it);
    const resBox = h('div');
    unsubR = ctx.sub(`responses/${id}`, (r) => { if (cur === 2) resBox.replaceChildren(resultView(sv, r)); });
    sv.conclusion = sv.conclusion || {};
    const c = sv.conclusion;
    const sel = h('div', { class: 'row' }, [['support', '가설이 맞는 것으로 보인다 (수용)'], ['reject', '가설과 다른 결과가 나왔다 (기각)'], ['unclear', '판단하기 어렵다']].map(([k, v]) =>
      h('label', { class: 'check', style: 'flex:1;min-width:200px' }, h('input', { type: 'radio', name: 'concl', checked: c.result === k, onchange: () => { c.result = k; } }), h('span', { text: v }))));
    const why = h('textarea', { maxlength: 600, placeholder: '어떤 결과를 보고 그렇게 판단했나요? 숫자(명, %)를 들어 설명해요.' }, c.why || '');
    const lim = h('textarea', { maxlength: 600, placeholder: '예: 우리 반 27명만 조사해서 일반화하기 어렵다. 수면 시간은 스스로 답한 값이라 정확하지 않을 수 있다.' }, c.limits || '');
    area.replaceChildren(
      h('div', { class: 'panel' }, h('div', { class: 'row' }, h('h3', { style: 'margin:0', text: sv.topic }), statusTag(statusOf(it, review[id]))), h('p', { class: 'muted', text: '가설: ' + sv.hypothesis })),
      resBox,
      h('div', { class: 'panel' }, h('h3', { text: '결론 쓰기 (가설 검증)' }), sel,
        h('label', { class: 'field' }, h('span', { text: '근거' }), why),
        h('label', { class: 'field' }, h('span', { text: '연구의 한계' }), lim),
        h('button', { class: 'btn primary', type: 'button', text: '결론 저장', onclick: async () => { c.why = why.value; c.limits = lim.value; await saveSv(sv); toast('저장했어요'); } })));
  }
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
  let items = {}, review = {}, counts = {};
  const statsBox = h('div', { class: 'stats' });
  const listBox = h('div', { class: 'stack' });
  const detail = h('div');
  ctx.root.replaceChildren(
    h('h2', { style: 'font-size:22px;margin-bottom:12px', text: '모둠 설문 현황' }), statsBox,
    h('div', { class: 'row no-print', style: 'margin-bottom:12px' }, h('button', { class: 'btn small', type: 'button', text: '전체 응답 CSV 내려받기', onclick: exportCsv })),
    listBox, detail);
  ctx.sub('items', (v) => { items = v || {}; draw(); });
  ctx.sub('review', (v) => { review = v || {}; draw(); });
  ctx.sub('responses', (v) => { counts = Object.fromEntries(Object.entries(v || {}).map(([k, r]) => [k, Object.keys(r || {}).length])); resp = v || {}; draw(); if (openId) showDetail(openId); });
  ctx.onMembers(() => draw());
  let resp = {}, openId = null;
  const stOf = (id) => statusOf(items[id], review[id]);
  function draw() {
    const ids = Object.keys(items);
    statsBox.replaceChildren(stat(ids.length, '만든 설문'), stat(ids.filter((i) => stOf(i) === 'pending').length, '검토 기다림'), stat(ids.filter((i) => stOf(i) === 'open').length, '응답 받는 중'), stat(Object.values(counts).reduce((t, v) => t + v, 0), '전체 응답 수'));
    if (!ids.length) { listBox.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '아직 만든 설문이 없어요. 학생 화면의 ‘새 설문 만들기’로 모둠 대표가 시작해요.' }))); return; }
    const order = { pending: 0, open: 1, returned: 2, draft: 3, closed: 4 };
    listBox.replaceChildren(...ids.sort((a, b) => order[stOf(a)] - order[stOf(b)]).map((id) => {
      const sv = parse(items[id]) || {};
      return h('div', { class: 'panel row', style: openId === id ? 'border-color:var(--accent)' : '' },
        h('div', { style: 'flex:1' }, h('b', { text: sv.topic || '(제목 없음)' }), h('div', { class: 'muted small', text: `${sv.team || ''} · 대표 ${ctx.name(items[id].owner)} · 응답 ${counts[id] || 0}명` })),
        statusTag(stOf(id)), h('button', { class: 'btn small', type: 'button', text: '열기', onclick: () => showDetail(id) }));
    }));
  }
  function showDetail(id) {
    openId = id;
    const sv = parse(items[id]); if (!sv) return;
    const st = stOf(id);
    const noteIn = h('textarea', { maxlength: 400, placeholder: '학생에게 남길 의견 (예: Q3은 두 가지를 한꺼번에 묻고 있어요.)' }, review[id]?.note || '');
    const setSt = async (status) => { await set(ref(ctx.db, `${ctx.base}/review/${id}`), { status, note: noteIn.value.trim().slice(0, 400), at: serverTimestamp() }); toast('반영했어요'); };
    detail.replaceChildren(h('div', { class: 'panel', style: 'margin-top:16px;border:2px solid var(--accentS)' },
      h('div', { class: 'row' }, h('h3', { style: 'margin:0;font-size:20px', text: sv.topic }), statusTag(st), h('span', { class: 'sp' }), h('button', { class: 'btn small', type: 'button', text: '닫기', onclick: () => { openId = null; detail.replaceChildren(); draw(); } })),
      h('div', { class: 'grid2', style: 'margin-top:12px' },
        h('div', {}, h('h4', { style: 'margin-bottom:8px', text: '연구 계획' }), designView(sv)),
        h('div', {}, h('h4', { style: 'margin-bottom:8px', text: '연구 윤리 심의' }),
          h('p', { class: 'muted small', text: '선생님이 심의 위원이 되어 참여자에게 미칠 위험이 최소화되었는지, 질문지에 문제가 없는지 살펴봐요.' }),
          noteIn,
          h('div', { class: 'row', style: 'margin-top:8px' },
            h('button', { class: 'btn primary', type: 'button', text: '승인 · 응답 받기 시작', onclick: () => setSt('open') }),
            h('button', { class: 'btn', type: 'button', text: '고쳐 오기로 돌려보내기', onclick: () => setSt('returned') }),
            st === 'open' ? h('button', { class: 'btn', type: 'button', text: '응답 마감', onclick: () => setSt('closed') }) : null),
          sv.conclusion?.result ? h('div', { class: 'notice', style: 'margin-top:14px' }, h('b', { text: '모둠 결론: ' + { support: '가설 수용', reject: '가설 기각', unclear: '판단 어려움' }[sv.conclusion.result] }), h('div', { text: sv.conclusion.why || '' }), sv.conclusion.limits ? h('div', { class: 'muted small', text: '한계: ' + sv.conclusion.limits }) : null) : null)),
      h('div', { class: 'row', style: 'margin:16px 0 8px' }, h('h4', { style: 'margin:0', text: '결과' }), h('span', { class: 'sp' }), h('button', { class: 'btn small', type: 'button', text: '발표 모드', onclick: () => present(sv.topic, h('div', { style: 'max-width:1100px;margin:0 auto' }, h('p', { style: 'font-size:22px', text: '가설: ' + sv.hypothesis }), resultView(sv, resp[id], { big: true }))) })),
      resultView(sv, resp[id])));
    draw();
  }
  function exportCsv() {
    const rows = [['설문', '모둠', '응답 번호', '문항', '답']];
    for (const [id, it] of Object.entries(items)) {
      const sv = parse(it); if (!sv) continue;
      answersOf(resp[id]).forEach((a, n) => sv.questions.forEach((q, i) => {
        const v = a[q.id]; if (v == null) return;
        rows.push([sv.topic, sv.team, n + 1, `Q${i + 1}. ${q.text}`, typeof v === 'number' ? optionsOf(q)[v] : v]);
      }));
    }
    download(`설문연구소-${ctx.room}.csv`, csv(rows));
  }
}
