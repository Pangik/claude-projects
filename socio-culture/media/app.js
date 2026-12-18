// 미디어 메시지 해부실 — 미디어 메시지를 비판적으로 분석하고 대안적 메시지를 만들어 공유한다.
// 근거: 사회와 문화(박윤경 외) Ⅲ-02 미디어 효과와 미디어 메시지 (122~131쪽)
import { h, toast, bars, stat, present, tabs, uid8, parse, pack, csv, download, nick, ref, set, remove, PALETTE } from '../core/core.js';

export const app = {
  key: 'media',
  headline: '그 광고, 그 기사,<br>누가 왜 만들었을까?',
  lead: '선생님이 올린 광고·기사·SNS 글을 사실, 의도, 영향, 가치의 네 가지 눈으로 뜯어보고, 문제를 고친 나만의 대안 메시지를 만들어 반 갤러리에 올려요.',
  teacherPoints: [['📰', '분석할 자료(광고·기사·SNS 글)를 올려요'], ['🔎', '학생들이 찾은 문제 유형과 판단이 실시간으로 모여요'], ['🖼️', '대안 메시지 갤러리를 열고 공감 수를 함께 봐요']],
  listHint: '방을 만들면 연습용 가상 예시 3개가 들어 있어요. 수업에 쓸 실제 자료는 방 안에서 직접 추가해요.',
  defaults: { gallery: false },
  toggles: [{ key: 'gallery', label: '대안 메시지 갤러리 열기', hint: '켜면 학생들이 서로의 대안 메시지를 보고 공감할 수 있어요' }],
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
  { key: 'fact', icon: '①', title: '사실 여부', q: '전달하는 내용이 사실인가요? 사실을 꾸미거나 부정확한 내용은 없나요?', opts: { true: '대체로 사실이다', mixed: '사실과 과장·의견이 섞였다', false: '사실이 아니거나 조작됐다', unknown: '지금은 확인할 수 없다' }, ph: '무엇을, 어떻게 확인할 수 있을까요? (예: 공식 통계, 다른 언론 보도, 연구 원문)' },
  { key: 'intent', icon: '②', title: '의도', q: '누가 만들었고, 어떤 목적으로 만들었을까요?', opts: { info: '정보 전달', sell: '상품 판매·광고', opinion: '특정 의견으로 설득', click: '관심·조회 수 끌기', fun: '재미·오락' }, ph: '만든 사람(기관)과 그렇게 생각한 근거' },
  { key: 'effect', icon: '③', title: '영향', q: '이 메시지는 개인과 사회에 어떤 영향을 줄까요?', ph: '예: 청소년이 카페인 음료를 많이 마시게 될 수 있다' },
  { key: 'value', icon: '④', title: '가치', q: '인간의 존엄성과 평등 같은 보편 가치에 어긋나지 않나요?', opts: { ok: '어긋나지 않는다', some: '조금 어긋난다', bad: '분명히 어긋난다' }, ph: '어떤 사람이나 집단을 어떻게 그리고 있나요?' },
];
export const PROBLEMS = {
  fake: '조작·가짜 뉴스', commercial: '상업성', sensational: '선정성(자극적 내용)', bias: '편향·현실 왜곡', stereotype: '고정 관념·편견', discrim: '차별·혐오', none: '특별한 문제 없음',
};
const THEORIES = {
  spiral: ['침묵의 나선 이론', '미디어가 다수 의견처럼 보여 주는 쪽으로 여론이 쏠리고, 소수라고 느낀 사람은 의견을 말하지 않게 된다'],
  cultivation: ['문화 배양 이론', '미디어에 오래 노출되면 미디어가 그린 세계를 현실처럼 받아들이게 된다'],
  framing: ['프레이밍 이론', '미디어가 사회현상을 보여 주는 방식(틀)이 사람들의 해석에 영향을 준다'],
  agenda: ['의제 설정 이론', '미디어가 자주, 크게 다루는 문제를 사람들이 중요한 문제로 여기게 된다'],
};
const KIND = { ad: '광고', news: '기사', sns: 'SNS 글', video: '영상', etc: '기타' };
const COLORS = ['#e9efff', '#fde9ec', '#e4f5ec', '#fff4d6', '#efe9fb', '#ffeede'];
const SRC = '사회와 문화(박윤경 외) Ⅲ-02 미디어 효과와 미디어 메시지의 내용을 바탕으로 정리';

