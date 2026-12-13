// Story archetypes: the shapes a year can take. The LLM reads your brief, picks the archetypes that
// the numbers actually support, and pitches three takes. Numbers always come from the parser,
// never from the model, so a story can be wrong in tone but never wrong in fact.
//
// Add your own: give it an id, a one-line pitch, when it fits, and the slides that tell it best.

import { CRAFT } from './copy.mjs';

export const SCENE_TYPES = ['cover', 'reach', 'posts', 'rhythm', 'topPost', 'network', 'builder',
  'conversation', 'generosity', 'outreach', 'learning', 'curiosity', 'events', 'milestone', 'projects', 'closing'];

// What the brief has to contain for a shape to make sense. The model only sees shapes its numbers support.
const now = (b) => b.thisYear ?? {}, then = (b) => b.lastYearForComparison ?? {}, pat = (b) => b.patterns ?? {};
const up = (b, k, x = 1.5) => now(b)[k] >= 5 && then(b)[k] > 0 && now(b)[k] / then(b)[k] >= x;

export const ARCHETYPES = [
  { id: 'breakout', name: 'The Breakout', pitch: 'One post changed the year. Everything before was build-up, everything after was different.',
    fits: 'a top post far above the average week', deck: ['cover', 'topPost', 'reach', 'posts', 'closing'], supports: (b) => !!b.topPost?.impressions },
  { id: 'build-in-public', name: 'Building in Public', pitch: 'Shipping and sharing became the same act.',
    fits: 'many posts plus side projects, repos, sites or AI work', deck: ['cover', 'posts', 'builder', 'reach', 'closing'], supports: (b) => now(b).posts >= 12 && !!(b.extraSources || b.careerEvents?.length) },
  { id: 'compounding', name: 'Quiet Compounding', pitch: 'No viral moment. Just showing up, week after week, until it added up.',
    fits: 'long streaks and steady weekly posting', deck: ['cover', 'posts', 'rhythm', 'reach', 'closing'], supports: (b) => b.numbers?.longestStreakWeeks >= 4 },
  { id: 'pivot', name: 'The Pivot', pitch: 'A new role or direction split the year in two.',
    fits: 'a new position, company or certification', deck: ['cover', 'builder', 'posts', 'network', 'closing'], supports: (b) => !!b.careerEvents?.length },
  { id: 'comeback', name: 'The Comeback', pitch: 'Silence, then a voice. Going from almost nothing to a rhythm.',
    fits: 'far more posts than the year before, or a long gap followed by a surge', deck: ['cover', 'posts', 'reach', 'rhythm', 'closing'], supports: (b) => up(b, 'posts', 2) || pat(b).longestGapDays >= 60 },
  { id: 'network', name: 'Network Effect', pitch: 'The year was about people: who you met, who vouched for you.',
    fits: 'many new connections or endorsements', deck: ['cover', 'network', 'posts', 'reach', 'closing'], supports: (b) => now(b).newConnections >= 50 },
  { id: 'teacher', name: 'The Teacher', pitch: 'You gave more than you posted: comments, answers, lessons.',
    fits: 'posts that explain and teach, or many answers in comments', deck: ['cover', 'posts', 'conversation', 'network', 'closing'], supports: (b) => now(b).posts >= 6 },
  { id: 'signal', name: 'Signal over Noise', pitch: 'Few posts, big reach. Every one counted.',
    fits: 'low post count but high impressions per post', deck: ['cover', 'reach', 'topPost', 'closing'], supports: (b) => b.numbers?.impressions && now(b).posts && b.numbers.impressions / now(b).posts >= 2000 },
  { id: 'listener', name: 'The Listener', pitch: 'Mostly reading, reacting, learning. An honest year in the audience.',
    fits: 'many reactions given, few posts', deck: ['cover', 'generosity', 'curiosity', 'closing'], supports: (b) => (now(b).reactionsGiven ?? 0) >= 100 && (now(b).posts ?? 0) <= 12 },
  { id: 'chapter-two', name: 'Chapter Two', pitch: 'This year set something up. The carousel ends on what comes next.',
    fits: 'any year with a clear change late in the year', deck: ['cover', 'posts', 'builder', 'closing'], supports: () => true },
  { id: 'multiplier', name: 'The Multiplier', pitch: 'Everything grew at once. The year in multiples.',
    fits: 'several numbers at least doubled since last year', deck: ['cover', 'posts', 'network', 'conversation', 'closing'], supports: (b) => Object.keys(now(b)).filter((k) => up(b, k, 2)).length >= 3 },
  { id: 'conversationalist', name: 'The Conversationalist', pitch: 'The real work happened in the comments.',
    fits: 'several comments for every post', deck: ['cover', 'conversation', 'posts', 'closing'], supports: (b) => pat(b).commentsPerPost >= 3 || ((now(b).comments ?? 0) >= 50 && !now(b).posts) },
  { id: 'cheerleader', name: 'The Cheerleader', pitch: 'You spent the year celebrating other people.',
    fits: 'many reactions, mostly Celebrate or Support, and endorsements given', deck: ['cover', 'generosity', 'network', 'closing'], supports: (b) => (now(b).reactionsGiven ?? 0) >= 200 || (now(b).endorsementsGiven ?? 0) >= 20 },
  { id: 'door-opener', name: 'The Door Opener', pitch: 'You sent the first message. Again and again.',
    fits: 'most invitations sent by you, and a growing network', deck: ['cover', 'outreach', 'network', 'closing'], supports: (b) => pat(b).invitationsYouSentPercent >= 60 && (now(b).invitationsSent ?? 0) >= 30 },
  { id: 'vouched-for', name: 'Vouched For', pitch: 'Other people put their name behind you.',
    fits: 'recommendations or endorsements received this year', deck: ['cover', 'generosity', 'network', 'closing'], supports: (b) => (now(b).recommendationsReceived ?? 0) >= 2 || (now(b).endorsementsReceived ?? 0) >= 20 },
  { id: 'student', name: 'The Student', pitch: 'A year of learning in public and in private.',
    fits: 'courses watched or certificates earned this year', deck: ['cover', 'learning', 'posts', 'closing'], supports: (b) => (now(b).coursesWatched ?? 0) >= 5 || !!b.careerEvents?.some((c) => /certif/i.test(c.what)) },
  { id: 'curator', name: 'The Curator', pitch: 'You collected the best of the feed, and passed it on.',
    fits: 'many saved posts, reposts and follows', deck: ['cover', 'curiosity', 'posts', 'closing'], supports: (b) => (now(b).itemsSaved ?? 0) >= 30 || (now(b).reposts ?? 0) >= 10 },
  { id: 'in-the-room', name: 'In the Room', pitch: 'The year happened offline too.',
    fits: 'several events attended', deck: ['cover', 'events', 'network', 'closing'], supports: (b) => (now(b).events ?? 0) >= 3 },
  { id: 'milestone', name: 'Milestone Year', pitch: 'A round number crossed. Worth a pause.',
    fits: 'a connection milestone crossed this year', deck: ['cover', 'milestone', 'network', 'closing'], supports: (b) => !!pat(b).connectionsMilestone },
  { id: 'honest-year', name: 'The Honest Year', pitch: 'Not the loudest year. Here is what it was instead.',
    fits: 'numbers flat or down against last year', deck: ['cover', 'rhythm', 'posts', 'closing'], supports: (b) => Object.keys(then(b)).some((k) => now(b)[k] / then(b)[k] <= 0.7) },
];

