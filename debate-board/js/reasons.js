// 근거 카드 + 댓글·대댓글·공감 (학생 화면, 교사 화면, 발표 화면이 함께 씀)
import { h, ago, groupsFor, optLabel, optionsFor, TAGS } from './common.js';

export function makeReasons(container) {
  const drafts = new Map();       // 쓰다 만 댓글 (다시 그려도 유지)
  const openThreads = new Set();  // 펼친 댓글 목록
  const replyTo = new Map();      // 답글 입력창이 열린 댓글
  let last = null;

  function render(o) {
    last = o;
    // 입력 중이던 칸 기억
    const act = document.activeElement;
    const focusKey = act && container.contains(act) ? act.dataset.key : null;
    const sel = focusKey ? [act.selectionStart, act.selectionEnd] : null;

    const { issue, posts = {}, comments = {}, likes = {}, marks = {}, mode, me } = o;
    const groups = groupsFor(issue);
    const opts = optionsFor(issue);
    const byPost = new Map();
    for (const [cid, c] of Object.entries(comments)) {
      if (!c?.post) continue;
      if (!byPost.has(c.post)) byPost.set(c.post, []);
      byPost.get(c.post).push({ cid, ...c });
    }
    const likeN = (t) => Object.keys(likes[t] || {}).length;
    const liked = (t) => !!(me && likes[t]?.[me]);
    const mark = (k) => marks[k] || {};

    let list = Object.entries(posts).map(([uid, p]) => ({ uid, ...p, key: 'p_' + uid }));
    if (mode !== 'teacher') list = list.filter((p) => !mark(p.key).hidden || p.uid === me);
    if (o.onlyStar) list = list.filter((p) => mark(p.key).star);
    list.sort((a, b) => (!!mark(b.key).star - !!mark(a.key).star) || (likeN(b.key) - likeN(a.key)) || ((a.at || 0) - (b.at || 0)));

    const cols = groups.map((g) => {
      const items = list.filter((p) => g.has.includes(p.side));
      return h('section', { class: 'col' },
        h('h3', {}, h('span', { class: 'sw', style: `background:${g.color}` }), h('span', { text: g.label }), h('span', { class: 'muted', style: 'font-weight:400;font-size:14px', text: `근거 ${items.length}` })),
        h('div', { class: 'list' }, items.length ? items.map((p) => postCard(p)) : h('p', { class: 'muted', style: 'margin:0;font-size:14px', text: '아직 없어요' })));
    });
    container.replaceChildren(list.length || mode === 'teacher'
      ? h('div', { class: 'cols' }, cols)
      : h('p', { class: 'muted', text: o.onlyStar ? '선생님이 ⭐ 표시한 근거가 아직 없어요.' : '아직 올라온 근거가 없어요.' }));

    if (focusKey) {
      const el = container.querySelector(`[data-key="${CSS.escape(focusKey)}"]`);
      if (el) { el.focus(); try { el.setSelectionRange(...sel); } catch { /* 무시 */ } }
    }

    function postCard(p) {
      const m = mark(p.key);
      const color = opts.find((x) => x.key === p.side)?.color || 'var(--line)';
      const cs = (byPost.get(p.uid) || []).sort((a, b) => (a.at || 0) - (b.at || 0));
      const visibleCs = mode === 'teacher' ? cs : cs.filter((c) => !mark('c_' + c.cid).hidden || c.uid === me);
      const card = h('article', { class: `post${m.star ? ' star' : ''}${m.hidden ? ' hid' : ''}`, style: `--c:${color}` },
        h('div', { class: 'hd' },
          h('b', { text: o.nameOf(p.uid) }),
          issue.type === 'scale' ? h('span', { class: 'tag', text: optLabel(issue, p.side) }) : null,
          p.tag ? h('span', { class: 'tag', text: TAGS[p.tag] || '' }) : null,
          m.star ? h('span', { class: 'tag', style: 'color:#a86f00', text: '⭐ 선생님 추천' }) : null,
          m.hidden ? h('span', { class: 'tag', text: mode === 'teacher' ? '숨김' : '선생님이 숨겼어요 (나만 보여요)' }) : null),
        h('p', { class: 'tx', text: p.text || '' }));
      if (mode === 'present') {
        const n = likeN(p.key);
        if (n) card.append(h('div', { class: 'ft' }, h('span', { class: 'muted', text: `♥ 공감 ${n}` })));
        return card;
      }
      const ft = h('div', { class: 'ft' });
      const lb = likeBtn(p.key); if (lb) ft.append(lb);
      const open = openThreads.has(p.uid);
      ft.append(h('button', { class: 'linkbtn', type: 'button', text: open ? '댓글 접기' : `💬 댓글 ${visibleCs.length}`, onclick: () => { open ? openThreads.delete(p.uid) : openThreads.add(p.uid); render(last); } }));
      if (mode === 'teacher') {
        ft.append(h('span', { style: 'flex:1' }),
          h('button', { class: 'btn small', type: 'button', text: m.star ? '⭐ 추천 해제' : '⭐ 추천', onclick: () => o.onMark(p.key, 'star', !m.star) }),
          h('button', { class: 'btn small', type: 'button', text: m.hidden ? '다시 보이기' : '숨기기', onclick: () => o.onMark(p.key, 'hidden', !m.hidden) }));
      }
      card.append(ft);
      if (open) card.append(thread(p, visibleCs));
      return card;
    }

    function thread(p, cs) {
      const box = h('div', { class: 'comments' });
      const tops = cs.filter((c) => !c.parent);
      const kids = (cid) => cs.filter((c) => c.parent === cid);
      for (const c of tops) {
        box.append(cmt(c, false));
        for (const r of kids(c.cid)) box.append(cmt(r, true));
        if (replyTo.get(p.uid) === c.cid && o.canComment) box.append(form(p.uid, c.cid, '답글 달기', 're'));
      }
      // 부모가 지워진 답글도 보이게
      for (const c of cs.filter((x) => x.parent && !cs.some((y) => y.cid === x.parent))) box.append(cmt(c, true));
      if (!cs.length) box.append(h('p', { class: 'muted', style: 'margin:0;font-size:14px', text: '아직 댓글이 없어요.' }));
      if (o.canComment) box.append(form(p.uid, '', '댓글 달기'));
      else if (mode === 'student') box.append(h('p', { class: 'muted', style: 'margin:0;font-size:13px', text: '지금은 댓글을 쓸 수 없는 단계예요.' }));
      return box;
    }

    function cmt(c, isReply) {
      const m = mark('c_' + c.cid);
      const el = h('div', { class: `cmt${isReply ? ' re' : ''}${m.hidden ? ' hid' : ''}` },
        isReply ? h('span', { class: 'muted', text: '↳ ' }) : null,
        h('span', { class: 'who', text: o.nameOf(c.uid) }),
        h('span', { text: c.text }),
        h('span', { class: 'when', text: ago(c.at) }),
        m.hidden ? h('span', { class: 'tag', style: 'margin-left:6px', text: mode === 'teacher' ? '숨김' : '숨겨짐' }) : null,
        ' ', likeBtn('c_' + c.cid, true));
      if (!isReply && o.canComment) el.append(h('button', { class: 'linkbtn', type: 'button', text: '답글', onclick: () => { replyTo.set(c.post, replyTo.get(c.post) === c.cid ? null : c.cid); render(last); container.querySelector(`[data-key="${CSS.escape(c.post + '|' + c.cid)}"]`)?.focus(); } }));
      if (me && c.uid === me && mode === 'student') el.append(h('button', { class: 'linkbtn', type: 'button', text: '삭제', onclick: () => { if (confirm('이 댓글을 지울까요?')) o.onDeleteComment(c.cid); } }));
      if (mode === 'teacher') {
        el.append(h('button', { class: 'linkbtn', type: 'button', text: m.hidden ? '다시 보이기' : '숨기기', onclick: () => o.onMark('c_' + c.cid, 'hidden', !m.hidden) }));
      }
      return el;
    }

    function form(postUid, parent, ph) {
      const key = postUid + '|' + parent;
      const inp = h('input', { type: 'text', maxlength: 300, placeholder: ph, 'data-key': key, value: drafts.get(key) || '' });
      inp.addEventListener('input', () => drafts.set(key, inp.value));
      const f = h('form', { class: 'cform', style: parent ? 'margin-left:22px' : '' }, inp, h('button', { class: 'btn small primary', type: 'submit', text: '올리기' }));
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const t = inp.value.trim();
        if (!t) return;
        const ok = await o.onComment(postUid, parent, t);
        if (ok !== false) { drafts.delete(key); if (parent) replyTo.delete(postUid); inp.value = ''; render(last); }
      });
      return f;
    }

    function likeBtn(target, small) {
      const n = likeN(target);
      if (!o.canLike) return n ? h('span', { class: 'muted', style: 'font-size:13px', text: `♥ ${n}` }) : null;
      const on = liked(target);
      return h('button', { class: 'like', type: 'button', 'aria-pressed': String(on), style: small ? 'font-size:12px;padding:0 8px' : '', text: `${on ? '♥' : '♡'} 공감 ${n}`, onclick: () => o.onLike(target, !on) });
    }
  }

  return { render, rerender: () => last && render(last) };
}