// 연습용 가상 예시 (실제 상품·언론사·인물이 아님)
const SAMPLES = [
  { kind: 'ad', title: '에너지 음료 광고', body: '“이거 하나면 밤샘 공부도 거뜬! 시험 기간 상위 1% 학생들의 선택.”\n화면에는 교복을 입은 학생이 음료를 마시고 밤새 공부한 뒤 1등 성적표를 받는 장면이 나온다. 화면 아래 작은 글씨: 고카페인 함유, 어린이·임산부 섭취 주의.', source: '수업용 가상 예시' },
  { kind: 'news', title: '자극적인 기사 제목', body: '제목: “충격! 요즘 10대, 하루 10시간 스마트폰… 이대로 괜찮나”\n본문에는 한 학생의 사례만 소개되어 있고, 조사 기관이나 조사 대상 수는 나오지 않는다.', source: '수업용 가상 예시' },
  { kind: 'sns', title: '단체 대화방에 퍼진 글', body: '“[긴급] ○○동에 외국인 노동자들이 늘어나서 밤에 다니기 무섭대요. 주변에 꼭 공유해 주세요!!”\n글을 처음 쓴 사람이 누구인지, 어떤 사건이 있었는지는 나와 있지 않다.', source: '수업용 가상 예시' },
];

const emptyA = () => ({ fact: '', factWhy: '', intent: '', intentWhy: '', effect: '', value: '', valueWhy: '', problems: [], theory: '', theoryWhy: '' });

