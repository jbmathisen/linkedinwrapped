// The onboarding flow. Talks only to the local server (server.mjs).
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : n ?? '—');

const S = { step: 1, themes: [], theme: null, variant: null, tone: 'proud', provider: 'anthropic', options: [], chosen: null, analysis: null, story: null, slide: 1, slides: 1, meta: null };

async function api(path, body, headers = {}) {
  const res = await fetch(path, body === undefined ? {} : { method: 'POST', headers: body instanceof Blob ? headers : { 'content-type': 'application/json', ...headers }, body: body instanceof Blob ? body : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? res.statusText);
  return data;
}
const msg = (el, text, kind = '') => { el.textContent = text; el.className = `msg ${kind}`; };

// ---------- the report takes the chosen style's colour ----------
const ACCENT = {
  'swiss-spray': { _: '#E3261B' }, 'data-poetry': { _: '#C2410C' }, 'riso-block': { _: '#FF48B0' },
  dither: { mac: '#FF4A1C', cobalt: '#1630D8', phosphor: '#8CFF6E', _: '#FF4A1C' },
  heatmap: { ultra: '#9B3CFF', noctiluca: '#1F5BFF', negative: '#6E56CF', _: '#9B3CFF' },
  spray: { ember: '#FF6B2C', lagoon: '#2EE6C5', ultraviolet: '#C3A1FF', citrus: '#C6F25A', _: '#FF6B2C' },
};
const lum = (hex) => { const c = hex.match(/\w\w/g).map((h) => { const v = parseInt(h, 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
function paint() {
  const a = ACCENT[S.theme]?.[S.variant] ?? ACCENT[S.theme]?._ ?? '#121212';
  const on = contrast(a, '#FFFFFF') >= contrast(a, '#121212') ? '#FFFFFF' : '#121212';
  document.documentElement.style.setProperty('--accent', a);
  document.documentElement.style.setProperty('--on-accent', on);
}
const themeLabel = () => { const t = S.themes.find((x) => x.id === S.theme); return t ? `${t.name}${t.variants.length > 1 ? ', ' + S.variant : ''}` : ''; };
function rail() {
  const s = S.analysis?.stats;
  $('#st1').textContent = themeLabel();
  $('#st2').textContent = files.size ? `${files.size} file${files.size > 1 ? 's' : ''}` : 'Not added yet';
  $('#st3').textContent = s ? `${fmt(s.posts)} posts in ${S.analysis.year}` : 'Not read yet';
  $('#st4').textContent = S.chosen?.title || S.story?.arc?.title || (S.options.length ? `${S.options.length} pitches` : 'Not chosen yet');
  $('#st5').textContent = S.story ? 'Ready to download' : 'Sample preview';
}

// ---------- navigation ----------
function go(n) {
  S.step = n;
  $$('.step').forEach((s) => s.classList.toggle('on', +s.dataset.step === n));
  $$('#rail button').forEach((b) => { const on = +b.dataset.step === n; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
  scrollTo({ top: 0 });
  rail();
  if (n === 4) renderStoryStep();
  if (n === 5) renderStudio();
}
$$('#rail button, [data-next]').forEach((b) => b.addEventListener('click', () => go(+(b.dataset.step ?? b.dataset.next))));

// ---------- 01 style ----------
function renderThemes() {
  $('#themes').innerHTML = S.themes.map((t, i) => {
    const on = t.id === S.theme;
    const img = (on ? t.thumbs[S.variant] : null) ?? Object.values(t.thumbs).find(Boolean) ?? '';
    return `<figure class="plate ${on ? 'on' : ''}" data-id="${t.id}" role="radio" aria-checked="${on}" tabindex="${on ? 0 : -1}" aria-label="${esc(t.name)}">
      <span class="thumb" style="background-image:url('${img}')"></span>
      <figcaption><b>${esc(t.name)}</b><span class="no">Plate ${i + 1}</span></figcaption>
      ${t.variants.length > 1 ? `<div class="vars">${t.variants.map((v) => `<i title="${esc(v)}" data-v="${v}" class="${on && v === S.variant ? 'on' : ''}" style="background-image:url('${t.thumbs[v] ?? ''}')"></i>`).join('')}</div>` : ''}
    </figure>`;
  }).join('');
  const pick = (el, v) => {
    const t = S.themes.find((x) => x.id === el.dataset.id);
    S.theme = t.id; S.variant = v ?? (t.variants.includes(S.variant) ? S.variant : t.variants[0]);
    renderThemes(); $(`.plate[data-id="${t.id}"]`)?.focus();
  };
  $$('.plate').forEach((el) => {
    el.addEventListener('click', (e) => pick(el, e.target.dataset.v));
    el.addEventListener('keydown', (e) => {
      const all = $$('.plate'), i = all.indexOf(el);
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); pick(el); }
      if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); pick(all[(i + (/Right|Down/.test(e.key) ? 1 : all.length - 1)) % all.length]); }
    });
  });
  $('#themePick').textContent = themeLabel();
  paint(); rail();
}

// ---------- 02 data ----------
const files = new Set();
async function addFiles(list) {
  const keep = [...list].filter((f) => /\.(zip|csv|xlsx)$/i.test(f.name));
  if (!keep.length) return msg($('#dataMsg'), 'That doesn’t look like a LinkedIn export (.zip, .csv or .xlsx).', 'err');
  for (const f of keep) {
    msg($('#dataMsg'), `Reading ${f.name}`, 'busy');
    await api('/api/files', f, { 'x-name': encodeURIComponent(f.webkitRelativePath || f.name) });
    files.add(f.name);
  }
  showFiles();
}
function showFiles() {
  $('#fileList').innerHTML = [...files].slice(0, 40).map((f) => `<li>${esc(f)}</li>`).join('') + (files.size > 40 ? `<li>+ ${files.size - 40} more</li>` : '');
  msg($('#dataMsg'), files.size ? `${files.size} file${files.size > 1 ? 's' : ''} ready` : '');
  rail();
}
$('#zip').addEventListener('change', (e) => addFiles(e.target.files));
$('#folder').addEventListener('change', (e) => addFiles(e.target.files));
const drop = $('#drop');
['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('over')));
drop.addEventListener('drop', (e) => { e.preventDefault(); addFiles(e.dataTransfer.files); });
$('#useSample').addEventListener('click', async () => {
  const r = await api('/api/sample', {});
  files.clear(); r.files.forEach((f) => files.add(`sample / ${f}`)); showFiles();
});

const extras = () => Object.fromEntries($$('[data-extra]').map((i) => [i.dataset.extra, i.value.trim()]).filter(([, v]) => v));
const toggles = () => Object.fromEntries($$('[data-opt]').map((i) => [i.dataset.opt, i.checked]));
async function analyze(year) {
  msg($('#dataMsg'), 'Reading your year', 'busy');
  try {
    S.analysis = await api('/api/analyze', { year, extra: extras(), notes: $('#notes').value.trim(), tone: S.tone, ...toggles() });
    renderReview();
    msg($('#dataMsg'), '');
    return true;
  } catch (e) { msg($('#dataMsg'), e.message, 'err'); alertOnReview(e.message); return false; }
}
const alertOnReview = (m) => { if (S.step === 3) $('#briefSize').textContent = m; };
$('#analyze').addEventListener('click', async () => { if (await analyze()) go(3); });

// ---------- 03 review ----------
function renderReview() {
  const a = S.analysis, s = a.stats;
  $('#yr').textContent = a.year;
  $('#colYear').textContent = a.year;
  const first = a.person?.name?.split(' ')[0];
  $('#reviewTitle').textContent = first ? `${first}’s ${a.year}.` : `Your ${a.year}.`;
  $('#year').innerHTML = a.years.map((y) => `<option ${y === a.year ? 'selected' : ''}>${y}</option>`).join('');
  $('#found').textContent = a.found.length ? a.found.join(', ') + '.' : 'nothing yet.';
  const rows = [
    ['Posts', s.posts, null, s.postsPrevYear != null && `${fmt(s.postsPrevYear)} the year before`], ['Impressions', s.impressions], ['People reached', s.membersReached],
    ['New followers', s.followersGained], ['New connections', s.newConnections, null, s.totalConnections != null && `${fmt(s.totalConnections)} connections in total`],
    ['Comments written', s.comments], ['Reactions given', s.reactionsGiven], ['Longest posting streak, weeks', s.longestStreakWeeks],
    ['Favourite time to post', s.busiestHour, null, s.busiestWeekday && `Mostly on ${s.busiestWeekday}s`],
    ['Endorsements', s.topSkillEndorsements, null, s.topSkill && `Most for ${s.topSkill}`],
    ['Views on your top post', a.topPost?.impressions, null, a.topPost?.hook && `“${a.topPost.hook}”`],
    ['Career moments', a.career?.length || null, null, a.career?.map((c) => c.what).join('; ')],
  ].filter(([, v]) => v !== undefined && v !== null);
  $('#numbers').innerHTML = rows.map(([label, v, prev, note], i) => `<tr class="${i === 0 ? 'lead' : ''}">
    <td>${esc(label)}</td><td class="num">${esc(fmt(v))}</td><td class="note">${note ? esc(note) : ''}</td></tr>`).join('');
  const brief = JSON.stringify(a.brief, null, 2);
  $('#brief').textContent = brief;
  $('#briefSize').textContent = `(${(brief.length / 1000).toFixed(1)}k characters)`;
  rail();
}
$('#year').addEventListener('change', (e) => analyze(+e.target.value));
$$('[data-opt]').forEach((i) => i.addEventListener('change', () => S.analysis && analyze(S.analysis.year)));

// ---------- 04 story ----------
let poll = null, agentSince = 0;
function renderStoryStep() {
  $('#tones').innerHTML = (S.meta?.tones ?? []).map((t) => `<button class="chip ${t === S.tone ? 'on' : ''}" data-tone="${t}" aria-pressed="${t === S.tone}">${t}</button>`).join('');
  $$('#tones .chip').forEach((b) => b.addEventListener('click', () => { S.tone = b.dataset.tone; renderStoryStep(); api('/api/prompt', { tone: S.tone }).catch(() => {}); }));
  const env = S.meta?.providers?.anthropic?.hasEnvKey;
  $('#anthropicEnv').textContent = env ? 'found in ANTHROPIC_API_KEY, leave blank' : '';
  if (!S.analysis) msg($('#storyMsg'), 'Add your data in step 02 first, or write the story yourself.');
  setProvider(S.provider);
}
function setProvider(p) {
  S.provider = p;
  $$('#providers button').forEach((b) => { b.classList.toggle('on', b.dataset.p === p); b.setAttribute('aria-selected', b.dataset.p === p); });
  $$('.panel').forEach((el) => (el.hidden = el.dataset.p !== p));
  clearInterval(poll);
  if (p === 'agent' && S.step === 4) {
    agentSince = Date.now() - 2000;
    poll = setInterval(async () => {
      const r = await api('/api/story/options').catch(() => null);
      if (r?.options && r.updated > agentSince) { clearInterval(poll); showOptions(r.options); $('#agentWait').textContent = 'Got it. Pick a story below.'; $('#agentWait').classList.add('done'); }
    }, 3000);
  }
}
$$('#providers button').forEach((b) => b.addEventListener('click', () => setProvider(b.dataset.p)));
$$('[data-preset]').forEach((b) => b.addEventListener('click', () => { const [u, m] = b.dataset.preset.split('|'); $('#oaBase').value = u; $('#oaModel').value = m; $('#oaModel').focus(); }));

$$('[data-gen]').forEach((b) => b.addEventListener('click', async () => {
  const p = b.dataset.gen;
  const cfg = p === 'anthropic' ? { apiKey: $('#anthropicKey').value.trim(), model: $('#anthropicModel').value.trim() } : { apiKey: $('#oaKey').value.trim(), baseUrl: $('#oaBase').value.trim(), model: $('#oaModel').value.trim() };
  b.disabled = true;
  msg($('#storyMsg'), 'Reading your year and pitching three stories. This can take a minute', 'busy');
  try { showOptions((await api('/api/story/generate', { provider: p, tone: S.tone, ...cfg })).options); }
  catch (e) { msg($('#storyMsg'), e.message, 'err'); }
  finally { b.disabled = false; }
}));
$('#copyPrompt').addEventListener('click', async () => {
  try { const { prompt } = await api('/api/prompt', { tone: S.tone }); await navigator.clipboard.writeText(prompt); msg($('#promptMsg'), 'Copied. Paste it into your chat.'); }
  catch (e) { msg($('#promptMsg'), e.message, 'err'); }
});
$('#usePaste').addEventListener('click', async () => {
  try { showOptions((await api('/api/story/options', { text: $('#pasteBox').value })).options); }
  catch (e) { msg($('#storyMsg'), 'Could not read that answer: ' + e.message, 'err'); }
});

const archName = (id) => S.meta?.archetypes?.find((a) => a.id === id)?.name ?? id;
function showOptions(options) {
  S.options = options;
  msg($('#storyMsg'), 'Pick the one that sounds like your year. You can edit everything after.');
  $('#options').innerHTML = options.map((o, i) => `
    <button class="option" data-i="${i}" aria-pressed="false">
      <span class="arch">${esc(archName(o.archetype))}<em>Chosen</em></span>
      <h2>${esc(o.title)}</h2><p>${esc(o.kicker)}</p>
      <ol>${o.chapters.map((c) => `<li>${esc(c)}</li>`).join('')}</ol>
      <p class="why">${esc(o.why)}</p>
    </button>`).join('');
  rail();
  $$('.option').forEach((el) => el.addEventListener('click', () => choose(S.options[+el.dataset.i], el)));
}
const SCENES = ['cover', 'reach', 'posts', 'rhythm', 'topPost', 'network', 'builder', 'closing'];
const SCENE_NAMES = { cover: 'Cover', reach: 'Reach', posts: 'Posts', rhythm: 'Rhythm', topPost: 'Top post', network: 'Network', builder: 'Builder', closing: 'Closing' };
function choose(o, el) {
  S.chosen = structuredClone(o);
  $$('.option').forEach((x) => { x.classList.toggle('on', x === el); x.setAttribute('aria-pressed', x === el); });
  $('#editor').hidden = false;
  $('#eTitle').value = o.title; $('#eKicker').value = o.kicker; $('#eCaption').value = o.caption;
  $('#eName').value = S.analysis?.person?.name ?? '';
  $$('.eCh').forEach((inp, i) => (inp.value = o.chapters[i] ?? ''));
  const fixed = ['cover', 'closing'];
  $('#eDeck').innerHTML = SCENES.map((s) => { const on = o.deck.includes(s) || fixed.includes(s); return `<button class="chip ${on ? 'on' : ''} ${fixed.includes(s) ? 'fixed' : ''}" data-s="${s}" aria-pressed="${on}" ${fixed.includes(s) ? 'aria-disabled="true" title="Always included"' : ''}>${SCENE_NAMES[s]}</button>`; }).join('');
  $$('#eDeck .chip').forEach((b) => b.addEventListener('click', () => { if (!fixed.includes(b.dataset.s)) b.setAttribute('aria-pressed', b.classList.toggle('on')); }));
  rail();
  $('#build').disabled = false;
  $('#editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
$('#writeOwn').addEventListener('click', () => choose({ archetype: 'chapter-two', title: '', kicker: '', chapters: ['', '', ''], deck: S.themes.find((t) => t.id === S.theme)?.deck ?? ['cover', 'posts', 'closing'], caption: '', why: '' }, null));
$('#build').addEventListener('click', async () => {
  const option = { ...S.chosen, title: $('#eTitle').value.trim() || 'My year on LinkedIn', kicker: $('#eKicker').value.trim(), caption: $('#eCaption').value,
    chapters: $$('.eCh').map((i) => i.value.trim()).filter(Boolean), deck: $$('#eDeck .chip.on').map((b) => b.dataset.s) };
  try {
    if (!S.analysis) throw new Error('Add your data in step 02 first.');
    S.story = (await api('/api/story/choose', { option, name: $('#eName').value.trim(), extra: extras() })).story;
    go(5);
  } catch (e) { msg($('#storyMsg'), e.message, 'err'); }
});

// ---------- 05 carousel ----------
function renderStudio() {
  const sample = !S.story;
  $('#sampleNote').hidden = !sample;
  $('#deckTitle').textContent = S.story?.arc?.title ?? 'Sample story';
  $('#caption').value = S.story?.caption ?? '';
  $('#themeSwitch').innerHTML = S.themes.map((t) => `<option value="${t.id}" ${t.id === S.theme ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
  const t = S.themes.find((x) => x.id === S.theme);
  $('#variantWrap').hidden = t.variants.length < 2;
  $('#variantSwitch').innerHTML = t.variants.map((v) => `<option ${v === S.variant ? 'selected' : ''}>${esc(v)}</option>`).join('');
  paint(); rail();
  const frame = $('#deck');
  frame.onload = () => { S.slides = frame.contentDocument.querySelectorAll('.slide').length; showSlide(Math.min(S.slide, S.slides)); };
  frame.src = `/api/deck.html?theme=${S.theme}&variant=${S.variant}${sample ? '&src=sample' : ''}`;
  fit();
}
$('#themeSwitch').addEventListener('change', (e) => { S.theme = e.target.value; S.variant = S.themes.find((x) => x.id === S.theme).variants[0]; renderThemes(); renderStudio(); });
$('#variantSwitch').addEventListener('change', (e) => { S.variant = e.target.value; renderThemes(); renderStudio(); });
function showSlide(i) {
  S.slide = Math.max(1, Math.min(S.slides, i));
  const doc = $('#deck').contentDocument;
  doc.body.classList.add('single');
  doc.querySelectorAll('.slide').forEach((s) => s.classList.toggle('on', +s.dataset.i === S.slide));
  $('#pos').textContent = `${S.slide} / ${S.slides}`;
}
const fit = () => { const box = $('#frameBox'); $('#deck').style.transform = `scale(${box.clientWidth / 1080})`; };
addEventListener('resize', fit);
$('#prev').addEventListener('click', () => showSlide(S.slide - 1));
$('#next').addEventListener('click', () => showSlide(S.slide + 1));
addEventListener('keydown', (e) => { if (S.step === 5 && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { if (e.key === 'ArrowLeft') showSlide(S.slide - 1); if (e.key === 'ArrowRight') showSlide(S.slide + 1); } });
$('#pdf').addEventListener('click', async () => {
  const b = $('#pdf'); b.disabled = true;
  msg($('#pdfMsg'), 'Rendering the PDF in your browser engine', 'busy');
  try {
    const r = await api('/api/export', { theme: S.theme, variant: S.variant, src: S.story ? 'story' : 'sample' });
    const a = Object.assign(document.createElement('a'), { href: r.url, download: r.url.split('/').pop() }); a.click();
    msg($('#pdfMsg'), `Saved ${r.slides} slides: ${r.url.replace('/output/', 'output/')}`);
  } catch (e) { msg($('#pdfMsg'), S.meta?.browser ? e.message : 'No Chrome or Edge found. Open the preview and print to PDF, or set WRAPPED_BROWSER.', 'err'); }
  finally { b.disabled = false; }
});

$$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const el = $('#' + b.dataset.copy);
  await navigator.clipboard.writeText(el.value ?? el.textContent);
  const t = b.textContent; b.textContent = 'Copied'; setTimeout(() => (b.textContent = t), 1400);
}));

// ---------- boot ----------
(async () => {
  [S.themes, S.meta, { story: S.story }] = await Promise.all([api('/api/themes'), api('/api/meta'), api('/api/story')]);
  S.theme = S.themes.find((t) => t.id === 'dither')?.id ?? S.themes[0].id;
  S.variant = S.themes.find((t) => t.id === S.theme).variants[0];
  renderThemes();
  // #demo-3 (or 4, 5) jumps to a step with the sample data, for a quick look and for README screenshots.
  const demo = +(location.hash.match(/^#demo-([2-5])$/)?.[1] ?? 0);
  if (demo) {
    const r = await api('/api/sample', {}); r.files.forEach((f) => files.add(`sample / ${f}`)); showFiles();
    if (demo >= 3) await analyze();
    if (demo >= 4) { const o = await api('/api/story/options'); if (o.options) showOptions(o.options); }
  }
  go(demo || 1);
})();
