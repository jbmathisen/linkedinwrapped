// The Carousel step: one line of cards, joined by a wire, and the loose cards in a tray below it.
// Drag to move, click to add or edit. Every change is saved, so a chat agent sees the same carousel.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NS = 'http://www.w3.org/2000/svg', W = 200; // a card's own width; layouts scale it
const NAMES = { cover: 'Opening', closing: 'Ending', reach: 'Reach', posts: 'Posts', rhythm: 'Best time', topPost: 'Top post', network: 'New connections', builder: 'GitHub projects', conversation: 'Comments', generosity: 'Endorsements', outreach: 'Invitations', learning: 'Courses', curiosity: 'Saved posts', events: 'Events', milestone: 'Milestones' };
const LABELS = { title: 'Title', kicker: 'Line under the title', name: 'Name', what: 'What it does, for someone who has never heard of it', proof: 'Where it was made, or what came of it', line: 'Line under the number', cta: 'Invitation to get in touch' };
const KEYS = { cover: ['title', 'kicker'], project: ['name', 'what', 'proof'], closing: ['title', 'cta'] };
const MAX = { title: 90, kicker: 160, name: 24, what: 130, proof: 70, line: 110, cta: 240 };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createWorkspace({ api, onError }) {
  const stage = $('#stage'), svg = $('#wires');
  if (matchMedia('(hover: none)').matches) $('.tip').textContent = 'Hold and drag to reorder. Tap a card to edit it.';
  let C = null, cards = [], path = [], drag = null, L = null, nextId = 1;
  const nodes = new Map(), wires = new Map();
  const isCover = (c) => c?.type === 'cover', isEnd = (c) => c?.type === 'closing', free = (c) => !isCover(c) && !isEnd(c);
  const nameOf = (c) => (c.type === 'project' ? c.name : free(c) ? NAMES[c.type] ?? c.type : `${NAMES[c.type]}: ${c.title}`);
  const bare = ({ id, ...c }) => c, loose = () => cards.filter((c) => !path.includes(c));
  const look = () => ({ theme: C.theme, variant: C.variant, name: C.name });

  // ---------- loading and saving ----------
  function take(data) {
    for (const n of nodes.values()) n.el.remove();
    for (const w of wires.values()) w.g.remove();
    nodes.clear(); wires.clear();
    C = data; cards = data.pool.map((c) => ({ ...c, id: nextId++ })); path = data.mine.map((i) => cards[i]).filter(Boolean);
    return C;
  }
  let timer = null;
  const body = () => ({ pool: cards.map(bare), mine: path.map((c) => cards.indexOf(c)), theme: C.theme, variant: C.variant, name: C.name, caption: C.caption, documentTitle: C.documentTitle, hashtags: C.hashtags });
  const flush = async () => { if (!timer) return; clearTimeout(timer); timer = null; await api('/api/cards', body()); };
  const save = () => { clearTimeout(timer); timer = setTimeout(() => flush().catch(onError), 300); };

  // ---------- live slides ----------
  // The new slide loads behind the old one, so a card never blinks.
  function paint(n, head, slide) {
    const doc = `${head}<body>${slide}</body></html>`, pic = n.el.querySelector('.pic');
    if (n.doc === doc) return;
    n.doc = doc;
    const f = Object.assign(document.createElement('iframe'), { tabIndex: -1, srcdoc: doc });
    f.setAttribute('aria-hidden', 'true'); f.setAttribute('sandbox', 'allow-same-origin'); f.style.opacity = 0;
    f.onload = () => { if (n.doc !== doc) return f.remove(); f.style.opacity = 1; pic.querySelectorAll('iframe').forEach((x) => x !== f && x.remove()); };
    pic.append(f);
  }
  const runs = { line: 0, tray: 0 };
  async function draw(list, which) {
    if (!list.length) return;
    const run = ++runs[which], { head, slides } = await api('/api/cards/preview', { cards: list.map(bare), ...look() });
    if (run === runs[which]) list.forEach((c, i) => { const n = nodes.get(c.id); if (n) paint(n, head, slides[i]); });
  }
  // The line is drawn as a whole; a loose card only when its words or the style changed.
  const inkOf = (c) => JSON.stringify([c, look()]);
  let drawing;
  function redraw(wait = 120) {
    clearTimeout(drawing);
    drawing = setTimeout(() => {
      if (!C) return;
      if (drag) return redraw(200);
      const stale = loose().filter((c) => nodes.get(c.id) && nodes.get(c.id).ink !== inkOf(c));
      const done = () => { for (const c of [...stale, ...path]) if (nodes.get(c.id)) nodes.get(c.id).ink = inkOf(c); readable(); };
      Promise.all([draw(path, 'line'), draw(stale, 'tray')]).then(done).catch(onError);
    }, wait);
  }
  // Text that cannot be read is pointed out here, not after the PDF is made.
  let checking, checked = '', bad = new Map();
  function readable() {
    clearTimeout(checking);
    checking = setTimeout(async () => {
      if (!C) return;
      const all = () => [...path, ...loose()], print = () => JSON.stringify([all(), look()]), list = all(), sent = print();
      if (sent === checked) return;
      const r = await api('/api/cards/readable', { cards: list.map(bare), ...look() }).catch(() => null);
      if (!r || !C || sent !== print()) return;
      checked = sent; bad = new Map(r.bad.map((b) => [list[b.card]?.id, b]));
      for (const [id, n] of nodes) n.el.querySelector('.fix').hidden = !bad.has(id);
    }, 900);
  }

  // ---------- where every card wants to be ----------
  const width = () => Math.max(320, stage.clientWidth), small = () => width() < 700;
  function slot(n) {
    const pad = small() ? 28 : 48, gap = small() ? 24 : 54, least = small() ? 88 : 150, per = Math.max(2, Math.floor((width() - pad * 2 + gap) / (least + gap)));
    const w = small() ? (width() - pad * 2 - gap * (per - 1)) / per : least, row = w * 1.25 + (small() ? 46 : 62);
    return { x: pad + (n % per) * (w + gap), y: 24 + Math.floor(n / per) * row, w, pad, row, per };
  }
  function layout() {
    const out = [], tags = [], s0 = slot(0);
    path.forEach((c, n) => out.push({ c, ...slot(n), on: 1 }));
    // While a card is in the hand the tray holds still, so nothing jumps under the pointer.
    const trayY = drag?.trayY ?? s0.y + Math.ceil(Math.max(1, path.length) / s0.per) * s0.row + 4;
    const sw = small() ? 80 : 112, g = small() ? 14 : 20, inset = small() ? 14 : 26, left = s0.pad + (small() ? 0 : inset), per = Math.max(2, Math.floor((width() - left * 2 + g) / (sw + g)));
    let y = trayY + inset - 4;
    const group = (title, list, from = 0, cols = per) => {
      tags.push({ x: left + from * (sw + g), y, text: title });
      list.forEach((c, n) => out.push({ c, x: left + (from + (n % cols)) * (sw + g), y: y + 36 + Math.floor(n / cols) * (sw * 1.25 + g), w: sw }));
      return 36 + Math.ceil(list.length / cols) * (sw * 1.25 + g);
    };
    const rest = loose(), covers = rest.filter(isCover), ends = rest.filter(isEnd), half = Math.ceil(per / 2);
    y += group('Add a card', rest.filter(free)) + 22;
    const beside = !!covers.length && !!ends.length && covers.length <= half && ends.length <= per - half && !small();
    const a = covers.length ? group(path.some(isCover) ? 'Swap the opening' : 'Add an opening', covers, 0, beside ? half : per) : 0;
    if (!beside && a) y += a + 22;
    const b = ends.length ? group(path.some(isEnd) ? 'Swap the ending' : 'Add an ending', ends, beside ? half : 0, beside ? per - half : per) : 0;
    y += beside ? Math.max(a, b) : b;
    return { out, tags, trayY, h: y + 40, tray: [left - inset, trayY, width() - 2 * (left - inset), y - trayY + 8] };
  }
  // The opening stays first and the ending stays last.
  function place(c, n) {
    const list = path.filter((x) => x !== c), lo = isCover(list[0]) ? 1 : 0, hi = list.length - (isEnd(list.at(-1)) ? 1 : 0);
    list.splice(Math.max(lo, Math.min(hi, n)), 0, c); path = list;
  }
  function add(c) {
    if (isEnd(c)) path = [...path.filter((x) => !isEnd(x)), c];
    else if (isCover(c)) {
      // The ending repeats the title, so it follows the opening as long as the two belonged together.
      const was = path.find(isCover), end = path.find(isEnd), next = cards.find((x) => isEnd(x) && x.title === c.title);
      path = [c, ...path.filter((x) => !isCover(x))].map((x) => (x === end && next && was?.title === end.title ? next : x));
    } else place(c, path.length);
  }
  const changed = () => { go(); redraw(); save(); };
  const remove = (c) => { path = path.filter((x) => x !== c); changed(); };

  // ---------- the moving parts ----------
  function go() {
    if (!C || !stage.clientWidth) return;
    L = layout();
    $('#count').textContent = `${path.length} card${path.length === 1 ? '' : 's'}`;
    $('#finishBtn').disabled = !path.length; $('#backBtn').hidden = !C.before;
    stage.style.height = `${L.h}px`;
    ['left', 'top', 'width', 'height'].forEach((p, i) => ($('#tray').style[p] = `${L.tray[i]}px`));
    stage.querySelectorAll('.tag').forEach((t) => t.remove());
    for (const t of L.tags) { const e = Object.assign(document.createElement('h2'), { className: 'tag', textContent: t.text }); e.style.left = `${t.x}px`; e.style.top = `${t.y}px`; stage.append(e); }
    $('#own').style.top = `${L.trayY + (small() ? 3 : 12)}px`; $('#own').style.right = `${width() - L.tray[0] - L.tray[2] + (small() ? 10 : 20)}px`;
    for (const o of L.out) {
      let n = nodes.get(o.c.id);
      if (!n) { n = make(o.c); Object.assign(n, { x: o.x, y: o.y + 20, w: o.w, o: 0 }); nodes.set(o.c.id, n); }
      const at = path.indexOf(o.c), can = o.on && free(o.c), x = n.el.querySelector('.x');
      n.to = { ...o, o: 1 };
      n.el.className = ['node', o.on && 'in', can && 'can', at === 0 && 'first', at === path.length - 1 && 'last', drag?.n === n && 'drag'].filter(Boolean).join(' ');
      n.el.querySelector('.face').setAttribute('aria-label', at < 0 ? `Add ${nameOf(o.c)}` : `Card ${at + 1}, ${nameOf(o.c)}. Press to edit.${can ? ' Arrow keys move it, Delete takes it out.' : ''}`);
      x.hidden = !can; x.setAttribute('aria-label', `Take out ${nameOf(o.c)}`);
    }
    const keep = new Set();
    path.slice(1).forEach((c, i) => {
      const a = path[i].id, b = c.id, id = `${a}>${b}`; keep.add(id);
      if (wires.has(id)) return;
      const g = document.createElementNS(NS, 'g');
      g.innerHTML = '<path fill="none" stroke="var(--wire)" stroke-width="2" stroke-linecap="round" pathLength="1"/><circle r="4" fill="var(--wire)"/><circle r="10" fill="var(--wire)" opacity=".18"/>';
      svg.append(g); wires.set(id, { g, a, b, p: drag ? 1 : 0 });
    });
    for (const [id, w] of wires) if (!keep.has(id)) { w.g.remove(); wires.delete(id); }
    wake();
  }
  // Softly bent between neighbours; a rounded track down to the next row.
  const curve = (a, b) => {
    const ha = a.w * 1.25, x1 = a.x + a.w, y1 = a.y + ha / 2, x2 = b.x, y2 = b.y + (b.w * 1.25) / 2;
    if (x2 < x1 - 10 && b.y > a.y + ha) {
      const o = small() ? 14 : 24, r = small() ? 10 : 14, m = (a.y + ha + b.y) / 2, p = x1 + o, q = x2 - o;
      return `M${x1} ${y1}H${p - r}Q${p} ${y1} ${p} ${y1 + r}V${m - r}Q${p} ${m} ${p - r} ${m}H${q + r}Q${q} ${m} ${q} ${m + r}V${y2 - r}Q${q} ${y2} ${q + r} ${y2}H${x2}`;
    }
    const d = Math.max(18, Math.abs(x2 - x1) * 0.5);
    return `M${x1} ${y1}C${x1 + d} ${y1} ${x2 - d} ${y2} ${x2} ${y2}`;
  };
  let awake = false, before = 0;
  function wake() { if (!awake) { awake = true; before = performance.now(); requestAnimationFrame(tick); } }
  function tick(now) {
    const dt = Math.max(0, Math.min(120, now - before)) / 1000, k = still ? 1 : 1 - Math.exp(-dt * 11);
    before = now;
    let busy = !!drag;
    if (drag) { const y = drag.at.y, by = y < 70 ? -1 : y > innerHeight - 50 ? 1 : 0; if (by) scrollBy(0, by * 700 * dt); aim(); }
    for (const n of nodes.values()) {
      if (drag?.n === n) { n.x += (drag.x - n.x) * Math.min(1, k * 2.4); n.y += (drag.y - n.y) * Math.min(1, k * 2.4); n.w += (slot(0).w * 1.06 - n.w) * k; n.o = 1; }
      else for (const p of ['x', 'y', 'w', 'o']) { const d = n.to[p] - n[p]; if (Math.abs(d) > (p === 'o' ? 0.01 : 0.2)) { n[p] += d * k; busy = true; } else n[p] = n.to[p]; }
      n.el.style.transform = `translate(${n.x}px,${n.y}px) scale(${n.w / W})`; n.el.style.opacity = n.o;
    }
    for (const w of wires.values()) {
      const [line, ...dots] = w.g.children;
      if (w.p < 1) { w.p = still ? 1 : Math.min(1, w.p + dt * 1.7); busy = true; }
      const e = 1 - (1 - w.p) ** 3;
      line.setAttribute('d', curve(nodes.get(w.a), nodes.get(w.b))); line.setAttribute('stroke-dasharray', w.p < 1 ? `${e} 1` : 'none');
      const q = w.p < 1 && line.getPointAtLength(line.getTotalLength() * e);
      for (const c of dots) { c.style.display = q ? '' : 'none'; if (q) { c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); } }
    }
    if (busy) requestAnimationFrame(tick); else awake = false;
  }

  // ---------- hands ----------
  // The card in the hand goes to the nearest place in the line, or out of it when it is over the tray.
  function aim() {
    const { n, at } = drag, s0 = slot(0), hw = s0.w / 2, hh = hw * 1.25, box = stage.getBoundingClientRect(), cx = at.x - box.left, cy = at.y - box.top, was = path;
    drag.x = cx - hw; drag.y = cy - hh;
    if (cy > drag.trayY + 10) path = path.filter((c) => c !== n.c);
    else {
      const count = path.filter((c) => c !== n.c).length + 1;
      let best = 0, dist = Infinity;
      for (let i = 0; i < count; i++) { const q = slot(i), d = Math.abs(q.x + hw - cx) + 2 * Math.abs(q.y + hh - cy); if (d < dist) { dist = d; best = i; } }
      place(n.c, best);
    }
    if (path.length !== was.length || path.some((c, i) => c !== was[i])) go();
  }
  function make(c) {
    const el = document.createElement('div');
    el.innerHTML = '<button class="face"><span class="pic"></span><span class="fix" hidden>Hard to read</span></button><button class="x"><svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M1 1l8 8M9 1l-8 8"/></svg></button>';
    stage.append(el);
    const n = { el, c }, face = el.querySelector('.face');
    let used = false;
    el.querySelector('.x').onclick = () => { remove(c); face.focus({ preventScroll: true }); };
    face.onclick = () => { if (used) { used = false; return; } if (path.includes(c)) edit(c); else { add(c); changed(); } };
    face.onkeydown = (e) => {
      if (!path.includes(c) || !free(c)) return;
      const at = path.indexOf(c), by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (by) { e.preventDefault(); place(c, at + by); changed(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); const next = path[at + 1] ?? path[at - 1]; remove(c); nodes.get(next?.id)?.el.querySelector('.face').focus(); }
    };
    face.onpointerdown = (e) => {
      used = false;
      const touch = e.pointerType !== 'mouse';
      if (!free(c) || e.button || (touch && !path.includes(c))) return;
      // On a phone a short hold lifts the card, so a swipe still scrolls.
      let held = !touch, last = e;
      const x0 = e.clientX, y0 = e.clientY, from = path, hold = touch && setTimeout(() => { held = true; move(last, true); }, 220);
      const move = (ev, lift) => {
        last = ev;
        const far = Math.hypot(ev.clientX - x0, ev.clientY - y0);
        if (!held) { if (far > 10) up(); return; }
        if (!drag) {
          if (far < 6 && lift !== true) return;
          try { face.setPointerCapture(e.pointerId); } catch {}
          const s0 = slot(0), full = path.length % s0.per === 0 && !path.includes(c); // a full row needs one more below it
          drag = { n, at: { x: ev.clientX, y: ev.clientY }, trayY: L.trayY + (full && path.length ? s0.row : 0) };
          used = true; go();
        }
        drag.at = { x: ev.clientX, y: ev.clientY }; wake();
      };
      const up = (ev) => {
        clearTimeout(hold); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        if (!drag) return;
        if (ev?.type === 'pointercancel') path = from; else aim();
        drag = null; changed();
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    };
    return n;
  }
  addEventListener('touchmove', (e) => { if (drag) e.preventDefault(); }, { passive: false });
  stage.addEventListener('contextmenu', (e) => { if (e.target.closest('.node')) e.preventDefault(); });
  new ResizeObserver(() => { if (!drag) go(); }).observe(stage);

  // ---------- editing one card ----------
  let editing = null, typing, bigRun = 0;
  const big = { el: $('#big') };
  async function bigDraw() {
    const run = ++bigRun, list = path.includes(editing) ? path : [editing], i = list.indexOf(editing), { head, slides } = await api('/api/cards/preview', { cards: list.map(bare), ...look() });
    if (run === bigRun) paint(big, head, slides[i]);
  }
  function edit(c) {
    editing = c; big.doc = null; $('#big .pic').replaceChildren();
    $('#editT').textContent = free(c) ? nameOf(c) : NAMES[c.type];
    const field = (k) => `<label>${LABELS[k]}<textarea rows="${k === 'name' ? 1 : k === 'what' || k === 'cta' ? 4 : 2}" maxlength="${MAX[k]}" data-k="${k}">${esc(c[k])}</textarea></label>`;
    $('#fields').innerHTML = (KEYS[c.type] ?? ['line']).map(field).join('') + (isEnd(c) ? [0, 1, 2].map((i) => `<label>Fact ${i + 1}<input maxlength="80" data-ch="${i}" value="${esc(c.chapters?.[i])}"></label>`).join('') : '') +
      (isCover(c) ? `<label>Your name<input maxlength="80" data-me value="${esc(C.name)}"></label>` : '');
    const b = bad.get(c.id);
    $('#warn').textContent = b ? `“${b.text}” ${b.why}. Try shorter text.` : '';
    $('#takeOut').hidden = !free(c);
    $('#edit').showModal(); bigDraw().catch(onError);
  }
  $('#fields').addEventListener('input', (e) => {
    const { k, ch, me } = e.target.dataset;
    if (me !== undefined) C.name = e.target.value;
    else if (k) editing[k] = e.target.value.replace(/\n/g, ' ');
    else editing.chapters = [0, 1, 2].map((i) => (i === +ch ? e.target.value : editing.chapters?.[i] ?? ''));
    clearTimeout(typing);
    typing = setTimeout(async () => {
      bigDraw().catch(onError);
      const r = await api('/api/cards/check', { cards: [bare(editing)] }).catch(() => null);
      if (r) $('#warn').textContent = r.unverified.length ? `Not in your data: ${r.unverified.join(', ')}. Make sure it is right.` : '';
    }, 350);
  });
  $('#edit').addEventListener('close', () => { clearTimeout(typing); changed(); });
  $('#takeOut').addEventListener('click', () => { path = path.filter((x) => x !== editing); $('#edit').close(); });
  $('#own').addEventListener('click', () => {
    const c = { id: nextId++, type: 'project', name: 'My project', what: 'What it does, in one sentence.', proof: '', art: cards.filter((x) => x.type === 'project').length };
    cards.push(c); add(c); changed(); edit(c); $('#fields textarea').select();
  });
  $('#backBtn').addEventListener('click', async () => {
    try { await flush(); const now = look(); take(await api('/api/cards/back', {})); Object.assign(C, now); changed(); } catch (e) { onError(e); }
  });

  return {
    get carousel() { return C; },
    // Always read again: a chat agent may have changed something in the meantime.
    async load() { await flush(); return take(await api('/api/cards')); },
    async start(index) { await flush(); return take(await api('/api/cards/start', { index })); },
    show() { go(); redraw(0); },
    set(words) { Object.assign(C, words); if (words.theme) redraw(0); save(); },
    async build() { save(); await flush(); return api('/api/cards/build', {}); },
    clear() { clearTimeout(timer); timer = null; take({ pool: [], mine: [] }); C = null; },
  };
}