/* ---------- 학생 ---------- */
function studentView(ctx) {
  let mats = {}, W = { analyses: {}, alt: null }, pubs = {}, likes = {};
  let cur = 0, timer = null;
  const saveNote = h('span', { class: 'muted small' });
  const save = () => { clearTimeout(timer); saveNote.textContent = '저장 중…'; timer = setTimeout(async () => { try { await ctx.save(`work/${ctx.uid}`, W); saveNote.textContent = '자동 저장됨'; } catch { saveNote.textContent = '저장하지 못했어요'; } }, 600); };
  const area = h('div');
  const t = tabs(['🔎 분석하기', '✍️ 대안 메시지 만들기', '🖼️ 갤러리', '📖 개념 정리'], (i) => { cur = i; draw(); });
  ctx.root.replaceChildren(h('div', { class: 'row' }, h('span', { class: 'sp' }), saveNote), t.bar, area);
  ctx.load(`work/${ctx.uid}`).then((v) => { W = parse(v) || W; W.analyses = W.analyses || {}; draw(); });
  ctx.sub('content/materials', (v) => { mats = v || {}; if (cur === 0 && !picked) draw(); });
  let unsubG = null;
  ctx.onMeta((m) => {
    if (m.gallery && !unsubG) { unsubG = [ctx.sub('pub', (v) => { pubs = v || {}; if (cur === 2) draw(); }), ctx.sub('likes', (v) => { likes = v || {}; if (cur === 2) draw(); })]; }
    if (!m.gallery && unsubG) { unsubG.forEach((u) => u()); unsubG = null; pubs = {}; }
    if (cur === 2) draw();
  });
  let picked = null;
  const matList = () => Object.entries(mats).sort((a, b) => (a[1].order ?? 99) - (b[1].order ?? 99));
  function draw() { [analyze, alt, gallery, () => area.replaceChildren(conceptPanel())][cur](); }

  function analyze() {
    if (!picked || !mats[picked]) {
      picked = null;
      const L = matList();
      area.replaceChildren(h('p', { class: 'muted', text: '분석할 자료를 골라요.' }), h('div', { class: 'stack' }, L.length ? L.map(([id, m]) => h('div', { class: 'panel row' },
        h('div', { style: 'flex:1' }, h('span', { class: 'tag', text: KIND[m.kind] || '자료' }), ' ', h('b', { text: m.title }), h('div', { class: 'muted small', text: m.source || '' })),
        W.analyses[id]?.fact ? h('span', { class: 'tag', style: 'background:#e4f5ec;color:#1f7a55', text: '분석함' }) : null,
        h('button', { class: 'btn primary', type: 'button', text: '분석하기', onclick: () => { picked = id; analyze(); } }))) : [h('p', { class: 'notice', text: '선생님이 아직 자료를 올리지 않았어요.' })]));
      return;
    }
    const m = mats[picked];
    const A = W.analyses[picked] = W.analyses[picked] || emptyA();
    const radios = (key, opts) => h('div', { class: 'grid2', style: 'gap:6px' }, Object.entries(opts).map(([k, v]) => h('label', { class: 'check', style: 'margin:0' }, h('input', { type: 'radio', name: key, checked: A[key] === k, onchange: () => { A[key] = k; save(); } }), h('span', { text: v }))));
    const txt = (key, ph) => h('textarea', { maxlength: 500, placeholder: ph, oninput: (e) => { A[key] = e.target.value; save(); }, style: 'margin-top:8px;min-height:64px' }, A[key] || '');
    area.replaceChildren(
      h('button', { class: 'btn small', type: 'button', text: '← 자료 목록', onclick: () => { picked = null; analyze(); } }),
      matCard(m),
      ...LENS.map((L) => h('div', { class: 'panel' }, h('h3', { text: `${L.icon} ${L.title}` }), h('p', { class: 'muted', style: 'margin-top:-4px', text: L.q }),
        L.opts ? radios(L.key, L.opts) : null, txt(L.opts ? L.key + 'Why' : L.key, L.ph))),
      h('div', { class: 'panel' }, h('h3', { text: '⑤ 어떤 문제가 보이나요? (여러 개 고르기)' }),
        h('div', { class: 'grid2', style: 'gap:6px' }, Object.entries(PROBLEMS).map(([k, v]) => h('label', { class: 'check', style: 'margin:0' }, h('input', { type: 'checkbox', checked: A.problems.includes(k), onchange: (e) => { A.problems = e.target.checked ? [...new Set([...A.problems, k])] : A.problems.filter((x) => x !== k); save(); } }), h('span', { text: v }))))),
      h('div', { class: 'panel' }, h('h3', { text: '⑥ 더 생각하기: 어떤 미디어 효과 이론으로 설명할 수 있을까요? (선택)' }),
        h('div', { class: 'stack' }, [['', '고르지 않음', ''], ...Object.entries(THEORIES).map(([k, [n, d]]) => [k, n, d])].map(([k, n, d]) => h('label', { class: 'check', style: 'margin:0' }, h('input', { type: 'radio', name: 'theory', checked: A.theory === k, onchange: () => { A.theory = k; save(); } }), h('span', {}, h('b', { text: n }), d ? h('div', { class: 'muted small', text: d }) : null)))),
        txt('theoryWhy', '그 이론으로 어떻게 설명할 수 있나요?')),
      h('div', { class: 'row' }, h('span', { class: 'sp' }), h('button', { class: 'btn primary', type: 'button', text: '이 자료로 대안 메시지 만들기 →', onclick: () => { W.alt = W.alt || { mat: picked, type: 'card', title: '', body: '', tags: '', color: 0, target: '' }; W.alt.mat = picked; save(); t.pick(1); } })));
  }

  function alt() {
    const L = matList();
    if (!L.length) return area.replaceChildren(h('p', { class: 'notice', text: '선생님이 자료를 올리면 시작할 수 있어요.' }));
    const a = W.alt = W.alt || { mat: L[0][0], type: 'card', title: '', body: '', tags: '', color: 0, target: '' };
    const preview = h('div');
    const redraw = () => preview.replaceChildren(altCard(a, mats[a.mat], ctx.name));
    const on = (k) => (e) => { a[k] = e.target.value; save(); redraw(); };
    const typeBox = h('div', { class: 'grid2', style: 'gap:6px' }, [['card', '📱 SNS 카드 뉴스', '1인 미디어로 올릴 대안 메시지'], ['letter', '✉️ 시정 요청 글', '언론사·제작사에 보내는 옴부즈맨 글']].map(([k, n, d]) => h('label', { class: 'check', style: 'margin:0' }, h('input', { type: 'radio', name: 'atype', checked: a.type === k, onchange: () => { a.type = k; save(); alt(); } }), h('span', {}, h('b', { text: n }), h('div', { class: 'muted small', text: d })))));
    const pub = pubs[ctx.uid] || null;
    const posted = h('p', { class: 'muted small' });
    area.replaceChildren(h('div', { class: 'side', style: 'grid-template-columns:minmax(0,1fr) minmax(0,1fr)' },
      h('div', { class: 'panel' },
        h('label', { class: 'field' }, h('span', { text: '어떤 자료에 대한 대안인가요?' }), h('select', { onchange: (e) => { a.mat = e.target.value; save(); redraw(); } }, L.map(([id, m]) => h('option', { value: id, text: m.title, selected: a.mat === id })))),
        typeBox, h('div', { style: 'height:12px' }),
        a.type === 'letter' ? h('label', { class: 'field' }, h('span', { text: '받는 곳 (언론사, 제작사, 광고주 등)' }), h('input', { type: 'text', maxlength: 40, value: a.target, oninput: on('target') })) : null,
        h('label', { class: 'field' }, h('span', { text: a.type === 'card' ? '카드 제목 (한눈에 들어오게)' : '제목' }), h('input', { type: 'text', maxlength: 50, value: a.title, oninput: on('title') })),
        h('label', { class: 'field' }, h('span', { text: a.type === 'card' ? '본문 (사실에 근거해서, 누구도 깎아내리지 않게)' : '요청 이유와 반영되어야 할 대안' }), h('textarea', { maxlength: 800, style: 'min-height:140px', oninput: on('body') }, a.body)),
        a.type === 'card' ? h('label', { class: 'field' }, h('span', { text: '해시태그' }), h('input', { type: 'text', maxlength: 60, value: a.tags, placeholder: '#팩트체크 #카페인', oninput: on('tags') })) : null,
        a.type === 'card' ? h('div', { class: 'row' }, h('span', { class: 'muted small', text: '배경색' }), COLORS.map((c, i) => h('button', { type: 'button', 'aria-label': `배경색 ${i + 1}`, style: `width:30px;height:30px;border-radius:8px;border:2px solid ${a.color === i ? '#1d2433' : '#dfe3ea'};background:${c};cursor:pointer`, onclick: () => { a.color = i; save(); alt(); } }))) : null,
        h('div', { class: 'notice', style: 'margin-top:14px' }, h('b', { text: '올리기 전에 확인해요' }), h('ul', { style: 'margin:4px 0 0;padding-left:20px' },
          h('li', { text: '사실인지 확인한 내용만 썼나요? 숫자를 썼다면 출처를 밝혔나요?' }), h('li', { text: '특정 사람이나 집단을 깎아내리거나 고정 관념을 담지 않았나요?' }), h('li', { text: '원래 메시지의 어떤 문제를 고쳤는지 분명한가요?' }))),
        h('div', { class: 'row' },
          h('button', { class: 'btn primary', type: 'button', text: pub ? '갤러리 글 고치기' : '갤러리에 올리기', disabled: !ctx.meta.gallery, onclick: async () => {
            if (!a.title.trim() || !a.body.trim()) return toast('제목과 본문을 적어 주세요');
            try { await ctx.save(`pub/${ctx.uid}`, { ...a, matTitle: mats[a.mat]?.title || '' }); toast('갤러리에 올렸어요'); } catch (e) { console.error(e); toast('올리지 못했어요'); }
          } }),
          pub ? h('button', { class: 'btn danger', type: 'button', text: '내리기', onclick: async () => { await remove(ref(ctx.db, `${ctx.base}/pub/${ctx.uid}`)); toast('내렸어요'); } }) : null),
        ctx.meta.gallery ? posted : h('p', { class: 'muted small', text: '선생님이 갤러리를 열면 올릴 수 있어요. 지금 쓴 내용은 자동 저장돼요.' })),
      h('div', {}, h('div', { class: 'muted small', style: 'margin-bottom:6px', text: '미리 보기' }), preview)));
    redraw();
  }

  function gallery() {
    if (!ctx.meta.gallery) return area.replaceChildren(h('div', { class: 'panel' }, h('p', { class: 'muted', style: 'margin:0', text: '선생님이 갤러리를 열면 친구들의 대안 메시지를 볼 수 있어요.' })));
    const list = Object.entries(pubs).map(([uid, v]) => [uid, parse(v)]).filter(([, v]) => v);
    if (!list.length) return area.replaceChildren(h('p', { class: 'muted', text: '아직 올라온 대안 메시지가 없어요.' }));
    area.replaceChildren(h('div', { class: 'grid2' }, list.map(([uid, v]) => {
      const L = likes[uid] || {}; const n = Object.keys(L).length; const mine = !!L[ctx.uid];
      return h('div', {}, altCard(v, { title: v.matTitle }, uid === ctx.uid ? '나' : nick(uid, ctx.room)),
        h('div', { class: 'row', style: 'margin-top:6px' }, h('span', { class: 'sp' }),
          uid === ctx.uid ? h('span', { class: 'muted small', text: `공감 ${n}` }) : h('button', { class: 'btn small', type: 'button', 'aria-pressed': String(mine), text: `${mine ? '♥' : '♡'} 공감 ${n}`, onclick: () => (mine ? remove : set)(ref(ctx.db, `${ctx.base}/likes/${uid}/${ctx.uid}`), true) })));
    })));
  }
}