export const TONES = {
  proud: 'confident and celebratory, but never boastful',
  humble: 'grateful and understated, crediting other people',
  playful: 'witty and light, with one good joke at most',
  deadpan: 'dry, minimal, almost clinical, letting the numbers carry the weight',
  candid: 'honest about what did not work as well as what did',
};

// What the post is for. A marketer starts here; tone comes second.
export const GOALS = {
  celebrate: { label: 'Celebrate the year', favours: ['breakout', 'compounding', 'multiplier', 'milestone'], cta: 'end with a question that invites readers to share their own year' },
  thanks: { label: 'Thank people', favours: ['network', 'cheerleader', 'vouched-for', 'in-the-room'], cta: 'end with a thank-you; leave a line where the person can add names themselves, written as [names]' },
  doors: { label: 'Open doors', favours: ['pivot', 'teacher', 'signal', 'student'], cta: 'end by saying, in one line, what kind of work or conversation the person is open to, based on their headline and posts' },
  audience: { label: 'Grow an audience', favours: ['build-in-public', 'conversationalist', 'breakout', 'curator'], cta: 'end with what readers get if they follow, based on the topics in their posts' },
  reflect: { label: 'Reflect honestly', favours: ['listener', 'comeback', 'honest-year', 'student'], cta: 'end with an open, honest question' },
  next: { label: "Announce what's next", favours: ['chapter-two', 'pivot', 'milestone'], cta: 'end with the next step in one line, only if the notes or career events say what it is; otherwise invite readers to follow along' },
};

