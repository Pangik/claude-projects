// 미디어 메시지 해부실 — 미디어 메시지를 비판적으로 분석하고 대안적 메시지를 만들어 공유한다.
// 근거: 사회와 문화(박윤경 외) Ⅲ-02 미디어 효과와 미디어 메시지 (122~131쪽)
import { h, toast, bars, stat, present, tabs, uid8, parse, pack, csv, download, nick, ref, set, remove, PALETTE } from './core.js';

export const app = {
  key: 'media',
  headline: '그 광고, 그 기사,<br><em>누가 왜</em> 만들었을까?',
  lead: '광고·기사·SNS 글을 사실, 의도, 영향, 가치의 네 가지 눈으로 뜯어보고, 팩트체크 기록을 남겨요. 문제를 고친 나만의 대안 메시지를 만들어 반 갤러리에 올리고 서로 공감과 댓글을 나눠요.',
  teacherPoints: [['📰', '분석할 자료(광고·기사·SNS 글)를 올리고 학생 제보도 받아요'], ['🔎', '학생들이 찾은 문제 유형과 판단이 실시간으로 모여요'], ['🖼️', '대안 메시지 갤러리를 열고, 추천하고, 슬라이드로 함께 봐요']],
  listHint: '방을 만들면 연습용 가상 예시 3개가 들어 있어요. 수업에 쓸 실제 자료는 방 안에서 직접 추가해요.',
  defaults: { gallery: false, share: false },
  toggles: [
    { key: 'share', label: '친구 분석 비교 열기', hint: '켜면 학생들이 자료별로 반 전체의 판단 분포를 볼 수 있어요' },
    { key: 'gallery', label: '대안 메시지 갤러리 열기', hint: '켜면 학생들이 서로의 대안 메시지를 보고 공감·댓글을 달 수 있어요' },
  ],
  features: [
    ['📰', '자료 올리기', '광고 문구, 기사 제목, SNS 글, 영상 장면 설명을 올려요. 이미지 주소와 원문 링크도 붙일 수 있어요.'],
    ['🔎', '네 가지 눈으로 분석', '사실 여부 · 의도 · 영향 · 가치 + 문제 유형(조작, 상업성, 선정성, 편향, 고정 관념, 차별·혐오)'],
    ['✅', '팩트체크 기록표', '확인할 주장, 확인 방법, 확인 결과를 한 줄씩 남겨요.'],
    ['📊', '친구 분석 비교', '선생님이 열면 같은 자료를 반 친구들이 어떻게 판단했는지 분포로 비교해요.'],
    ['🧠', '미디어 효과 이론 퀴즈', '침묵의 나선, 문화 배양, 프레이밍, 의제 설정을 사례로 익혀요.'],
    ['✍️', '대안 메시지 3개까지', 'SNS 카드 뉴스 또는 옴부즈맨 시정 요청 글. 올리기 전 점검 질문이 나와요.'],
    ['💬', '갤러리 공감·댓글', '익명 이름으로 공감하고 댓글을 달아요. 선생님은 추천 표시와 슬라이드 발표를 해요.'],
    ['📮', '학생 자료 제보', '학생이 찾은 문제적 미디어 메시지를 제보하면 선생님이 골라 분석 자료로 올려요.'],
  ],
  async onCreate({ db, base }) {
    const mats = {};
    SAMPLES.forEach((m, i) => { mats['s' + i] = { ...m, order: i }; });
    await set(ref(db, base + '/content/materials'), mats);
  },
  art() {
    return h('div', {},
      h('div', { class: 'panel', style: 'background:#fff7f8' }, h('span', { class: 'tag', text: '광고 · 수업용 가상 예시' }), h('p', { style: 'font-weight:800;font-size:18px;margin:8px 0', text: '“이거 하나면 밤샘 공부도 거뜬! 상위 1%의 선택”' })),
      h('div', { class: 'row', style: 'margin-top:10px' }, ['상업성', '과장', '확인 필요'].map((t) => h('span', { class: 'tag', style: 'background:#fde9ec', text: t }))),
      h('div', { class: 'panel', style: 'margin-top:10px;background:#eef8f5' }, h('b', { text: '대안 메시지' }), h('p', { style: 'margin:4px 0 0', text: '“카페인은 잠깐 깨우지만, 기억은 잠잘 때 정리돼요.”' })));
  },
  teacher: teacherView,
  student: studentView,
};

/* ---------- 분석 기준 (교과서 내용을 편집해 정리) ---------- */
const LENS = [
  { key: 'fact', icon: '①', title: '사실 여부', q: '전달하는 내용이 사실인가요? 사실을 꾸미거나 부정확한 내용은 없나요?', opts: { true: '대체로 사실이다', mixed: '사실과 과장·의견이 섞였다', false: '사실이 아니거나 조작됐다', unknown: '지금은 확인할 수 없다' }, ph: '왜 그렇게 판단했나요?' },
  { key: 'intent', icon: '②', title: '의도', q: '누가 만들었고, 어떤 목적으로 만들었을까요?', opts: { info: '정보 전달', sell: '상품 판매·광고', opinion: '특정 의견으로 설득', click: '관심·조회 수 끌기', fun: '재미·오락' }, ph: '만든 사람(기관)과 그렇게 생각한 근거' },
  { key: 'effect', icon: '③', title: '영향', q: '이 메시지는 개인과 사회에 어떤 영향을 줄까요?', ph: '예: 청소년이 카페인 음료를 많이 마시게 될 수 있다' },
  { key: 'value', icon: '④', title: '가치', q: '인간의 존엄성과 평등 같은 보편 가치에 어긋나지 않나요?', opts: { ok: '어긋나지 않는다', some: '조금 어긋난다', bad: '분명히 어긋난다' }, ph: '어떤 사람이나 집단을 어떻게 그리고 있나요?' },
];
export const PROBLEMS = { fake: '조작·가짜 뉴스', commercial: '상업성', sensational: '선정성(자극적 내용)', bias: '편향·현실 왜곡', stereotype: '고정 관념·편견', discrim: '차별·혐오', none: '특별한 문제 없음' };
const THEORIES = {
  spiral: ['침묵의 나선 이론', '미디어가 다수 의견처럼 보여 주는 쪽으로 여론이 쏠리고, 소수라고 느낀 사람은 의견을 말하지 않게 된다'],
  cultivation: ['문화 배양 이론', '미디어에 오래 노출되면 미디어가 그린 세계를 현실처럼 받아들이게 된다'],
  framing: ['프레이밍 이론', '미디어가 사회현상을 보여 주는 방식(틀)이 사람들의 해석에 영향을 준다'],
  agenda: ['의제 설정 이론', '미디어가 자주, 크게 다루는 문제를 사람들이 중요한 문제로 여기게 된다'],
};
// 이론 퀴즈용 가상 사례 (수업용으로 만든 상황)
const TQUIZ = [
  { id: 't1', text: '여러 방송이 며칠 동안 같은 사건을 첫 기사로 다루자, 사람들이 그 문제를 요즘 가장 중요한 사회 문제로 꼽았다.', ans: 'agenda' },
  { id: 't2', text: '댓글 창에 한쪽 의견만 가득하자, 다른 생각을 가진 학생이 자기 의견을 쓰지 않고 창을 닫았다.', ans: 'spiral' },
  { id: 't3', text: '범죄 드라마를 몇 년 동안 즐겨 본 사람이 실제 통계보다 우리 동네에 범죄가 훨씬 많다고 느꼈다.', ans: 'cultivation' },
  { id: 't4', text: '같은 집회를 ‘교통 혼잡’ 중심으로 보도한 기사와 ‘참가자들의 요구’ 중심으로 보도한 기사를 읽은 사람들의 생각이 서로 달랐다.', ans: 'framing' },
  { id: 't5', text: '드라마 속 직장인들이 늘 넓은 사무실에서 여유롭게 일하는 모습을 오래 본 학생이 실제 직장도 그럴 것이라고 기대했다.', ans: 'cultivation' },
  { id: 't6', text: '선거 전 여론 조사 보도에서 한 후보가 크게 앞선다는 소식이 이어지자, 다른 후보 지지자들이 주변에 지지 의사를 잘 밝히지 않게 되었다.', ans: 'spiral' },
];
const KIND = { ad: '광고', news: '기사', sns: 'SNS 글', video: '영상', etc: '기타' };
const COLORS = ['#e9efff', '#fde9ec', '#e4f5ec', '#fff4d6', '#efe9fb', '#ffeede'];
const SRC = '사회와 문화(박윤경 외) Ⅲ-02 미디어 효과와 미디어 메시지의 내용을 바탕으로 정리';
const FCR = { ok: '사실로 확인', no: '사실이 아님', part: '일부만 사실', unk: '확인 못 함' };
const MAX_ALT = 3;

