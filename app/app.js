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

// ---------- navigation ----------
function go(n) {
  S.step = n;
  $$('.step').forEach((s) => s.classList.toggle('on', +s.dataset.step === n));
  $$('#rail button').forEach((b) => { b.classList.toggle('on', +b.dataset.step === n); b.classList.toggle('done', +b.dataset.step < n); });
  scrollTo({ top: 0, behavior: 'smooth' });
  if (n === 4) renderStoryStep();
  if (n === 5) renderStudio();
}
$$('#rail button, [data-next]').forEach((b) => b.addEventListener('click', () => go(+(b.dataset.step ?? b.dataset.next))));

// ---------- 01 style ----------
function renderThemes() {
  $('#themes').innerHTML = S.themes.map((t) => `
    <div class="theme ${t.id === S.theme ? 'on' : ''}" data-id="${t.id}">
      <div class="thumb" style="background-image:url('${(t.id === S.theme ? t.thumbs[S.variant] : null) ?? Object.values(t.thumbs).find(Boolean) ?? ''}')"></div>
      <div class="meta"><b>${esc(t.name)}</b>${t.variants.length > 1 ? `<div class="swatches">${t.variants.map((v) => `<i title="${esc(v)}" data-v="${v}" class="${t.id === S.theme && v === S.variant ? 'on' : ''}" style="background-image:url('${t.thumbs[v] ?? ''}')"></i>`).join('')}</div>` : ''}</div>
    </div>`).join('');
  $$('.theme').forEach((el) => el.addEventListener('click', (e) => {
    const t = S.themes.find((x) => x.id === el.dataset.id);
    S.theme = t.id; S.variant = e.target.dataset.v ?? (S.theme === t.id && t.variants.includes(S.variant) ? S.variant : t.variants[0]);
    renderThemes();
  }));
  const t = S.themes.find((x) => x.id === S.theme);
  $('#themePick').textContent = t ? `${t.name}${t.variants.length > 1 ? ' · ' + S.variant : ''}` : '';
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
  $('#yr').textContent = String(a.year).slice(2);
  $('#reviewTitle').innerHTML = `${esc(a.person?.name?.split(' ')[0] || 'Your')}${a.person?.name ? '’s' : ''}<br><em>${a.year}.</em>`;
  $('#year').innerHTML = a.years.map((y) => `<option ${y === a.year ? 'selected' : ''}>${y}</option>`).join('');
  $('#found').innerHTML = a.found.map((f) => `<span class="chip">${esc(f)}</span>`).join('');
  const cells = [
    [s.posts, 'posts', `${fmt(s.postsPrevYear)} the year before`], [s.impressions, 'impressions'], [s.membersReached, 'people reached'],
    [s.followersGained, 'new followers'], [s.newConnections, 'new connections', `${fmt(s.totalConnections)} in total`], [s.comments, 'comments written'],
    [s.reactionsGiven, 'reactions given'], [s.longestStreakWeeks, 'week posting streak'], [s.busiestHour, `favorite time`, s.busiestWeekday && `on ${s.busiestWeekday}s`],
    [s.topSkillEndorsements, 'endorsements', s.topSkill], [a.topPost?.impressions, 'views on top post', a.topPost?.hook], [a.career?.length || null, 'career moments', a.career?.map((c) => c.what).join(' · ')],
  ].filter(([v]) => v !== undefined && v !== null);
  $('#numbers').innerHTML = cells.map(([v, label, sub], i) => `<div class="num ${i === 0 ? 'hot' : ''}" style="animation-delay:${i * 45}ms"><b>${esc(fmt(v))}</b><span>${esc(label)}</span>${sub ? `<br><span>${esc(sub)}</span>` : ''}</div>`).join('');
  const brief = JSON.stringify(a.brief, null, 2);
  $('#brief').textContent = brief;
  $('#briefSize').textContent = `${(brief.length / 1000).toFixed(1)}k characters`;
}
$('#year').addEventListener('change', (e) => analyze(+e.target.value));
$$('[data-opt]').forEach((i) => i.addEventListener('change', () => S.analysis && analyze(S.analysis.year)));