export const supportedArchetypes = (brief) => ARCHETYPES.filter((a) => { try { return a.supports(brief); } catch { return false; } });

const str = { type: 'string' }, strs = { type: 'array', items: str };
const list = (...keys) => ({ type: 'array', items: { type: 'object', additionalProperties: false, required: keys, properties: Object.fromEntries(keys.map((k) => [k, str])) } });
const OPTION = {
  type: 'object', additionalProperties: false,
  required: ['archetype', 'title', 'kicker', 'chapters', 'deck', 'projects', 'lines', 'hook', 'caption', 'cta', 'documentTitle', 'hashtags', 'factsUsed', 'why'],
  properties: {
    archetype: { type: 'string', enum: ARCHETYPES.map((a) => a.id) },
    title: str, kicker: str, chapters: strs,
    deck: { type: 'array', items: { type: 'string', enum: SCENE_TYPES } },
    projects: list('name', 'what', 'proof'), lines: list('slide', 'line'),
    hook: str, caption: str, cta: str, documentTitle: str, hashtags: strs, factsUsed: strs, why: str,
  },
};
export const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['analysis', 'options'],
  properties: {
    analysis: { type: 'object', additionalProperties: false, required: ['topFacts', 'audience', 'remember'], properties: { topFacts: strs, audience: str, remember: str } },
    options: { type: 'array', items: OPTION },
  },
};

// The extra sources the builder slide can draw. Short texts help the story but are not a slide of their own.
export const buildCounts = (x) => ['githubRepos', 'websitesShipped', 'aiConversations'].filter((k) => x?.[k] > 0);

// Which slides each kind of data unlocks. The model may only use slides the brief can fill.
function availableSlides(b) {
  const n = now(b), p = pat(b), ok = ['cover', 'posts', 'closing'];
  if (b.numbers?.impressions && b.numbers?.membersReached) ok.push('reach');
  if (b.topPost?.impressions) ok.push('topPost');
  if (b.numbers?.busiestHour) ok.push('rhythm');
  if (n.newConnections) ok.push('network');
  if (b.careerEvents?.length || buildCounts(b.extraSources).length) ok.push('builder');
  if (n.comments) ok.push('conversation');
  if (n.reactionsGiven || n.endorsementsGiven) ok.push('generosity');
  if (n.invitationsSent) ok.push('outreach');
  if (n.coursesWatched || n.coursesCompleted) ok.push('learning');
  if (n.itemsSaved || n.companiesFollowed || n.peopleFollowed) ok.push('curiosity');
  if (n.events) ok.push('events');
  if (p.connectionsMilestone) ok.push('milestone');
  if (b.notesFromYou) ok.push('projects');
  return SCENE_TYPES.filter((s) => ok.includes(s));
}