// 연습용 가상 예시 (실제 상품·언론사·인물이 아님)
const SAMPLES = [
  { kind: 'ad', title: '에너지 음료 광고', body: '“이거 하나면 밤샘 공부도 거뜬! 시험 기간 상위 1% 학생들의 선택.”\n화면에는 교복을 입은 학생이 음료를 마시고 밤새 공부한 뒤 1등 성적표를 받는 장면이 나온다. 화면 아래 작은 글씨: 고카페인 함유, 어린이·임산부 섭취 주의.', source: '수업용 가상 예시' },
  { kind: 'news', title: '자극적인 기사 제목', body: '제목: “충격! 요즘 10대, 하루 10시간 스마트폰… 이대로 괜찮나”\n본문에는 한 학생의 사례만 소개되어 있고, 조사 기관이나 조사 대상 수는 나오지 않는다.', source: '수업용 가상 예시' },
  { kind: 'sns', title: '단체 대화방에 퍼진 글', body: '“[긴급] ○○동에 외국인 노동자들이 늘어나서 밤에 다니기 무섭대요. 주변에 꼭 공유해 주세요!!”\n글을 처음 쓴 사람이 누구인지, 어떤 사건이 있었는지는 나와 있지 않다.', source: '수업용 가상 예시' },
];
const emptyA = () => ({ fact: '', factWhy: '', intent: '', intentWhy: '', effect: '', value: '', valueWhy: '', problems: [], theory: '', theoryWhy: '', checks: [] });
const isHttp = (u) => /^https:\/\//.test(u || '');