// ---------- 04 story ----------
let poll = null, agentSince = 0;
function renderStoryStep() {
  $('#tones').innerHTML = (S.meta?.tones ?? []).map((t) => `<button class="chip ${t === S.tone ? 'on' : ''}" data-tone="${t}">${t}</button>`).join('');
  $$('#tones .chip').forEach((b) => b.addEventListener('click', () => { S.tone = b.dataset.tone; renderStoryStep(); api('/api/prompt', { tone: S.tone }).catch(() => {}); }));
  const env = S.meta?.providers?.anthropic?.hasEnvKey;
  $('#anthropicEnv').textContent = env ? 'found in ANTHROPIC_API_KEY, leave blank' : '';
  if (!S.analysis) msg($('#storyMsg'), 'Add your data in step 02 first, or write the story yourself.');
  setProvider(S.provider);
}
function setProvider(p) {
  S.provider = p;
  $$('#providers button').forEach((b) => b.classList.toggle('on', b.dataset.p === p));
  $$('.panel').forEach((el) => (el.hidden = el.dataset.p !== p));
  clearInterval(poll);
  if (p === 'agent' && S.step === 4) {
    agentSince = Date.now() - 2000;
    poll = setInterval(async () => {
      const r = await api('/api/story/options').catch(() => null);
      if (r?.options && r.updated > agentSince) { clearInterval(poll); showOptions(r.options); $('#agentWait').textContent = 'Got it.'; }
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
    <button class="option" data-i="${i}" style="animation-delay:${i * 90}ms">
      <div class="arch">${esc(archName(o.archetype))}</div>
      <h3>${esc(o.title)}</h3><p>${esc(o.kicker)}</p>
      <ul>${o.chapters.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
      <p class="why">${esc(o.why)}</p>
    </button>`).join('');
  $$('.option').forEach((el) => el.addEventListener('click', () => choose(S.options[+el.dataset.i], el)));
}
const SCENES = ['cover', 'reach', 'posts', 'rhythm', 'topPost', 'network', 'builder', 'closing'];
function choose(o, el) {
  S.chosen = structuredClone(o);
  $$('.option').forEach((x) => x.classList.toggle('on', x === el));
  $('#editor').hidden = false;
  $('#eTitle').value = o.title; $('#eKicker').value = o.kicker; $('#eCaption').value = o.caption;
  $('#eName').value = S.analysis?.person?.name ?? '';
  $$('.eCh').forEach((inp, i) => (inp.value = o.chapters[i] ?? ''));
  $('#eDeck').innerHTML = SCENES.map((s) => `<button class="chip ${o.deck.includes(s) ? 'on' : ''}" data-s="${s}">${s}</button>`).join('');
  $$('#eDeck .chip').forEach((b) => b.addEventListener('click', () => { if (!['cover', 'closing'].includes(b.dataset.s)) b.classList.toggle('on'); }));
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
  $('#deckTitle').innerHTML = `<em>${esc(S.story?.arc?.title ?? 'Sample story')}</em>`;
  $('#caption').value = S.story?.caption ?? '';
  $('#themeSwitch').innerHTML = S.themes.map((t) => `<button class="chip ${t.id === S.theme ? 'on' : ''}" data-t="${t.id}">${esc(t.name)}</button>`).join('');
  const t = S.themes.find((x) => x.id === S.theme);
  $('#variantSwitch').innerHTML = t.variants.length > 1 ? t.variants.map((v) => `<button class="chip ${v === S.variant ? 'on' : ''}" data-v="${v}">${esc(v)}</button>`).join('') : '';
  $$('#themeSwitch .chip').forEach((b) => b.addEventListener('click', () => { S.theme = b.dataset.t; S.variant = S.themes.find((x) => x.id === S.theme).variants[0]; renderStudio(); }));
  $$('#variantSwitch .chip').forEach((b) => b.addEventListener('click', () => { S.variant = b.dataset.v; renderStudio(); }));
  const frame = $('#deck');
  frame.onload = () => { S.slides = frame.contentDocument.querySelectorAll('.slide').length; showSlide(Math.min(S.slide, S.slides)); };
  frame.src = `/api/deck.html?theme=${S.theme}&variant=${S.variant}${sample ? '&src=sample' : ''}`;
  fit();
}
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
