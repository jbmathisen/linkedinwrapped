// The card picker: every card the story options offer, side by side, so a person can mix them into one carousel.
// A card is { type, …its own words }. The numbers always come from the export.
import { buildScenes } from '../core/scenes.mjs';
import { SCENE_TYPES, mergeStory } from './archetypes.mjs';

const text = (v, n) => String(v ?? '').replace(/[ \t]+\n/g, '\n').trim().slice(0, n);
const FIELDS = {
  cover: { title: 90, kicker: 160 }, closing: { title: 90, cta: 240 }, project: { name: 24, what: 130, proof: 70 },
};

// Whatever the page sends, keep only known card types and the words they can carry.
export function cleanCards(cards) {
  return (Array.isArray(cards) ? cards : []).slice(0, 60).filter((c) => c?.type === 'project' || SCENE_TYPES.includes(c?.type)).filter((c) => c.type !== 'projects').map((c) => {
    const out = { type: c.type };
    for (const [k, n] of Object.entries(FIELDS[c.type] ?? { line: 110 })) out[k] = text(c[k], n);
    if (c.type === 'project' && Number.isInteger(c.art) && c.art >= 0) out.art = c.art;
    if (c.type === 'closing') out.chapters = (c.chapters ?? []).map((x) => text(x, 80)).filter(Boolean).slice(0, 3);
    return out;
  });
}

// All cards on offer: one cover and one ending per story, every project once, and every number the export can fill.
export function cardPool(facts, options, { extra } = {}) {
  const covers = options.map((o) => ({ type: 'cover', title: o.title, kicker: o.kicker }));
  const endings = options.map((o) => ({ type: 'closing', title: o.title, chapters: o.chapters, cta: o.cta }));
  const projects = [...new Map(options.flatMap((o) => o.projects ?? []).map((p) => [p.name.toLowerCase(), { type: 'project', ...p }])).values()].map((p, art) => ({ ...p, art }));
  const line = (type) => options.flatMap((o) => o.lines ?? []).find((l) => l.slide === type)?.line;
  const base = mergeStory(facts, { title: '', chapters: [], projects: [] }, { extra });
  // How many invitations someone sent can read as mass outreach, so that card is offered only when a story asks for it.
  const told = new Set(options.flatMap((o) => o.deck ?? []));
  const numbers = buildScenes(base, SCENE_TYPES.filter((t) => !['cover', 'closing', 'projects'].includes(t) && (t !== 'outreach' || told.has(t)))).scenes
    .map((s) => ({ type: s.type, line: line(s.type) ?? s.fallback?.sub ?? '' }));
  return cleanCards([...covers, ...projects, ...numbers, ...endings]);
}

// The chosen cards as a story option, ready for the fact check and the slides.
export function cardsToOption(cards, { caption = '', documentTitle = '', hashtags = [] } = {}) {
  const deck = cleanCards(cards), cover = deck.find((c) => c.type === 'cover') ?? {}, end = deck.find((c) => c.type === 'closing') ?? {};
  return {
    archetype: 'chapter-two', title: cover.title || end.title || 'My year on LinkedIn', kicker: cover.kicker ?? '', chapters: end.chapters ?? [], cta: end.cta ?? '',
    projects: deck.filter((c) => c.type === 'project'), lines: deck.filter((c) => c.line).map((c) => ({ slide: c.type, line: c.line })),
    deck, hook: String(caption).split('\n')[0], caption: text(caption, 3000), documentTitle: text(documentTitle, 90), hashtags,
  };
}