/* ---------- 학생 ---------- */
function studentView(ctx) {
  let mats = {}, W = { analyses: {}, alts: [], tquiz: {} }, pubs = {}, likes = {}, comments = {}, stars = {}, shared = {};
  let cur = 0, timer = null, picked = null, editing = -1;
  const saveNote = h('span', { class: 'muted small' });
  const summary = () => Object.fromEntries(Object.entries(W.analyses).map(([k, a]) => [k, { fact: a.fact, intent: a.intent, value: a.value, problems: a.problems }]));
  const save = () => { clearTimeout(timer); saveNote.textContent = '저장 중…'; timer = setTimeout(async () => { try { await ctx.save(`work/${ctx.uid}`, W); await ctx.save(`shared/${ctx.uid}`, summary()); saveNote.textContent = '자동 저장됨'; } catch { saveNote.textContent = '저장하지 못했어요'; } }, 600); };
  const area = h('div');
  const t = tabs(['🔎 분석하기', '🧠 이론 퀴즈', '✍️ 대안 메시지', '🖼️ 갤러리', '📮 자료 제보', '📖 개념 정리'], (i) => { cur = i; draw(); });
  ctx.root.replaceChildren(h('div', { class: 'row' }, h('span', { class: 'sp' }), saveNote), t.bar, area);
  ctx.load(`work/${ctx.uid}`).then((v) => { W = { ...W, ...(parse(v) || {}) }; W.analyses = W.analyses || {}; W.alts = W.alts || []; W.tquiz = W.tquiz || {}; draw(); });
  ctx.sub('content/materials', (v) => { mats = v || {}; if (cur === 0 && !picked) draw(); });
  ctx.sub('content/stars', (v) => { stars = v || {}; if (cur === 3) draw(); });
  ctx.sub('comments', (v) => { comments = v || {}; if (cur === 3) draw(); });
  ctx.sub('likes', (v) => { likes = v || {}; if (cur === 3) draw(); });
  let unsubG = null, unsubS = null;
  ctx.onMeta((m) => {
    if (m.gallery && !unsubG) unsubG = ctx.sub('pub', (v) => { pubs = v || {}; if (cur === 3) draw(); });
    if (!m.gallery && unsubG) { unsubG(); unsubG = null; pubs = {}; }
    if (m.share && !unsubS) unsubS = ctx.sub('shared', (v) => { shared = v || {}; });
    if (!m.share && unsubS) { unsubS(); unsubS = null; shared = {}; }
    if (cur === 3) draw();
  });
  const matList = () => Object.entries(mats).sort((a, b) => (a[1].order ?? 99) - (b[1].order ?? 99));
  function draw() { [analyze, tquiz, alt, gallery, report, () => area.replaceChildren(conceptPanel())][cur](); }

  function analyze() {
    if (!picked || !mats[picked]) {
      picked = null;
      const L = matList();
      area.replaceChildren(h('p', { class: 'muted', text: '분석할 자료를 골라요.' }), h('div', { class: 'stack' }, L.length ? L.map(([id, m]) => h('div', { class: 'panel row' },
        h('div', { style: 'flex:1' }, h('span', { class: 'tag', text: KIND[m.kind] || '자료' }), ' ', h('b', { text: m.title }), h('div', { class: 'muted small', text: m.source || '' })),
        W.analyses[id]?.fact ? h('span', { class: 'tag', style: 'background:#e4f5ec;color:#1f7a55', text: '분석함' }) : null,
        h('button', { class: 'btn primary', type: 'button', text: W.analyses[id]?.fact ? '다시 보기' : '분석 시작', onclick: () => { picked = id; analyze(); } }))) : [h('p', { class: 'notice', text: '선생님이 아직 자료를 올리지 않았어요.' })]));
      return;
    }
    const m = mats[picked];
    const A = W.analyses[picked] = { ...emptyA(), ...(W.analyses[picked] || {}) };
    const radios = (key, opts) => h('div', { class: 'grid2', style: 'gap:6px' }, Object.entries(opts).map(([k, v]) => h('label', { class: 'check', style: 'margin:0' }, h('input', { type: 'radio', name: key, checked: A[key] === k, onchange: () => { A[key] = k; save(); } }), h('span', { text: v }))));
    const txt = (key, ph) => h('textarea', { maxlength: 600, placeholder: ph, oninput: (e) => { A[key] = e.target.value; save(); }, style: 'margin-top:8px;min-height:64px' }, A[key] || '');
    // 팩트체크 기록표
    const fcBox = h('div', { class: 'stack' });
    const drawFc = () => fcBox.replaceChildren(...A.checks.map((c, i) => h('div', { class: 'panel', style: 'padding:10px' },
      h('input', { type: 'text', maxlength: 120, value: c.claim, placeholder: '확인할 주장 (예: 상위 1% 학생들이 이 음료를 마신다)', oninput: (e) => { c.claim = e.target.value; save(); } }),
      h('div', { class: 'row', style: 'margin-top:6px' }, h('input', { type: 'text', maxlength: 160, value: c.how, placeholder: '어떻게 확인했나요? (출처, 검색어, 기관)', style: 'flex:1', oninput: (e) => { c.how = e.target.value; save(); } }),
        h('select', { style: 'width:auto', onchange: (e) => { c.result = e.target.value; save(); } }, [['', '결과'], ...Object.entries(FCR)].map(([k, v]) => h('option', { value: k, text: v, selected: c.result === k }))),
        h('button', { class: 'btn small danger', type: 'button', text: '삭제', onclick: () => { A.checks.splice(i, 1); drawFc(); save(); } })))),
    A.checks.length < 6 ? h('button', { class: 'btn small soft', type: 'button', text: '＋ 확인할 주장 추가', onclick: () => { A.checks.push({ claim: '', how: '', result: '' }); drawFc(); save(); } }) : null);
    drawFc();
    const cmp = h('div');
    const drawCmp = () => {
      if (!ctx.meta.share) return cmp.replaceChildren();
      const all = Object.values(shared).map(parse).map((s) => s?.[picked]).filter((a) => a?.fact);
      cmp.replaceChildren(h('div', { class: 'panel', style: 'border:2px solid var(--accentS)' }, h('h3', { text: `📊 우리 반은 어떻게 판단했을까? (${all.length}명)` }),
        all.length ? h('div', { class: 'grid2' },
          h('div', {}, h('div', { class: 'muted small', text: '사실 여부' }), bars(Object.entries(LENS[0].opts).map(([k, v], i) => ({ label: v, n: all.filter((a) => a.fact === k).length, color: PALETTE[i] })))),
          h('div', {}, h('div', { class: 'muted small', text: '찾은 문제' }), bars(Object.entries(PROBLEMS).map(([k, v], i) => ({ label: v, n: all.filter((a) => a.problems?.includes(k)).length, color: PALETTE[i % PALETTE.length] })).filter((r) => r.n), { total: all.length }))) : h('p', { class: 'muted', text: '아직 비교할 분석이 없어요.' })));
    };
    drawCmp();
    area.replaceChildren(
      h('button', { class: 'btn small', type: 'button', text: '← 자료 목록', onclick: () => { picked = null; analyze(); } }),
      matCard(m),
      ...LENS.map((L) => h('div', { class: 'panel' }, h('h3', { text: `${L.icon} ${L.title}` }), h('p', { class: 'muted', style: 'margin-top:-4px', text: L.q }),
        L.opts ? radios(L.key, L.opts) : null, txt(L.opts ? L.key + 'Why' : L.key, L.ph),
        L.key === 'fact' ? h('div', { style: 'margin-top:12px' }, h('b', { text: '✅ 팩트체크 기록표' }), h('p', { class: 'muted small', style: 'margin:2px 0 8px', text: '공식 통계, 다른 언론 보도, 연구 원문, 기관 누리집처럼 믿을 만한 출처로 확인해요.' }), fcBox) : null)),
      h('div', { class: 'panel' }, h('h3', { text: '⑤ 어떤 문제가 보이나요? (여러 개 고르기)' }),
        h('div', { class: 'grid2', style: 'gap:6px' }, Object.entries(PROBLEMS).map(([k, v]) => h('label', { class: 'check', style: 'margin:0' }, h('input', { type: 'checkbox', checked: A.problems.includes(k), onchange: (e) => { A.problems = e.target.checked ? [...new Set([...A.problems, k])] : A.problems.filter((x) => x !== k); save(); setTimeout(drawCmp, 1200); } }), h('span', { text: v }))))),
      h('div', { class: 'panel' }, h('h3', { text: '⑥ 더 생각하기: 어떤 미디어 효과 이론으로 설명할 수 있을까요? (선택)' }),
        h('div', { class: 'stack' }, [['', '고르지 않음', ''], ...Object.entries(THEORIES).map(([k, [n, d]]) => [k, n, d])].map(([k, n, d]) => h('label', { class: 'check', style: 'margin:0' }, h('input', { type: 'radio', name: 'theory', checked: A.theory === k, onchange: () => { A.theory = k; save(); } }), h('span', {}, h('b', { text: n }), d ? h('div', { class: 'muted small', text: d }) : null)))),
        txt('theoryWhy', '그 이론으로 어떻게 설명할 수 있나요?')),
      cmp,
      h('div', { class: 'row' }, h('span', { class: 'sp' }), h('button', { class: 'btn primary', type: 'button', text: '이 자료로 대안 메시지 만들기 →', onclick: () => {
        if (W.alts.length >= MAX_ALT && !W.alts.some((a) => a.mat === picked)) return toast(`대안 메시지는 ${MAX_ALT}개까지 만들 수 있어요`);
        let i = W.alts.findIndex((a) => a.mat === picked);
        if (i < 0) { W.alts.push({ id: uid8(), mat: picked, type: 'card', title: '', body: '', tags: '', color: 0, target: '' }); i = W.alts.length - 1; save(); }
        editing = i; t.pick(2);
      } })));
  }

  function tquiz() {
    const done = TQUIZ.filter((q) => W.tquiz[q.id]);
    area.replaceChildren(h('div', { class: 'stats' }, stat(`${done.filter((q) => W.tquiz[q.id] === q.ans).length} / ${TQUIZ.length}`, '맞힌 문제')),
      h('p', { class: 'muted small', text: '아래 상황은 수업을 위해 만든 가상의 사례예요. 어떤 미디어 효과 이론으로 가장 잘 설명할 수 있을까요?' }),
      h('div', { class: 'stack' }, TQUIZ.map((q, n) => {
        const mine = W.tquiz[q.id];
        return h('div', { class: 'panel' }, h('b', { text: `${n + 1}. ${q.text}` }),
          h('div', { class: 'grid2', style: 'gap:6px;margin-top:10px' }, Object.entries(THEORIES).map(([k, [nm]]) => h('button', { type: 'button', class: 'btn' + (mine === k ? (k === q.ans ? ' primary' : ' danger') : ''), disabled: !!mine, text: nm, onclick: () => { W.tquiz[q.id] = k; save(); tquiz(); } }))),
          mine ? h('p', { class: `notice ${mine === q.ans ? 'ok' : 'bad'}`, style: 'margin:10px 0 0', text: `${mine === q.ans ? '정답!' : `정답은 ${THEORIES[q.ans][0]}.`} ${THEORIES[q.ans][1]}` }) : null);
      })),
      h('div', { class: 'row', style: 'margin-top:10px' }, h('span', { class: 'sp' }), h('button', { class: 'btn small', type: 'button', text: '다시 풀기', onclick: () => { W.tquiz = {}; save(); tquiz(); } })));
  }

  function alt() {
    const L = matList();
    if (!L.length) return area.replaceChildren(h('p', { class: 'notice', text: '선생님이 자료를 올리면 시작할 수 있어요.' }));
    if (!W.alts.length) return area.replaceChildren(h('div', { class: 'panel' }, h('p', { style: 'margin:0 0 10px', text: '먼저 자료를 분석한 뒤 ‘대안 메시지 만들기’를 누르거나, 바로 새로 만들어요.' }),
      h('button', { class: 'btn primary', type: 'button', text: '＋ 새 대안 메시지', onclick: () => { W.alts.push({ id: uid8(), mat: L[0][0], type: 'card', title: '', body: '', tags: '', color: 0, target: '' }); editing = 0; save(); alt(); } })));
    if (editing < 0 || !W.alts[editing]) editing = 0;
    const a = W.alts[editing];
    const preview = h('div');
    const redraw = () => preview.replaceChildren(altCard(a, mats[a.mat], ctx.name));
    const on = (k) => (e) => { a[k] = e.target.value; save(); redraw(); };
    const posted = parse(pubs[ctx.uid])?.list || [];
    const isPosted = posted.some((p) => p.id === a.id);
    const switcher = h('div', { class: 'row', style: 'margin-bottom:10px' }, W.alts.map((x, i) => h('button', { type: 'button', class: 'btn small' + (i === editing ? ' primary' : ''), text: `${i + 1}. ${x.title || mats[x.mat]?.title || '대안 메시지'}`, onclick: () => { editing = i; alt(); } })),
      W.alts.length < MAX_ALT ? h('button', { class: 'btn small soft', type: 'button', text: '＋ 새로', onclick: () => { W.alts.push({ id: uid8(), mat: L[0][0], type: 'card', title: '', body: '', tags: '', color: 0, target: '' }); editing = W.alts.length - 1; save(); alt(); } }) : null);
    const publish = async (list) => { try { await ctx.save(`pub/${ctx.uid}`, { list }); return true; } catch (e) { console.error(e); toast('올리지 못했어요'); return false; } };
    area.replaceChildren(switcher, h('div', { class: 'side', style: 'grid-template-columns:minmax(0,1fr) minmax(0,1fr)' },
      h('div', { class: 'panel' },
        h('label', { class: 'field' }, h('span', { text: '어떤 자료에 대한 대안인가요?' }), h('select', { onchange: (e) => { a.mat = e.target.value; save(); redraw(); } }, L.map(([id, m]) => h('option', { value: id, text: m.title, selected: a.mat === id })))),
        h('div', { class: 'grid2', style: 'gap:6px' }, [['card', '📱 SNS 카드 뉴스', '1인 미디어로 올릴 대안 메시지'], ['letter', '✉️ 시정 요청 글', '언론사·제작사에 보내는 옴부즈맨 글']].map(([k, n, d]) => h('label', { class: 'check', style: 'margin:0' }, h('input', { type: 'radio', name: 'atype', checked: a.type === k, onchange: () => { a.type = k; save(); alt(); } }), h('span', {}, h('b', { text: n }), h('div', { class: 'muted small', text: d }))))),
        h('div', { style: 'height:12px' }),
        a.type === 'letter' ? h('label', { class: 'field' }, h('span', { text: '받는 곳 (언론사, 제작사, 광고주 등)' }), h('input', { type: 'text', maxlength: 40, value: a.target, oninput: on('target') })) : null,
        h('label', { class: 'field' }, h('span', { text: a.type === 'card' ? '카드 제목 (한눈에 들어오게)' : '제목' }), h('input', { type: 'text', maxlength: 50, value: a.title, oninput: on('title') })),
        h('label', { class: 'field' }, h('span', { text: a.type === 'card' ? '본문 (사실에 근거해서, 누구도 깎아내리지 않게)' : '요청 이유와 반영되어야 할 대안' }), h('textarea', { maxlength: 800, style: 'min-height:140px', oninput: on('body') }, a.body)),
        a.type === 'card' ? h('label', { class: 'field' }, h('span', { text: '해시태그' }), h('input', { type: 'text', maxlength: 60, value: a.tags, placeholder: '#팩트체크 #카페인', oninput: on('tags') })) : null,
        a.type === 'card' ? h('div', { class: 'row' }, h('span', { class: 'muted small', text: '배경색' }), COLORS.map((c, i) => h('button', { type: 'button', 'aria-label': `배경색 ${i + 1}`, style: `width:30px;height:30px;border-radius:8px;border:2px solid ${a.color === i ? '#1d2433' : '#dfe3ea'};background:${c};cursor:pointer`, onclick: () => { a.color = i; save(); alt(); } }))) : null,
        h('div', { class: 'notice', style: 'margin-top:14px' }, h('b', { text: '올리기 전에 확인해요' }), h('ul', { style: 'margin:4px 0 0;padding-left:20px' },
          h('li', { text: '사실인지 확인한 내용만 썼나요? 숫자를 썼다면 출처를 밝혔나요?' }), h('li', { text: '특정 사람이나 집단을 깎아내리거나 고정 관념을 담지 않았나요?' }), h('li', { text: '원래 메시지의 어떤 문제를 고쳤는지 분명한가요?' }))),
        h('div', { class: 'row' },
          h('button', { class: 'btn primary', type: 'button', text: isPosted ? '갤러리 글 고치기' : '갤러리에 올리기', disabled: !ctx.meta.gallery, onclick: async () => {
            if (!a.title.trim() || !a.body.trim()) return toast('제목과 본문을 적어 주세요');
            const list = posted.filter((p) => p.id !== a.id).concat([{ ...a, matTitle: mats[a.mat]?.title || '' }]);
            if (await publish(list)) { toast('갤러리에 올렸어요'); pubs[ctx.uid] = { data: JSON.stringify({ list }) }; alt(); }
          } }),
          isPosted ? h('button', { class: 'btn', type: 'button', text: '갤러리에서 내리기', onclick: async () => { const list = posted.filter((p) => p.id !== a.id); if (await publish(list)) { pubs[ctx.uid] = { data: JSON.stringify({ list }) }; toast('내렸어요'); alt(); } } }) : null,
          h('span', { class: 'sp' }),
          h('button', { class: 'btn small danger', type: 'button', text: '이 메시지 삭제', onclick: async () => { if (!confirm('이 대안 메시지를 지울까요?')) return; if (isPosted) await publish(posted.filter((p) => p.id !== a.id)); W.alts.splice(editing, 1); editing = 0; save(); alt(); } })),
        ctx.meta.gallery ? null : h('p', { class: 'muted small', text: '선생님이 갤러리를 열면 올릴 수 있어요. 지금 쓴 내용은 자동 저장돼요.' })),
      h('div', {}, h('div', { class: 'muted small', style: 'margin-bottom:6px', text: '미리 보기' }), preview)));
    redraw();
  }

  function gallery() {
    if (!ctx.meta.gallery) return area.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '선생님이 갤러리를 열면 친구들의 대안 메시지를 볼 수 있어요.' })));
    const posts = allPosts(pubs);
    if (!posts.length) return area.replaceChildren(h('p', { class: 'muted', text: '아직 올라온 대안 메시지가 없어요.' }));
    area.replaceChildren(h('div', { class: 'grid2' }, posts.map(({ pid, uid, v }) => {
      const L = likes[pid] || {}; const n = Object.keys(L).length; const mine = !!L[ctx.uid];
      const cs = Object.entries(comments[pid] || {}).map(([cid, c]) => [cid, parse(c), c.uid]).filter(([, c]) => c).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
      const cin = h('input', { type: 'text', maxlength: 150, placeholder: '댓글 (예의 있게, 근거와 함께)' });
      return h('div', {}, altCard(v, { title: v.matTitle }, uid === ctx.uid ? '나' : nick(uid, ctx.room), stars[pid]),
        h('div', { class: 'row', style: 'margin-top:6px' }, h('span', { class: 'sp' }),
          uid === ctx.uid ? h('span', { class: 'muted small', text: `공감 ${n}` }) : h('button', { class: 'btn small', type: 'button', 'aria-pressed': String(mine), text: `${mine ? '♥' : '♡'} 공감 ${n}`, onclick: () => (mine ? remove(ref(ctx.db, `${ctx.base}/likes/${pid}/${ctx.uid}`)) : set(ref(ctx.db, `${ctx.base}/likes/${pid}/${ctx.uid}`), true)) })),
        h('div', { class: 'stack', style: 'gap:4px;margin-top:6px' }, cs.map(([cid, c, cu]) => h('div', { class: 'small' }, h('b', { text: (cu === ctx.uid ? '나' : nick(cu, ctx.room)) + ' ' }), c.text,
          cu === ctx.uid ? h('button', { class: 'btn small', style: 'min-height:24px;margin-left:6px', type: 'button', text: '삭제', onclick: () => remove(ref(ctx.db, `${ctx.base}/comments/${pid}/${cid}`)) }) : null))),
        h('form', { class: 'row', style: 'margin-top:6px', onsubmit: async (e) => { e.preventDefault(); const tx = cin.value.trim(); if (!tx) return; try { await set(ref(ctx.db, `${ctx.base}/comments/${pid}/${ctx.uid.slice(0, 8)}${Date.now()}`), { uid: ctx.uid, data: JSON.stringify({ text: tx, at: Date.now() }), updatedAt: Date.now() }); cin.value = ''; } catch { toast('댓글을 달지 못했어요'); } } }, h('div', { style: 'flex:1' }, cin), h('button', { class: 'btn small', type: 'submit', text: '달기' })));
    })));
  }

  function report() {
    const ti = h('input', { type: 'text', maxlength: 60, placeholder: '자료 이름 (예: ○○ 음료 광고)' });
    const kd = h('select', { style: 'width:auto' }, Object.entries(KIND).map(([k, v]) => h('option', { value: k, text: v })));
    const bd = h('textarea', { maxlength: 1200, placeholder: '어떤 내용인지 적어요. 문제라고 생각한 부분과 이유도 함께 써 주세요.' });
    const ur = h('input', { type: 'text', maxlength: 300, placeholder: '원문 주소 (https://…)' });
    const sr = h('input', { type: 'text', maxlength: 100, placeholder: '출처 (언론사·채널 이름, 날짜)' });
    area.replaceChildren(h('form', { class: 'panel', onsubmit: async (e) => {
      e.preventDefault();
      if (!ti.value.trim() || !bd.value.trim()) return toast('자료 이름과 내용을 적어 주세요');
      try { await set(ref(ctx.db, `${ctx.base}/items/${uid8()}`), { owner: ctx.uid, ...pack({ kind: kd.value, title: ti.value.trim(), body: bd.value.trim(), url: ur.value.trim(), source: sr.value.trim(), by: ctx.name }) }); ti.value = bd.value = ur.value = sr.value = ''; toast('선생님께 제보했어요'); }
      catch (ex) { console.error(ex); toast('제보하지 못했어요'); }
    } }, h('h3', { text: '📮 문제적 미디어 메시지 제보하기' }),
      h('p', { class: 'muted small', style: 'margin-top:-4px', text: '고정 관념이나 편견을 담은 광고, 사실과 다른 기사, 자극적인 영상 등을 찾았다면 제보해 주세요. 선생님이 골라 분석 자료로 올려요.' }),
      h('div', { class: 'row' }, kd, h('div', { style: 'flex:1' }, ti)), h('div', { style: 'height:8px' }), bd, h('div', { style: 'height:8px' }), h('div', { class: 'grid2', style: 'gap:8px' }, ur, sr),
      h('div', { class: 'row', style: 'margin-top:10px' }, h('span', { class: 'sp' }), h('button', { class: 'btn primary', type: 'submit', text: '제보하기' }))));
  }
}

