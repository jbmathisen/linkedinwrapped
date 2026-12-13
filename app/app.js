// The five steps. Talks only to the local server (server.mjs).
import { createWorkspace } from './workspace.js';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : n ?? '—');

const S = { step: 1, themes: [], theme: null, variant: null, tone: 'proud', goal: 'celebrate', provider: 'anthropic', options: [], chosen: null, analysis: null, sample: false, extra: {}, meta: null };

async function api(path, body, headers = {}) {
  const res = await fetch(path, body === undefined ? {} : { method: 'POST', headers: body instanceof Blob ? headers : { 'content-type': 'application/json', ...headers }, body: body instanceof Blob ? body : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? res.statusText);
  return data;
}
const msg = (el, text, kind = '') => { el.textContent = text; el.className = `msg ${kind}`; };
const ws = createWorkspace({ api, onError: (e) => msg($('#workMsg'), e.message, 'err') });

// ---------- the report takes the chosen style's colour ----------
const ACCENT = {
  'swiss-spray': { _: '#F2341C' }, 'data-poetry': { _: '#D23A0E' }, 'riso-block': { _: '#FF48B0' },
  dither: { cobalt: '#1630D8', acid: '#1C2BA4', mac: '#FF4A1C', phosphor: '#8CFF6E', _: '#1630D8' },
  heatmap: { ultra: '#9B3CFF', noctiluca: '#1F5BFF', negative: '#6E56CF', _: '#9B3CFF' },
  horizon: { clay: '#FF6457', tide: '#00ACE7', moss: '#43BB39', iris: '#D06FED', _: '#FF6457' },
  spray: { ember: '#FF6B2C', lagoon: '#2EE6C5', ultraviolet: '#C3A1FF', citrus: '#C6F25A', _: '#FF6B2C' },
};
const lum = (hex) => { const c = hex.match(/\w\w/g).map((h) => { const v = parseInt(h, 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
function paint() {
  const a = ACCENT[S.theme]?.[S.variant] ?? ACCENT[S.theme]?._ ?? '#121212';
  const on = contrast(a, '#FFFFFF') >= contrast(a, '#121212') ? '#FFFFFF' : '#121212';
  document.documentElement.style.setProperty('--accent', a);
  document.documentElement.style.setProperty('--on-accent', on);
  // The wire takes the same colour when it shows up on the light canvas.
  document.documentElement.style.setProperty('--wire', contrast(a, '#F7F8FA') >= 2.6 ? a : '#121212');
}
const themeLabel = () => { const t = S.themes.find((x) => x.id === S.theme); return t ? `${t.name}${t.variants.length > 1 ? ', ' + S.variant : ''}` : ''; };
// Tick the steps that are done. The rail says where you are, nothing more.
function rail() {
  const done = { 1: files.size > 0, 2: !!(S.analysis || ws.carousel) && S.step > 2, 3: !!ws.carousel, 4: !!ws.carousel && S.step > 4 };
  $$('#rail button').forEach((b) => b.classList.toggle('done', !!done[b.dataset.step] && +b.dataset.step !== S.step));
}

// ---------- navigation ----------
function go(n) {
  S.step = n;
  $$('.step').forEach((s) => s.classList.toggle('on', +s.dataset.step === n));
  $$('#rail button').forEach((b) => { const on = +b.dataset.step === n; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
  document.body.classList.toggle('building', n === 5);
  $(`#rail [data-step="${n}"]`).scrollIntoView({ block: 'nearest', inline: 'center' });
  scrollTo({ top: 0 });
  rail();
  if (n === 3) renderStoryStep();
  if (n === 5) openWorkspace();
}
$$('#rail button, [data-next]').forEach((b) => b.addEventListener('click', () => go(+(b.dataset.step ?? b.dataset.next))));

// ---------- 04 style ----------
const keepLook = () => ws.carousel && ws.set({ theme: S.theme, variant: S.variant });
function takeLook(c) { if (S.themes.some((t) => t.id === c?.theme)) { S.theme = c.theme; S.variant = c.variant; renderThemes(); } }
function renderThemes() {
  const plate = (t) => {
    const on = t.id === S.theme;
    const img = (on ? t.thumbs[S.variant] : null) ?? Object.values(t.thumbs).find(Boolean) ?? '';
    return `<figure class="plate ${on ? 'on' : ''}" data-id="${t.id}" role="radio" aria-checked="${on}" tabindex="${on ? 0 : -1}" aria-label="${esc(t.name)}">
      <span class="thumb" style="background-image:url('${img}')"></span>
      <figcaption><b>${esc(t.name)}</b><span class="no">Plate ${S.themes.indexOf(t) + 1}</span></figcaption>
      ${t.variants.length > 1 ? `<div class="vars">${t.variants.map((v) => `<i title="${esc(v)}" data-v="${v}" class="${on && v === S.variant ? 'on' : ''}" style="background-image:url('${t.thumbs[v] ?? ''}')"></i>`).join('')}</div>` : ''}
    </figure>`;
  };
  const spare = S.themes.filter((t) => t.backup), open = $('#themes details')?.open || spare.some((t) => t.id === S.theme);
  $('#themes').innerHTML = S.themes.filter((t) => !t.backup).map(plate).join('') + `<details class="spare" ${open ? 'open' : ''}><summary>Backup library: ${spare.length} more styles</summary><div class="plates">${spare.map(plate).join('')}</div></details>`;
  const pick = (el, v) => {
    const t = S.themes.find((x) => x.id === el.dataset.id);
    S.theme = t.id; S.variant = v ?? (t.variants.includes(S.variant) ? S.variant : t.variants[0]);
    renderThemes(); keepLook(); $(`.plate[data-id="${t.id}"]`)?.focus();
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

// ---------- 01 data ----------
const files = new Set();
async function addFiles(list) {
  const keep = [...list].filter((f) => /\.(zip|csv|xlsx)$/i.test(f.name));
  if (!keep.length) return msg($('#dataMsg'), 'That doesn’t look like a LinkedIn export (.zip, .csv or .xlsx).', 'err');
  // Your own files replace the sample; never mix the two.
  if (S.sample) { await api('/api/reset', {}); await loadExtras(); files.clear(); forget(); }
  for (const f of keep) {
    msg($('#dataMsg'), `Reading ${f.name}`, 'busy');
    await api('/api/files', f, { 'x-name': encodeURIComponent(f.webkitRelativePath || f.name) });
    files.add(f.name);
  }
  showFiles();
}
function showFiles(sample = false) {
  S.sample = sample;
  $('#startEmpty').hidden = files.size > 0;
  $('#startReady').hidden = !files.size;
  $('#readyTitle').textContent = sample ? 'The sample data is in.' : 'Your LinkedIn data is in.';
  $('#fileList').innerHTML = [...files].sort().map((f) => `<li>${esc(f)}</li>`).join('');
  $('#filesTitle').textContent = sample ? 'Sample files' : `Your files (${files.size})`;
  msg($('#dataMsg'), '');
  rail();
}
// A dropped folder arrives as a directory entry, so walk it to reach the files inside.
async function dropped(dt) {
  const read = async (entry) => {
    if (entry.isFile) return [await new Promise((ok, no) => entry.file(ok, no))];
    const r = entry.createReader(), all = [];
    for (;;) { const part = await new Promise((ok, no) => r.readEntries(ok, no)); if (!part.length) break; all.push(...part); }
    return (await Promise.all(all.map(read))).flat();
  };
  const entries = [...dt.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean), plain = [...dt.files];
  return entries.length ? (await Promise.all(entries.map(read))).flat() : plain;
}
const add = (list) => addFiles(list).catch((e) => msg($('#dataMsg'), e.message, 'err'));
['#zip', '#zip2', '#folder'].forEach((id) => $(id).addEventListener('change', async (e) => { await add(e.target.files); e.target.value = ''; }));
const drop = $('#drop');
['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('over')));
drop.addEventListener('drop', async (e) => { e.preventDefault(); add(await dropped(e.dataTransfer)); });
const ASK = $('#storyLede').textContent;
// What the page remembers about one person's stories. Called when the person changes.
function forget() { S.analysis = null; S.options = []; S.chosen = null; ws.clear(); $('#options').innerHTML = ''; $('#analysisBox').hidden = true; $('#ask').classList.add('alone'); $('#ask').open = true; $('#storyLede').textContent = ASK; $('#resume').hidden = true; }
// Extras are kept on the server, so what an agent added in the chat shows up here too.
async function loadExtras() { const x = await api('/api/extras'); S.extra = x.extra; $('#notes').value = x.notes; }
async function useSample() {
  const r = await api('/api/sample', {});
  forget();
  await loadExtras();
  files.clear(); r.files.forEach((f) => files.add(f)); showFiles(true);
}
$('#useSample').addEventListener('click', useSample);
$('#startOver').addEventListener('click', async () => {
  await api('/api/reset', { forget: true }); await loadExtras();
  files.clear(); forget();
  $('#filesBox').close(); showFiles(); go(1);
});
$$('[data-open]').forEach((b) => b.addEventListener('click', () => $('#' + b.dataset.open).showModal()));
$$('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));

$('#resume').addEventListener('click', () => go(5));

const extras = () => S.extra;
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
const alertOnReview = (m) => { if (S.step === 2) $('#briefSize').textContent = m; };
$('#analyze').addEventListener('click', async () => { if (await analyze()) go(2); });

// ---------- 02 numbers ----------
function renderReview() {
  const a = S.analysis, s = a.stats;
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
  const added = (id, on, yes, no) => { $(id).textContent = on ? `✓ ${yes}` : no; };
  added('#aiBtn', $('#notes').value.trim(), 'Summary added', 'Ask your AI about your year');
  added('#gitBtn', S.extra.githubRepos, 'GitHub added', 'Add GitHub');
  added('#reachBtn', s.impressions, 'Impressions added', 'Add impressions');
  $('#briefSize').textContent = `(${(brief.length / 1000).toFixed(1)}k characters)`;
  rail();
}
$('#year').addEventListener('change', (e) => analyze(+e.target.value));
$$('[data-opt], #notes').forEach((i) => i.addEventListener('change', () => S.analysis && analyze(S.analysis.year)));
$('#xlsx').addEventListener('change', async (e) => { await add(e.target.files); e.target.value = ''; $('#reachBox').close(); if (!await analyze(S.analysis?.year)) go(1); });
$('#copyAsk').addEventListener('click', async (e) => { await navigator.clipboard.writeText((await api('/api/extras')).ask); e.target.textContent = 'Copied'; });
$('#gitGo').addEventListener('click', async () => {
  const user = $('#gitUser').value.trim();
  if (!user) return msg($('#gitMsg'), 'Type your GitHub username first.', 'err');
  msg($('#gitMsg'), 'Asking GitHub', 'busy');
  try {
    const g = await api('/api/github', { user, year: S.analysis.year });
    if (!g.extra.githubRepos) return msg($('#gitMsg'), `No new public repositories in ${S.analysis.year}.`);
    S.extra = { ...S.extra, ...g.extra };
    await analyze(S.analysis.year);
    msg($('#gitMsg'), `Added: ${g.extra.githubRepos} new ${g.source} in ${S.analysis.year}.`);
  } catch (e) { msg($('#gitMsg'), e.message, 'err'); }
});

// ---------- 03 story ----------
let poll = null, agentSince = 0;
function renderStoryStep() {
  $('#goals').innerHTML = Object.entries(S.meta?.goals ?? {}).map(([k, label]) => `<button class="chip ${k === S.goal ? 'on' : ''}" data-goal="${k}" aria-pressed="${k === S.goal}">${esc(label)}</button>`).join('');
  $$('#goals .chip').forEach((b) => b.addEventListener('click', () => { S.goal = b.dataset.goal; renderStoryStep(); refreshPrompt(); }));
  $('#tones').innerHTML = (S.meta?.tones ?? []).map((t) => `<button class="chip ${t === S.tone ? 'on' : ''}" data-tone="${t}" aria-pressed="${t === S.tone}">${t}</button>`).join('');
  $$('#tones .chip').forEach((b) => b.addEventListener('click', () => { S.tone = b.dataset.tone; renderStoryStep(); refreshPrompt(); }));
  const env = S.meta?.providers?.anthropic?.hasEnvKey;
  $('#anthropicEnv').textContent = env ? 'found in ANTHROPIC_API_KEY, leave blank' : '';
  if (!S.analysis) msg($('#storyMsg'), 'Add your data in step 1 first, or write the story yourself.');
  setProvider(S.provider);
  // Stories that are already there (the sample's, or from a chat) need no new pitch.
  if (!S.options.length) api('/api/story/options').then((r) => r.options && !S.options.length && showOptions(r)).catch(() => {});
  storyButton();
}
function setProvider(p) {
  S.provider = p;
  $$('#providers button').forEach((b) => { b.classList.toggle('on', b.dataset.p === p); b.setAttribute('aria-selected', b.dataset.p === p); });
  $$('.panel').forEach((el) => (el.hidden = el.dataset.p !== p));
  clearInterval(poll);
  if (p === 'agent' && S.step === 3) {
    refreshPrompt();
    agentSince = Date.now() - 2000;
    poll = setInterval(async () => {
      const r = await api('/api/story/options').catch(() => null);
      if (r?.options && r.updated > agentSince) { clearInterval(poll); showOptions(r); $('#agentWait').textContent = 'Got it. Pick a story above.'; $('#agentWait').classList.add('done'); }
    }, 3000);
  }
}
$$('#providers button').forEach((b) => b.addEventListener('click', () => setProvider(b.dataset.p)));
// Goal, tone and the avoid list go into every prompt, including the file a coding agent reads.
const storyOpts = () => ({ goal: S.goal, tone: S.tone, avoid: $('#avoid').value.trim() });
const refreshPrompt = () => S.analysis && api('/api/prompt', storyOpts()).catch(() => {});
$('#avoid').addEventListener('change', refreshPrompt);
const providerCfg = (p) => p === 'anthropic' ? { apiKey: $('#anthropicKey').value.trim(), model: $('#anthropicModel').value.trim() } : { apiKey: $('#oaKey').value.trim(), baseUrl: $('#oaBase').value.trim(), model: $('#oaModel').value.trim() };
$$('[data-preset]').forEach((b) => b.addEventListener('click', () => { const [u, m] = b.dataset.preset.split('|'); $('#oaBase').value = u; $('#oaModel').value = m; $('#oaModel').focus(); }));

$$('[data-gen]').forEach((b) => b.addEventListener('click', async () => {
  const p = b.dataset.gen;
  b.disabled = true;
  msg($('#storyMsg'), 'Reading your year and pitching three stories. This can take a minute', 'busy');
  try { showOptions(await api('/api/story/generate', { provider: p, ...storyOpts(), ...providerCfg(p) })); }
  catch (e) { msg($('#storyMsg'), e.message, 'err'); }
  finally { b.disabled = false; }
}));
$('#copyPrompt').addEventListener('click', async () => {
  try { const { prompt } = await api('/api/prompt', storyOpts()); await navigator.clipboard.writeText(prompt); msg($('#promptMsg'), 'Copied. Paste it into your chat.'); }
  catch (e) { msg($('#promptMsg'), e.message, 'err'); }
});
$('#usePaste').addEventListener('click', async () => {
  try { showOptions(await api('/api/story/options', { text: $('#pasteBox').value })); }
  catch (e) { msg($('#storyMsg'), 'Could not read that answer: ' + e.message, 'err'); }
});

const archName = (id) => S.meta?.archetypes?.find((a) => a.id === id)?.name ?? id;
// { analysis, options }: what the analyst found, then the pitches. Numbers not in the brief are flagged.
function showOptions({ analysis, options }) {
  S.options = options;
  const a = analysis;
  $('#analysisBox').hidden = !a;
  if (a) $('#analysisBox').innerHTML = `<h2>What stood out in your year</h2>
    <ol>${a.topFacts.map((f) => `<li>${esc(f)}</li>`).join('')}</ol>
    <dl><dt>Who it is for</dt><dd>${esc(a.audience)}</dd><dt>The one thing to remember</dt><dd>${esc(a.remember)}</dd></dl>`;
  msg($('#storyMsg'), '');
  // The stories come first now; the form that asks for them folds away.
  $('#storyLede').textContent = 'Pick the one that sounds like your year. You can change every card later.';
  $('#ask').classList.remove('alone'); $('#ask').open = false;
  if (S.step === 3) scrollTo({ top: 0, behavior: 'smooth' });
  const canRedo = S.provider === 'anthropic' || S.provider === 'openai';
  $('#options').innerHTML = options.map((o, i) => `
    <div class="pitch">
      <button class="option" data-i="${i}" aria-pressed="false">
        <span class="arch">${esc(archName(o.archetype))}<em>Chosen</em></span>
        <h2>${esc(o.title)}</h2><p>${esc(o.kicker)}</p>
        ${o.hook ? `<p class="hook">${esc(o.hook)}</p>` : ''}
        <ol>${o.chapters.map((c) => `<li>${esc(c)}</li>`).join('')}</ol>
        ${o.unverified?.length ? `<p class="flag">Check ${o.unverified.map(esc).join(', ')}: not in your numbers.</p>` : ''}
        ${o.notes?.length ? `<p class="why">Editor’s notes: ${esc(o.notes.join('; '))}.</p>` : ''}
        <p class="why">${esc(o.why)}</p>
      </button>
      ${canRedo ? `<button class="btn redo" data-redo="${i}">Pitch a different one</button>` : ''}
    </div>`).join('');
  const now = options.findIndex((o) => o.title === ws.carousel?.story);
  if (now >= 0) choose(now); else { S.chosen = null; storyButton(); }
  $$('.option').forEach((el) => el.addEventListener('click', () => choose(+el.dataset.i)));
  $$('[data-redo]').forEach((b) => b.addEventListener('click', async () => {
    b.disabled = true; b.textContent = 'Writing';
    try { showOptions(await api('/api/story/regenerate', { index: +b.dataset.redo, provider: S.provider, ...storyOpts(), ...providerCfg(S.provider) })); }
    catch (e) { msg($('#storyMsg'), e.message, 'err'); b.disabled = false; b.textContent = 'Pitch a different one'; }
  }));
}
function choose(i) {
  S.chosen = i;
  $$('.option').forEach((x) => { const on = +x.dataset.i === i; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
  storyButton();
}
// Nothing new picked, but there is a carousel: carry on with it.
function storyButton() {
  $('#build').disabled = S.chosen === null && !ws.carousel;
  $('#build').textContent = S.chosen === null && ws.carousel ? 'Keep my carousel' : 'Use this story';
}
async function layOut(i) {
  try {
    if (!files.size) throw new Error('Add your data in step 1 first.');
    // The story that is already laid out keeps every change made to it.
    if (i !== null && (i < 0 || S.options[i].title !== ws.carousel?.story)) { const { theme, variant } = S; await ws.start(i); ws.set({ theme, variant }); }
    go(4);
  } catch (e) { msg($('#storyMsg'), e.message, 'err'); }
}
$('#build').addEventListener('click', () => layOut(S.chosen));
$('#writeOwn').addEventListener('click', () => layOut(-1));

// ---------- 05 carousel ----------
async function openWorkspace() {
  msg($('#workMsg'), '');
  let error = null;
  try { takeLook(await ws.load()); } catch (e) { error = e; }
  if (S.step !== 5) return;
  $('#work').hidden = !!error; $('#noStory').hidden = !error;
  document.body.classList.toggle('building', !error);
  if (error) {
    $('#noStoryT').textContent = files.size ? error.message : 'Add your data first.';
    $('#noStoryGo').textContent = files.size ? 'Find my story' : 'Add my data';
    $('#noStoryGo').onclick = () => go(files.size ? 3 : 1);
    return;
  }
  $('#sampleNote').hidden = !S.sample;
  lookSwitch(); rail(); ws.show();
}
function lookSwitch() {
  const option = (t) => `<option value="${t.id}" ${t.id === S.theme ? 'selected' : ''}>${esc(t.name)}</option>`, t = S.themes.find((x) => x.id === S.theme);
  $('#themeSwitch').innerHTML = `${S.themes.filter((t) => !t.backup).map(option).join('')}<optgroup label="Backup library">${S.themes.filter((t) => t.backup).map(option).join('')}</optgroup>`;
  $('#variantSwitch').hidden = t.variants.length < 2;
  $('#variantSwitch').innerHTML = t.variants.map((v) => `<option value="${v}" ${v === S.variant ? 'selected' : ''}>${esc(v[0].toUpperCase() + v.slice(1))}</option>`).join('');
}
const switchLook = (theme, variant) => { S.theme = theme; S.variant = variant; renderThemes(); lookSwitch(); keepLook(); };
$('#themeSwitch').addEventListener('change', (e) => switchLook(e.target.value, S.themes.find((x) => x.id === e.target.value).variants[0]));
$('#variantSwitch').addEventListener('change', (e) => switchLook(S.theme, e.target.value));

// ---------- finish: the PDF and the words that go with it ----------
$('#finishBtn').addEventListener('click', () => {
  const c = ws.carousel, st = S.analysis?.stats;
  $('#caption').value = c.caption; $('#docTitle').value = c.documentTitle; $('#tags').value = c.hashtags.map((h) => '#' + h).join(' ');
  $('#captions').replaceChildren(...c.captions.map((o) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'link', textContent: o.title });
    b.onclick = () => { $('#caption').value = o.caption; ws.set({ caption: o.caption }); fold(); };
    return b;
  }));
  $('#captionsFrom').hidden = !c.captions.length;
  $('#whenToPost').textContent = st?.busiestWeekday && st?.busiestHour ? `You post most on ${st.busiestWeekday}s around ${st.busiestHour}, so your readers are used to hearing from you then.` : 'Post when your audience is around.';
  msg($('#pdfMsg'), ''); fold(); $('#finish').showModal(); $('#finish').scrollTop = 0;
});
$('#caption').addEventListener('input', () => { ws.set({ caption: $('#caption').value }); fold(); });
$('#docTitle').addEventListener('input', () => ws.set({ documentTitle: $('#docTitle').value }));
$('#tags').addEventListener('input', () => ws.set({ hashtags: tagList() }));
$('#pdf').addEventListener('click', async () => {
  const b = $('#pdf'); b.disabled = true;
  msg($('#pdfMsg'), 'Making the PDF. This takes a few seconds', 'busy');
  try {
    const r = await ws.build();
    Object.assign(document.createElement('a'), { href: r.url, download: r.url.split('/').pop() }).click();
    msg($('#pdfMsg'), '');
    $('#pdfMsg').innerHTML = `Saved, ${r.slides} cards. <a href="${esc(r.url)}" target="_blank" rel="noopener">Open it</a>${r.unverified.length ? `<br>Not in your data, please check: ${esc(r.unverified.join(', '))}.` : ''}`;
  } catch (e) { msg($('#pdfMsg'), S.meta?.browser ? e.message : 'No Chrome or Edge found. Install one, or set WRAPPED_BROWSER to its path.', 'err'); }
  finally { b.disabled = false; }
});

// LinkedIn shows roughly the first 140 characters (or three lines) before "...see more".
function fold() {
  const t = $('#caption').value.trim(), lines = t.split('\n').slice(0, 3).join('\n');
  const cut = lines.length > 140 ? lines.slice(0, 140).replace(/\s+\S*$/, '') : lines;
  $('#foldText').innerHTML = esc(cut || 'Your caption starts here.') + (t.length > cut.length ? ' <span class="more">…see more</span>' : '');
}
const tagList = () => $('#tags').value.split(/[\s,]+/).map((h) => h.replace(/^#/, '')).filter(Boolean);
const tagLine = () => tagList().map((h) => '#' + h).join(' ');
$('#copyAll').addEventListener('click', async () => {
  await navigator.clipboard.writeText([$('#caption').value.trim(), tagLine()].filter(Boolean).join('\n\n'));
  const b = $('#copyAll'), was = b.textContent; b.textContent = 'Copied'; setTimeout(() => (b.textContent = was), 1500);
});
$$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const el = $('#' + b.dataset.copy);
  await navigator.clipboard.writeText(el.value ?? el.textContent);
  const t = b.textContent; b.textContent = 'Copied'; setTimeout(() => (b.textContent = t), 1400);
}));

// ---------- boot ----------
(async () => {
  [S.themes, S.meta] = await Promise.all([api('/api/themes'), api('/api/meta')]);
  S.theme = S.themes.find((t) => t.id === 'dither')?.id ?? S.themes[0].id;
  S.variant = S.themes.find((t) => t.id === S.theme).variants[0];
  renderThemes();
  await loadExtras();
  // #demo-2 (to 5) jumps to a step with the sample data, for a quick look and for README screenshots.
  const demo = +(location.hash.match(/^#demo-([2-5])$/)?.[1] ?? 0);
  if (demo) {
    await useSample();
    await analyze();
    if (demo >= 3) showOptions(await api('/api/story/options'));
    if (demo >= 4) await ws.start(0);
  }
  // Started with --data (usually by a coding agent): the files are on the server already.
  else if (S.meta.handedOver?.length) { S.meta.handedOver.forEach((f) => files.add(f)); showFiles(); }
  const mine = !demo && S.meta.hasCarousel && await ws.load().catch(() => null);
  if (mine) { takeLook(mine); $('#resume').hidden = false; }
  go(demo || (location.hash === '#carousel' ? 5 : 1));
})();