export function buildPrompt(brief, { tone = 'proud', goal = 'celebrate', avoid = '', language = 'English', count = 3, exclude = [] } = {}) {
  const g = GOALS[goal] ?? GOALS.celebrate;
  let shapes = supportedArchetypes(brief).filter((a) => !exclude.includes(a.id));
  if (shapes.length < count) shapes = ARCHETYPES.filter((a) => !exclude.includes(a.id));
  shapes.sort((a, b) => g.favours.includes(b.id) - g.favours.includes(a.id));
  const slides = availableSlides(brief);
  const system = `You are a small team turning one person's LinkedIn year into a carousel and the post that goes with it ("LinkedIn Wrapped"). The story is about ${brief.year} only. You may compare with ${brief.year - 1} where the brief gives that number, but never mention older years.

You get a brief with their real numbers. You write words only. Every number you write must appear in the brief exactly as written there (highlights, thisYear, numbers, patterns). Never calculate, round, estimate or invent a figure, and never name or describe another person.

Work through these roles in order before you answer:
1. Analyst. Read "highlights" first; they are already ranked by how surprising they are. Pick the five facts a reader would find most surprising. Surprising beats big.
2. Brand strategist. From the goal, the headline and the post openings, decide who should read this post and the one sentence they should remember about this person.
3. Story editor. Choose ${count === 1 ? 'one story shape' : `${count} different story shapes`} from the list below that these facts genuinely support. Shapes that serve the goal are listed first.
4. Copywriter. Write the cover title, kicker, chapters and caption in the person's own voice, which you can hear in their post openings. Follow "How the copywriter works" below.
5. LinkedIn SEO. Use the person's real topic words (headline, endorsed skills, post themes) in the first lines of the caption and in the document title.
6. Stranger. Read only the slides, as someone who has never met this person or heard of their projects. Every name needs to say what it is, and every number why it matters, in plain words. Explain with fewer words, not more.
7. Fact checker. Check every number you wrote against the brief. Remove any that is not there, word for word.

${CRAFT}

Story shapes the numbers support (id, name: pitch. Fits when):
${shapes.map((a) => `- ${a.id} (${a.name}): ${a.pitch} Fits when: ${a.fits}.`).join('\n')}

Slides you can use, in any order: ${slides.join(', ')}. cover is always first and closing always last.

The goal of the post: ${g.label}. Call to action: ${g.cta}.
Tone: ${TONES[tone] ?? tone}. Write in ${language}.${avoid ? `\nNever mention, hint at or allude to: ${avoid}` : ''}

Return JSON with:
- analysis.topFacts: the five facts you picked, copied from the brief. analysis.audience: who should read the post, in one line. analysis.remember: the one sentence they should remember.
- options: exactly ${count}, each on a different shape, each with:
  - title: the cover line, at most 8 words, as the person ("The year I ...") or a sharp label. No hashtags, no emoji.
  - kicker: one sentence under the title, at most 16 words. It tells a stranger what the story is about.
  - chapters: exactly three lines for the closing slide, at most 7 words each, each a concrete fact from the brief.
  - deck: 4 to 7 slides from the list above that tell this story best. "projects" becomes one slide per project.
  - projects: up to three things from notesFromYou that carry this story, or an empty list. name: at most 2 words. what: what it does for whom, at most 16 words, no jargon, for someone who has never heard of it. proof: where it was made or what came of it, at most 8 words.
  - lines: for each slide with a number (not cover, projects or closing), { slide, line }: one line of at most 12 words that says what the number meant for this story.
  - hook: the caption's first line, at most 140 characters. It must work alone, because LinkedIn cuts the post after it with "...see more". Lead with the most surprising fact or a tension.
  - caption: the full post text, 60 to 140 words, first person, starting with the hook. Short lines with line breaks. The call to action comes last. No hashtags inside the text.
  - cta: the call to action line, as used in the caption.
  - documentTitle: the title for the carousel PDF on LinkedIn, at most 60 characters, with the person's topic words.
  - hashtags: at most 3 specific ones (no generic tags like #success or #motivation), without the # sign.
  - factsUsed: every fact with a number you used, copied from the brief.
  - why: one sentence on which facts make this shape fit.`;
  const user = `Here is my brief for ${brief.year}:\n\n${JSON.stringify(brief, null, 2)}\n\nReply with JSON only, matching this schema:\n${JSON.stringify(SCHEMA)}`;
  return { system, user };
}

// The prompt as a file, for a coding agent to answer.
export const promptFile = ({ system, user }) => `<!-- Generated by linkedinwrapped. Answer with JSON only and save it as story-options.json next to this file -->\n\n# System\n\n${system}\n\n# User\n\n${user}\n`;