function allPosts(pubs) {
  const out = [];
  for (const [uid, v] of Object.entries(pubs)) for (const a of parse(v)?.list || []) out.push({ pid: `${uid}_${a.id}`, uid, v: a });
  return out;
}
function matCard(m) {
  return h('div', { class: 'panel', style: 'margin:10px 0' },
    h('div', { class: 'row' }, h('span', { class: 'tag', text: KIND[m.kind] || '자료' }), h('h3', { style: 'margin:0;border:0', text: m.title })),
    isHttp(m.img) ? h('img', { src: m.img, alt: m.title, loading: 'lazy', referrerpolicy: 'no-referrer', style: 'max-width:100%;max-height:360px;display:block;margin-top:10px;border:1px solid var(--line)' }) : null,
    h('div', { style: 'white-space:pre-wrap;margin-top:10px;font-size:16.5px', text: m.body || '' }),
    isHttp(m.url) ? h('p', { style: 'margin:8px 0 0' }, h('a', { href: m.url, target: '_blank', rel: 'noopener', text: '원문 열기 ↗' })) : null,
    m.source ? h('p', { class: 'src', text: '출처: ' + m.source }) : null);
}
function altCard(a, mat, author, star) {
  const badge = star ? h('span', { class: 'tag', style: 'background:#fff4d6;margin-left:6px', text: '⭐ 선생님 추천' }) : null;
  if (a.type === 'letter') return h('div', { class: 'panel', style: 'background:#fff;border-left:5px solid #ff95a5' },
    h('div', { class: 'muted small' }, `✉️ 시정 요청 글 · ${a.target || '받는 곳'} 귀하`, badge), h('h3', { style: 'margin:6px 0;border:0', text: a.title || '(제목)' }),
    h('div', { style: 'white-space:pre-wrap', text: a.body || '' }), h('div', { class: 'muted small', style: 'margin-top:8px', text: `대상 자료: ${mat?.title || ''} · ${typeof author === 'string' ? author : ''}` }));
  return h('div', { style: `background:${COLORS[a.color || 0]};padding:22px;min-height:220px;display:flex;flex-direction:column;border:1px solid var(--line)` },
    h('div', { class: 'muted small' }, `📱 대안 메시지 · ${mat?.title || ''}`, badge),
    h('h3', { style: 'font-size:22px;margin:10px 0;border:0', text: a.title || '(제목)' }),
    h('div', { style: 'white-space:pre-wrap;flex:1', text: a.body || '' }),
    a.tags ? h('div', { style: 'color:#5b7fd6;font-weight:700;margin-top:10px', text: a.tags }) : null,
    h('div', { class: 'muted small', style: 'margin-top:8px', text: typeof author === 'string' ? author : '' }));
}
function conceptPanel() {
  return h('div', { class: 'stack' },
    h('div', { class: 'panel' }, h('h3', { text: '미디어 메시지를 비판적으로 분석하는 네 가지 눈' }), LENS.map((L) => h('p', { style: 'margin:0 0 6px' }, h('b', { text: `${L.icon} ${L.title}: ` }), L.q))),
    h('div', { class: 'panel' }, h('h3', { text: '미디어 메시지에서 나타날 수 있는 문제' }), h('p', { style: 'margin:0', text: '생산 주체의 의도에 따른 조작(가짜 뉴스), 이윤을 좇는 상업성, 시청률 경쟁에 따른 자극적인 내용, 편향되거나 현실을 왜곡한 내용, 고정 관념·편견·차별·혐오 같은 잘못된 가치관의 확산' })),
    h('div', { class: 'panel' }, h('h3', { text: '미디어 효과 이론' }), Object.values(THEORIES).map(([n, d]) => h('p', { style: 'margin:0 0 6px' }, h('b', { text: n + ': ' }), d))),
    h('div', { class: 'panel' }, h('h3', { text: '대안적 메시지의 생산' }), h('p', { style: 'margin:0', text: '게시글·댓글로 의견을 내거나, 옴부즈맨 활동으로 언론을 감시하고, SNS 같은 1인 미디어로 사회적 이슈에 대한 대안 메시지를 직접 만들 수 있어요.' })),
    h('p', { class: 'src', text: '출처: ' + SRC }));
}