function matCard(m) {
  return h('div', { class: 'panel', style: 'margin:10px 0;background:#fffafb' },
    h('div', { class: 'row' }, h('span', { class: 'tag', text: KIND[m.kind] || '자료' }), h('h3', { style: 'margin:0', text: m.title })),
    h('div', { style: 'white-space:pre-wrap;margin-top:10px;font-size:16.5px', text: m.body || '' }),
    m.url && /^https?:\/\//.test(m.url) ? h('p', { style: 'margin:8px 0 0' }, h('a', { href: m.url, target: '_blank', rel: 'noopener', text: '원문 열기 ↗' })) : null,
    m.source ? h('p', { class: 'src', text: '출처: ' + m.source }) : null);
}
function altCard(a, mat, author) {
  if (a.type === 'letter') return h('div', { class: 'panel', style: 'background:#fff;border-left:5px solid #ff95a5' },
    h('div', { class: 'muted small', text: `✉️ 시정 요청 글 · ${a.target || '받는 곳'} 귀하` }), h('h3', { style: 'margin:6px 0', text: a.title || '(제목)' }),
    h('div', { style: 'white-space:pre-wrap', text: a.body || '' }), h('div', { class: 'muted small', style: 'margin-top:8px', text: `대상 자료: ${mat?.title || ''} · ${typeof author === 'string' ? author : ''}` }));
  return h('div', { style: `background:${COLORS[a.color || 0]};border-radius:18px;padding:22px;min-height:220px;display:flex;flex-direction:column;box-shadow:var(--sh)` },
    h('div', { class: 'muted small', text: `📱 대안 메시지 · ${mat?.title || ''}` }),
    h('h3', { style: 'font-size:22px;margin:10px 0', text: a.title || '(제목)' }),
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
  let mats = {}, works = {}, pubs = {}, likes = {};
  let cur = 0, sel = null;
  const statsBox = h('div', { class: 'stats' });
  const area = h('div');
  const t = tabs(['📰 자료 관리', '🔎 분석 모아 보기', '🖼️ 갤러리', '📖 개념 정리'], (i) => { cur = i; draw(); });
  ctx.root.replaceChildren(h('h2', { style: 'font-size:22px;margin-bottom:12px', text: '미디어 메시지 해부실' }), statsBox, t.bar, area);
  ctx.sub('content/materials', (v) => { mats = v || {}; draw(); });
  ctx.sub('work', (v) => { works = Object.fromEntries(Object.entries(v || {}).map(([k, x]) => [k, parse(x)]).filter(([, x]) => x)); if (cur !== 0) draw(); stats(); });
  ctx.sub('pub', (v) => { pubs = v || {}; if (cur === 2) draw(); stats(); });
  ctx.sub('likes', (v) => { likes = v || {}; if (cur === 2) draw(); });
  ctx.onMembers(() => { if (cur) draw(); });
  const matList = () => Object.entries(mats).sort((a, b) => (a[1].order ?? 99) - (b[1].order ?? 99));
  function stats() {
    const ws = Object.values(works);
    statsBox.replaceChildren(stat(Object.keys(mats).length, '분석 자료'), stat(ws.filter((w) => Object.keys(w.analyses || {}).length).length, '분석한 학생'), stat(ws.reduce((t2, w) => t2 + Object.values(w.analyses || {}).filter((a) => a.fact).length, 0), '분석 수'), stat(Object.keys(pubs).length, '갤러리 글'));
  }
  function draw() { stats(); [manage, collect, gallery, () => area.replaceChildren(conceptPanel())][cur](); }

  function manage() {
    const kind = h('select', {}, Object.entries(KIND).map(([k, v]) => h('option', { value: k, text: v })));
    const title = h('input', { type: 'text', maxlength: 60, placeholder: '자료 이름 (예: ○○ 음료 광고)' });
    const body = h('textarea', { maxlength: 2000, placeholder: '학생이 볼 내용: 광고 문구, 기사 제목과 요약, 영상 장면 설명 등. 원문 전체를 옮기기보다 수업에 필요한 부분만 적어 주세요.' });
    const url = h('input', { type: 'text', maxlength: 300, placeholder: '원문 주소 (선택, https://…)' });
    const source = h('input', { type: 'text', maxlength: 100, placeholder: '출처 (예: ○○일보, 2026. 5. 3.)' });
    const add = async (e) => {
      e.preventDefault();
      if (!title.value.trim() || !body.value.trim()) return toast('자료 이름과 내용을 적어 주세요');
      await set(ref(ctx.db, `${ctx.base}/content/materials/${uid8()}`), { kind: kind.value, title: title.value.trim(), body: body.value.trim(), url: url.value.trim(), source: source.value.trim(), order: Date.now() });
      title.value = body.value = url.value = source.value = ''; toast('자료를 올렸어요');
    };
    area.replaceChildren(
      h('form', { class: 'panel', onsubmit: add }, h('h3', { text: '분석할 자료 추가' }),
        h('div', { class: 'row' }, h('div', { style: 'width:130px' }, kind), h('div', { style: 'flex:1' }, title)), h('div', { style: 'height:8px' }), body, h('div', { style: 'height:8px' }),
        h('div', { class: 'grid2', style: 'gap:8px' }, url, source), h('div', { class: 'row', style: 'margin-top:10px' }, h('span', { class: 'sp' }), h('button', { class: 'btn primary', type: 'submit', text: '자료 올리기' }))),
      h('h3', { style: 'margin:16px 0 8px', text: `올린 자료 ${Object.keys(mats).length}개` }),
      h('div', { class: 'stack' }, matList().map(([id, m]) => h('div', {}, matCard(m), h('div', { class: 'row' }, h('span', { class: 'sp' }), h('button', { class: 'btn small danger', type: 'button', text: '이 자료 삭제', onclick: async () => { if (confirm(`"${m.title}" 자료를 지울까요?`)) await remove(ref(ctx.db, `${ctx.base}/content/materials/${id}`)); } }))))));
  }

  function collect() {
    const L = matList();
    if (!L.length) return area.replaceChildren(h('p', { class: 'muted', text: '먼저 자료를 올려 주세요.' }));
    if (!sel || !mats[sel]) sel = L[0][0];
    const As = Object.entries(works).map(([uid, w]) => [uid, w.analyses?.[sel]]).filter(([, a]) => a && (a.fact || a.problems?.length));
    const cnt = (key, opts) => Object.entries(opts).map(([k, v], i) => ({ label: v, n: As.filter(([, a]) => a[key] === k).length, color: PALETTE[i % PALETTE.length] }));
    const probRows = Object.entries(PROBLEMS).map(([k, v], i) => ({ label: v, n: As.filter(([, a]) => a.problems?.includes(k)).length, color: PALETTE[i % PALETTE.length] })).sort((a, b) => b.n - a.n);
    const summary = (big) => h('div', { class: 'grid2' },
      h('div', { class: 'panel' }, h('h3', { text: '⑤ 찾은 문제 유형' }), bars(probRows, { total: As.length })),
      h('div', { class: 'panel' }, h('h3', { text: '① 사실 여부 판단' }), bars(cnt('fact', LENS[0].opts))),
      h('div', { class: 'panel' }, h('h3', { text: '② 만든 의도' }), bars(cnt('intent', LENS[1].opts))),
      h('div', { class: 'panel' }, h('h3', { text: '④ 보편 가치' }), bars(cnt('value', LENS[3].opts))));
    area.replaceChildren(
      h('div', { class: 'row', style: 'margin-bottom:10px' }, h('select', { style: 'max-width:360px', onchange: (e) => { sel = e.target.value; collect(); } }, L.map(([id, m]) => h('option', { value: id, text: m.title, selected: id === sel }))),
        h('span', { class: 'muted', text: `분석한 학생 ${As.length}명` }), h('span', { class: 'sp' }),
        h('button', { class: 'btn small', type: 'button', text: '발표 모드', onclick: () => present(mats[sel].title + ' · 우리 반 분석', h('div', { style: 'max-width:1200px;margin:0 auto' }, summary(true))) }),
        h('button', { class: 'btn small', type: 'button', text: 'CSV', onclick: exportCsv })),
      matCard(mats[sel]), summary(false),
      h('div', { class: 'panel scroll', style: 'margin-top:14px' }, h('h3', { text: '학생별 분석' }),
        As.length ? h('table', { class: 't' }, h('thead', {}, h('tr', {}, ['학생', '사실 여부 · 확인 방법', '의도', '영향', '가치', '문제', '이론'].map((x) => h('th', { text: x })))),
          h('tbody', {}, As.map(([uid, a]) => h('tr', {}, h('td', { text: ctx.name(uid) }),
            h('td', {}, h('b', { text: LENS[0].opts[a.fact] || '' }), h('div', { class: 'small', text: a.factWhy || '' })),
            h('td', {}, h('b', { text: LENS[1].opts[a.intent] || '' }), h('div', { class: 'small', text: a.intentWhy || '' })),
            h('td', { class: 'small', text: a.effect || '' }),
            h('td', {}, h('b', { text: LENS[3].opts[a.value] || '' }), h('div', { class: 'small', text: a.valueWhy || '' })),
            h('td', { class: 'small', text: (a.problems || []).map((p) => PROBLEMS[p]).join(', ') }),
            h('td', { class: 'small', text: a.theory ? `${THEORIES[a.theory][0]}: ${a.theoryWhy || ''}` : '' }))))) : h('p', { class: 'muted', text: '아직 분석한 학생이 없어요.' })));
  }

  function gallery() {
    const list = Object.entries(pubs).map(([uid, v]) => [uid, parse(v)]).filter(([, v]) => v).sort((a, b) => Object.keys(likes[b[0]] || {}).length - Object.keys(likes[a[0]] || {}).length);
    area.replaceChildren(
      h('p', { class: ctx.meta.gallery ? 'notice ok' : 'notice warn', text: ctx.meta.gallery ? '갤러리가 열려 있어요. 학생들은 서로의 글을 익명 이름으로 봐요.' : '갤러리가 닫혀 있어요. 오른쪽 ‘방 설정’에서 열 수 있어요. 학생들이 쓴 글은 선생님만 먼저 볼 수 있어요.' }),
      list.length ? h('div', { class: 'grid2' }, list.map(([uid, v]) => h('div', {}, altCard(v, { title: v.matTitle }, `${ctx.name(uid)} (학생에게는 ${nick(uid, ctx.room)})`),
        h('div', { class: 'row', style: 'margin-top:6px' }, h('span', { class: 'muted small', text: `공감 ${Object.keys(likes[uid] || {}).length}` }), h('span', { class: 'sp' }),
          h('button', { class: 'btn small', type: 'button', text: '크게 보기', onclick: () => present(v.title, h('div', { style: 'max-width:720px;margin:0 auto;font-size:20px' }, altCard(v, { title: v.matTitle }, nick(uid, ctx.room)))) }),
          h('button', { class: 'btn small danger', type: 'button', text: '내리기', onclick: async () => { if (confirm('이 글을 갤러리에서 내릴까요?')) await remove(ref(ctx.db, `${ctx.base}/pub/${uid}`)); } })))))
        : h('p', { class: 'muted', text: '아직 올라온 대안 메시지가 없어요.' }));
  }
  function exportCsv() {
    const rows = [['자료', '학생', '사실 여부', '확인 방법', '의도', '의도 근거', '영향', '가치', '가치 근거', '문제 유형', '이론', '이론 설명']];
    for (const [id, m] of matList()) for (const [uid, w] of Object.entries(works)) {
      const a = w.analyses?.[id]; if (!a) continue;
      rows.push([m.title, ctx.name(uid), LENS[0].opts[a.fact] || '', a.factWhy, LENS[1].opts[a.intent] || '', a.intentWhy, a.effect, LENS[3].opts[a.value] || '', a.valueWhy, (a.problems || []).map((p) => PROBLEMS[p]).join(' / '), a.theory ? THEORIES[a.theory][0] : '', a.theoryWhy]);
    }
    download(`미디어해부실-${ctx.room}.csv`, csv(rows));
  }
}