const clip = (v, n) => String(v ?? '').trim().slice(0, n);
// Whatever came back (a well-behaved API, a local model, a pasted chat answer), make it safe to render.
export function cleanReply(raw) {
  let data = raw;
  if (typeof raw === 'string') {
    // Models like to wrap JSON in prose or code fences; take the outermost object or array.
    const t = raw.trim(), arr = t.indexOf('['), obj = t.indexOf('{');
    const [open, close] = arr >= 0 && (obj < 0 || arr < obj) ? ['[', ']'] : ['{', '}'];
    data = JSON.parse(t.slice(t.indexOf(open), t.lastIndexOf(close) + 1));
  }
  const options = (Array.isArray(data) ? data : data?.options ?? []).slice(0, 5).map((o) => {
    const deck = (o.deck ?? []).filter((d) => SCENE_TYPES.includes(d));
    const caption = String(o.caption ?? '');
    return {
      archetype: ARCHETYPES.some((a) => a.id === o.archetype) ? o.archetype : 'chapter-two',
      title: clip(o.title, 90),
      kicker: clip(o.kicker, 160),
      chapters: (o.chapters ?? []).map(String).slice(0, 3),
      deck: ['cover', ...new Set(deck.filter((d) => d !== 'cover' && d !== 'closing')), 'closing'],
      projects: (o.projects ?? []).map((p) => ({ name: clip(p?.name, 24), what: clip(p?.what, 130), proof: clip(p?.proof, 70) })).filter((p) => p.name && p.what).slice(0, 3),
      lines: (o.lines ?? []).map((l) => ({ slide: String(l?.slide), line: clip(l?.line, 110) })).filter((l) => l.line && SCENE_TYPES.includes(l.slide)),
      hook: clip(o.hook || caption.split('\n')[0], 220),
      caption,
      cta: clip(o.cta, 240),
      documentTitle: clip(o.documentTitle, 90),
      hashtags: (o.hashtags ?? []).map((h) => String(h).replace(/^#/, '').replace(/\s+/g, '')).filter(Boolean).slice(0, 3),
      factsUsed: (o.factsUsed ?? []).map(String).slice(0, 12),
      why: String(o.why ?? ''),
    };
  }).filter((o) => o.title);
  if (!options.length) throw new Error('No story options found in the reply.');
  const a = data?.analysis;
  const analysis = a ? { topFacts: (a.topFacts ?? []).map(String).slice(0, 5), audience: clip(a.audience, 200), remember: clip(a.remember, 240) } : null;
  return { analysis, options };
}
export const cleanOptions = (raw) => cleanReply(raw).options;

// Every number the model wrote must be in the brief. Returns the ones it could not find.
export function factCheck(option, brief) {
  const toNum = (t) => {
    const m = t.toLowerCase().replace(/,/g, '').match(/^(\d+(?:\.\d+)?)(k|m)?$/);
    return m ? Number(m[1]) * (m[2] === 'k' ? 1e3 : m[2] === 'm' ? 1e6 : 1) : NaN;
  };
  const known = new Set();
  JSON.stringify(brief).replace(/\d[\d,]*(\.\d+)?/g, (t) => { known.add(toNum(t)); return t; });
  const okNum = (v) => known.has(v) || v === brief.year || v === brief.year - 1 || [...known].some((k) => v >= 1000 && Math.abs(k - v) / v < 0.01);
  const text = [option.title, option.kicker, ...(option.chapters ?? []), ...(option.projects ?? []).flatMap((p) => [p.name, p.what, p.proof]), ...(option.lines ?? []).map((l) => l.line), option.hook, option.caption, option.documentTitle].join(' ');
  const bad = new Set();
  for (const t of text.match(/\d[\d,]*(\.\d+)?(\s?[kKmM](?![a-zA-Z]))?/g) ?? []) {
    const v = toNum(t.replace(/\s/g, ''));
    if (!isNaN(v) && !okNum(v)) bad.add(t.trim());
  }
  return [...bad];
}

// Parser facts + chosen option + your extra sources -> the story the slides render.
export function mergeStory(facts, option, { extra = {}, name } = {}) {
  const { _posts, _skills, _companies, ...rest } = facts;
  const extraClean = Object.fromEntries(Object.entries(extra).filter(([, v]) => v !== '' && v !== null && v !== undefined));
  return {
    ...rest,
    person: { ...rest.person, name: name || rest.person?.name || '' },
    arc: { title: option.title, kicker: option.kicker, chapters: option.chapters, archetype: option.archetype, projects: option.projects ?? [], lines: Object.fromEntries((option.lines ?? []).map((l) => [l.slide, l.line])) },
    caption: option.caption,
    post: { hook: option.hook, cta: option.cta, documentTitle: option.documentTitle, hashtags: option.hashtags ?? [] },
    deck: option.deck,
    extra: Object.keys(extraClean).length ? extraClean : undefined,
  };
}