/* ---------- 선생님 ---------- */
function teacherView(ctx) {
  let mats = {}, works = {}, pubs = {}, likes = {}, comments = {}, stars = {}, items = {};
  let cur = 0, sel = null;
  const statsBox = h('div', { class: 'stats' });
  const area = h('div');
  const t = tabs(['📰 자료 관리', '📮 학생 제보', '🔎 분석 모아 보기', '🧠 퀴즈 결과', '🖼️ 갤러리', '📖 개념 정리'], (i) => { cur = i; draw(); });
  ctx.root.replaceChildren(h('h2', { style: 'font-size:22px;margin-bottom:12px', text: '미디어 메시지 해부실' }), statsBox, t.bar, area);
  ctx.sub('content/materials', (v) => { mats = v || {}; if (cur !== 4) draw(); });
  ctx.sub('content/stars', (v) => { stars = v || {}; if (cur === 4) draw(); });
  ctx.sub('items', (v) => { items = v || {}; if (cur === 1) draw(); stats(); });
  ctx.sub('work', (v) => { works = Object.fromEntries(Object.entries(v || {}).map(([k, x]) => [k, parse(x)]).filter(([, x]) => x)); if (cur === 2 || cur === 3) draw(); stats(); });
  ctx.sub('pub', (v) => { pubs = v || {}; if (cur === 4) draw(); stats(); });
  ctx.sub('likes', (v) => { likes = v || {}; if (cur === 4) draw(); });
  ctx.sub('comments', (v) => { comments = v || {}; if (cur === 4) draw(); });
  ctx.onMembers(() => { if (cur === 2 || cur === 3) draw(); });
  ctx.onMeta(() => { if (cur === 4) draw(); });
  ctx.studentSummary = (uid) => { const w = works[uid]; return w ? h('p', { class: 'muted', text: `분석 ${Object.values(w.analyses || {}).filter((a) => a.fact).length}개 · 대안 메시지 ${(w.alts || []).length}개 · 이론 퀴즈 ${TQUIZ.filter((q) => w.tquiz?.[q.id] === q.ans).length}/${TQUIZ.length}` }) : null; };
  const matList = () => Object.entries(mats).sort((a, b) => (a[1].order ?? 99) - (b[1].order ?? 99));
  function stats() {
    const ws = Object.values(works);
    statsBox.replaceChildren(stat(Object.keys(mats).length, '분석 자료'), stat(ws.filter((w) => Object.keys(w.analyses || {}).length).length, '분석한 학생'), stat(ws.reduce((t2, w) => t2 + Object.values(w.analyses || {}).filter((a) => a.fact).length, 0), '분석 수'), stat(allPosts(pubs).length, '갤러리 글'), stat(Object.keys(items).length, '학생 제보'));
  }
  function draw() { stats(); [manage, reports, collect, quizRes, gallery, () => area.replaceChildren(conceptPanel())][cur](); }
  async function addMat(m) { await set(ref(ctx.db, `${ctx.base}/content/materials/${uid8()}`), { ...m, order: Date.now() }); }

  function manage() {
    const kind = h('select', { style: 'width:auto' }, Object.entries(KIND).map(([k, v]) => h('option', { value: k, text: v })));
    const title = h('input', { type: 'text', maxlength: 60, placeholder: '자료 이름 (예: ○○ 음료 광고)' });
    const body = h('textarea', { maxlength: 2000, placeholder: '학생이 볼 내용: 광고 문구, 기사 제목과 요약, 영상 장면 설명 등. 원문 전체를 옮기기보다 수업에 필요한 부분만 적어 주세요.' });
    const url = h('input', { type: 'text', maxlength: 300, placeholder: '원문 주소 (선택, https://…)' });
    const img = h('input', { type: 'text', maxlength: 500, placeholder: '이미지 주소 (선택, https://… .jpg/.png)' });
    const source = h('input', { type: 'text', maxlength: 100, placeholder: '출처 (예: ○○일보, 2026. 5. 3.)' });
    const add = async (e) => {
      e.preventDefault();
      if (!title.value.trim() || !body.value.trim()) return toast('자료 이름과 내용을 적어 주세요');
      await addMat({ kind: kind.value, title: title.value.trim(), body: body.value.trim(), url: url.value.trim(), img: img.value.trim(), source: source.value.trim() });
      title.value = body.value = url.value = img.value = source.value = ''; toast('자료를 올렸어요');
    };
    const L = matList();
    area.replaceChildren(
      h('form', { class: 'panel', onsubmit: add }, h('h3', { text: '분석할 자료 추가' }),
        h('div', { class: 'row' }, kind, h('div', { style: 'flex:1' }, title)), h('div', { style: 'height:8px' }), body, h('div', { style: 'height:8px' }),
        h('div', { class: 'grid3', style: 'gap:8px' }, url, img, source), h('div', { class: 'row', style: 'margin-top:10px' }, h('span', { class: 'sp' }), h('button', { class: 'btn primary', type: 'submit', text: '자료 올리기' }))),
      h('h3', { style: 'margin:16px 0 8px', text: `올린 자료 ${L.length}개` }),
      h('div', { class: 'stack' }, L.map(([id, m], i) => h('div', {}, matCard(m), h('div', { class: 'row' }, h('span', { class: 'sp' }),
        h('button', { class: 'btn small', type: 'button', text: '↑ 앞으로', disabled: i === 0, onclick: async () => { const [pid, pm] = L[i - 1]; await set(ref(ctx.db, `${ctx.base}/content/materials/${id}/order`), pm.order ?? i - 1); await set(ref(ctx.db, `${ctx.base}/content/materials/${pid}/order`), m.order ?? i); } }),
        h('button', { class: 'btn small danger', type: 'button', text: '이 자료 삭제', onclick: async () => { if (confirm(`"${m.title}" 자료를 지울까요?`)) await remove(ref(ctx.db, `${ctx.base}/content/materials/${id}`)); } }))))));
  }
  function reports() {
    const list = Object.entries(items).map(([id, it]) => [id, parse(it), it.owner]).filter(([, v]) => v);
    area.replaceChildren(list.length ? h('div', { class: 'stack' }, list.map(([id, v, owner]) => h('div', {}, matCard(v), h('div', { class: 'row' }, h('span', { class: 'muted small', text: `제보: ${ctx.name(owner)}` }), h('span', { class: 'sp' }),
      h('button', { class: 'btn small primary', type: 'button', text: '분석 자료로 올리기', onclick: async () => { await addMat({ kind: v.kind, title: v.title, body: v.body, url: v.url, source: v.source ? `${v.source} (학생 제보)` : '학생 제보' }); await remove(ref(ctx.db, `${ctx.base}/items/${id}`)); toast('자료로 올렸어요'); } }),
      h('button', { class: 'btn small danger', type: 'button', text: '삭제', onclick: async () => { if (confirm('이 제보를 지울까요?')) await remove(ref(ctx.db, `${ctx.base}/items/${id}`)); } })))))
      : h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '아직 학생 제보가 없어요. 학생 화면의 ‘📮 자료 제보’ 탭에서 보내요.' })));
  }
  function collect() {
    const L = matList();
    if (!L.length) return area.replaceChildren(h('p', { class: 'muted', text: '먼저 자료를 올려 주세요.' }));
    if (!sel || !mats[sel]) sel = L[0][0];
    const As = Object.entries(works).map(([uid, w]) => [uid, w.analyses?.[sel]]).filter(([, a]) => a && (a.fact || a.problems?.length));
    const cnt = (key, opts) => Object.entries(opts).map(([k, v], i) => ({ label: v, n: As.filter(([, a]) => a[key] === k).length, color: PALETTE[i % PALETTE.length] }));
    const probRows = Object.entries(PROBLEMS).map(([k, v], i) => ({ label: v, n: As.filter(([, a]) => a.problems?.includes(k)).length, color: PALETTE[i % PALETTE.length] })).sort((a, b) => b.n - a.n);
    const checks = As.flatMap(([uid, a]) => (a.checks || []).filter((c) => c.claim).map((c) => ({ uid, ...c })));
    const summary = () => h('div', { class: 'grid2' },
      h('div', { class: 'panel' }, h('h3', { text: '⑤ 찾은 문제 유형' }), bars(probRows, { total: As.length })),
      h('div', { class: 'panel' }, h('h3', { text: '① 사실 여부 판단' }), bars(cnt('fact', LENS[0].opts))),
      h('div', { class: 'panel' }, h('h3', { text: '② 만든 의도' }), bars(cnt('intent', LENS[1].opts))),
      h('div', { class: 'panel' }, h('h3', { text: '④ 보편 가치' }), bars(cnt('value', LENS[3].opts))));
    area.replaceChildren(
      h('div', { class: 'row', style: 'margin-bottom:10px' }, h('select', { style: 'max-width:360px', onchange: (e) => { sel = e.target.value; collect(); } }, L.map(([id, m]) => h('option', { value: id, text: m.title, selected: id === sel }))),
        h('span', { class: 'muted', text: `분석한 학생 ${As.length}명` }), h('span', { class: 'sp' }),
        h('button', { class: 'btn small', type: 'button', text: '발표 모드', onclick: () => present(mats[sel].title + ' · 우리 반 분석', h('div', { style: 'max-width:1200px;margin:0 auto' }, summary())) }),
        h('button', { class: 'btn small', type: 'button', text: 'CSV', onclick: exportCsv })),
      matCard(mats[sel]), summary(),
      checks.length ? h('div', { class: 'panel scroll', style: 'margin-top:14px' }, h('h3', { text: `✅ 팩트체크 기록 ${checks.length}개` }), h('table', { class: 't' }, h('thead', {}, h('tr', {}, ['학생', '주장', '확인 방법', '결과'].map((x) => h('th', { text: x })))),
        h('tbody', {}, checks.map((c) => h('tr', {}, h('td', { text: ctx.name(c.uid) }), h('td', { text: c.claim }), h('td', { class: 'small', text: c.how }), h('td', { text: FCR[c.result] || '' })))))) : null,
      h('div', { class: 'panel scroll', style: 'margin-top:14px' }, h('h3', { text: '학생별 분석' }),
        As.length ? h('table', { class: 't' }, h('thead', {}, h('tr', {}, ['학생', '사실 여부', '의도', '영향', '가치', '문제', '이론', ''].map((x) => h('th', { text: x })))),
          h('tbody', {}, As.map(([uid, a]) => h('tr', {}, h('td', { text: ctx.name(uid) }),
            h('td', {}, h('b', { text: LENS[0].opts[a.fact] || '' }), h('div', { class: 'small', text: a.factWhy || '' })),
            h('td', {}, h('b', { text: LENS[1].opts[a.intent] || '' }), h('div', { class: 'small', text: a.intentWhy || '' })),
            h('td', { class: 'small', text: a.effect || '' }),
            h('td', {}, h('b', { text: LENS[3].opts[a.value] || '' }), h('div', { class: 'small', text: a.valueWhy || '' })),
            h('td', { class: 'small', text: (a.problems || []).map((p) => PROBLEMS[p]).join(', ') }),
            h('td', { class: 'small', text: a.theory ? `${THEORIES[a.theory][0]}: ${a.theoryWhy || ''}` : '' }),
            h('td', {}, h('button', { class: 'btn small', type: 'button', text: '피드백', onclick: () => ctx.feedback(uid) })))))) : h('p', { class: 'muted', text: '아직 분석한 학생이 없어요.' })));
  }
  function quizRes() {
    const ws = Object.values(works).filter((w) => w.tquiz && Object.keys(w.tquiz).length);
    area.replaceChildren(h('div', { class: 'panel' }, h('h3', { text: `이론 퀴즈 문제별 정답률 (푼 학생 ${ws.length}명)` }),
      ws.length ? bars(TQUIZ.map((q, i) => ({ label: `${i + 1}. ${THEORIES[q.ans][0]}`, n: ws.filter((w) => w.tquiz[q.id] === q.ans).length })), { total: ws.length }) : h('p', { class: 'muted', text: '아직 퀴즈를 푼 학생이 없어요.' }),
      h('ol', { class: 'small muted', style: 'margin:12px 0 0;padding-left:20px' }, TQUIZ.map((q) => h('li', { text: q.text })))));
  }
  function gallery() {
    const posts = allPosts(pubs).sort((a, b) => Object.keys(likes[b.pid] || {}).length - Object.keys(likes[a.pid] || {}).length);
    const slide = (i) => {
      const p = posts[i];
      const box = h('div', { style: 'max-width:760px;margin:0 auto;font-size:20px' }, altCard(p.v, { title: p.v.matTitle }, nick(p.uid, ctx.room), stars[p.pid]),
        h('div', { class: 'row', style: 'margin-top:14px' }, h('button', { class: 'btn', type: 'button', text: '← 이전', disabled: i === 0, onclick: () => { end(); slide(i - 1); } }), h('span', { class: 'sp' }), h('span', { class: 'muted', text: `${i + 1} / ${posts.length} · 공감 ${Object.keys(likes[p.pid] || {}).length}` }), h('span', { class: 'sp' }),
          h('button', { class: 'btn', type: 'button', text: '다음 →', disabled: i === posts.length - 1, onclick: () => { end(); slide(i + 1); } })));
      const end = present('대안 메시지 갤러리', box);
    };
    area.replaceChildren(
      h('p', { class: ctx.meta.gallery ? 'notice ok' : 'notice warn', text: ctx.meta.gallery ? '갤러리가 열려 있어요. 학생들은 서로의 글을 익명 이름으로 봐요.' : '갤러리가 닫혀 있어요. 오른쪽 ‘방 설정’에서 열 수 있어요. 학생들이 올린 글은 선생님만 먼저 볼 수 있어요.' }),
      posts.length ? h('div', { class: 'row', style: 'margin-bottom:10px' }, h('button', { class: 'btn small', type: 'button', text: '▶ 슬라이드로 발표', onclick: () => slide(0) })) : null,
      posts.length ? h('div', { class: 'grid2' }, posts.map((p) => h('div', {}, altCard(p.v, { title: p.v.matTitle }, `${ctx.name(p.uid)} (학생에게는 ${nick(p.uid, ctx.room)})`, stars[p.pid]),
        h('div', { class: 'small', style: 'margin-top:6px' }, Object.entries(comments[p.pid] || {}).map(([cid, c]) => { const x = parse(c); return x ? h('div', {}, h('b', { text: ctx.name(c.uid) + ' ' }), x.text, ' ', h('button', { class: 'btn small danger', style: 'min-height:24px', type: 'button', text: '삭제', onclick: () => remove(ref(ctx.db, `${ctx.base}/comments/${p.pid}/${cid}`)) })) : null; })),
        h('div', { class: 'row', style: 'margin-top:6px' }, h('span', { class: 'muted small', text: `공감 ${Object.keys(likes[p.pid] || {}).length}` }), h('span', { class: 'sp' }),
          h('button', { class: 'btn small', type: 'button', text: stars[p.pid] ? '⭐ 추천 취소' : '☆ 추천', onclick: () => (stars[p.pid] ? remove(ref(ctx.db, `${ctx.base}/content/stars/${p.pid}`)) : set(ref(ctx.db, `${ctx.base}/content/stars/${p.pid}`), true)) }),
          h('button', { class: 'btn small danger', type: 'button', text: '내리기', onclick: async () => { if (!confirm('이 글을 갤러리에서 내릴까요?')) return; const list = (parse(pubs[p.uid])?.list || []).filter((x) => x.id !== p.v.id); await set(ref(ctx.db, `${ctx.base}/pub/${p.uid}`), { data: JSON.stringify({ list }), updatedAt: Date.now() }); } })))))
        : h('p', { class: 'muted', text: '아직 올라온 대안 메시지가 없어요.' }));
  }
  function exportCsv() {
    const rows = [['자료', '학생', '사실 여부', '판단 이유', '팩트체크', '의도', '의도 근거', '영향', '가치', '가치 근거', '문제 유형', '이론', '이론 설명']];
    for (const [id, m] of matList()) for (const [uid, w] of Object.entries(works)) {
      const a = w.analyses?.[id]; if (!a) continue;
      rows.push([m.title, ctx.name(uid), LENS[0].opts[a.fact] || '', a.factWhy, (a.checks || []).map((c) => `${c.claim}→${FCR[c.result] || '-'}(${c.how})`).join(' / '), LENS[1].opts[a.intent] || '', a.intentWhy, a.effect, LENS[3].opts[a.value] || '', a.valueWhy, (a.problems || []).map((p) => PROBLEMS[p]).join(' / '), a.theory ? THEORIES[a.theory][0] : '', a.theoryWhy]);
    }
    download(`미디어해부실-${ctx.room}.csv`, csv(rows));
  }
}
