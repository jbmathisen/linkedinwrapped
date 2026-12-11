// Story archetypes: the shapes a year can take. The LLM reads your brief, picks the archetypes that
// the numbers actually support, and pitches three takes. Numbers always come from the parser,
// never from the model, so a story can be wrong in tone but never wrong in fact.
//
// Add your own: give it an id, a one-line pitch, when it fits, and the slides that tell it best.

export const SCENE_TYPES = ['cover', 'reach', 'posts', 'rhythm', 'topPost', 'network', 'builder', 'closing'];

export const ARCHETYPES = [
  { id: 'breakout', name: 'The Breakout', pitch: 'One post changed the year. Everything before was build-up, everything after was different.',
    fits: 'a top post far above the average week', deck: ['cover', 'topPost', 'reach', 'posts', 'closing'] },
  { id: 'build-in-public', name: 'Building in Public', pitch: 'Shipping and sharing became the same act.',
    fits: 'many posts plus side projects, repos, sites or AI work', deck: ['cover', 'posts', 'builder', 'reach', 'closing'] },
  { id: 'compounding', name: 'Quiet Compounding', pitch: 'No viral moment. Just showing up, week after week, until it added up.',
    fits: 'long streaks and steady weekly posting', deck: ['cover', 'posts', 'rhythm', 'reach', 'closing'] },
  { id: 'pivot', name: 'The Pivot', pitch: 'A new role or direction split the year in two.',
    fits: 'a new position, company or certification', deck: ['cover', 'builder', 'posts', 'network', 'closing'] },
  { id: 'comeback', name: 'The Comeback', pitch: 'Silence, then a voice. Going from almost nothing to a rhythm.',
    fits: 'far more posts than the year before, or a long gap followed by a surge', deck: ['cover', 'posts', 'reach', 'rhythm', 'closing'] },
  { id: 'network', name: 'Network Effect', pitch: 'The year was about people: who you met, who vouched for you.',
    fits: 'many new connections or endorsements', deck: ['cover', 'network', 'posts', 'reach', 'closing'] },
  { id: 'teacher', name: 'The Teacher', pitch: 'You gave more than you posted: comments, answers, lessons.',
    fits: 'more comments than posts, or posts that explain and teach', deck: ['cover', 'posts', 'rhythm', 'network', 'closing'] },
  { id: 'signal', name: 'Signal over Noise', pitch: 'Few posts, big reach. Every one counted.',
    fits: 'low post count but high impressions per post', deck: ['cover', 'reach', 'topPost', 'closing'] },
  { id: 'listener', name: 'The Listener', pitch: 'Mostly reading, reacting, learning. An honest year in the audience.',
    fits: 'many reactions given, few posts', deck: ['cover', 'rhythm', 'network', 'closing'] },
  { id: 'chapter-two', name: 'Chapter Two', pitch: 'This year set something up. The carousel ends on what comes next.',
    fits: 'any year with a clear change late in the year', deck: ['cover', 'posts', 'builder', 'closing'] },
];

export const TONES = {
  proud: 'confident and celebratory, but never boastful',
  humble: 'grateful and understated, crediting other people',
  playful: 'witty and light, with one good joke at most',
  deadpan: 'dry, minimal, almost clinical, letting the numbers carry the weight',
  candid: 'honest about what did not work as well as what did',
};

const str = { type: 'string' };
export const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['options'],
  properties: {
    options: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['archetype', 'title', 'kicker', 'chapters', 'deck', 'caption', 'why'],
        properties: {
          archetype: { type: 'string', enum: ARCHETYPES.map((a) => a.id) },
          title: str, kicker: str,
          chapters: { type: 'array', items: str },
          deck: { type: 'array', items: { type: 'string', enum: SCENE_TYPES } },
          caption: str, why: str,
        },
      },
    },
  },
};

export function buildPrompt(brief, { tone = 'proud', language = 'English' } = {}) {
  const system = `You are an editor helping someone turn their LinkedIn year into a short carousel ("LinkedIn Wrapped").
You get a brief with their real numbers and the opening lines of their own posts. You write words only: every number on the slides comes from the brief, so never invent or change a figure, and never mention a number that is not in the brief.

Story archetypes you can choose from:
${ARCHETYPES.map((a) => `- ${a.id} (${a.name}): ${a.pitch} Fits when: ${a.fits}.`).join('\n')}

Slides available, in any order: ${SCENE_TYPES.join(', ')}. cover and closing are always first and last. Only use reach and topPost if the brief has impressions, rhythm only if it has a busiest hour, network only if it has new connections, builder only if it has career events or extra sources.

Return exactly three options, each built on a different archetype that the numbers genuinely support. For each:
- title: the line on the cover, at most 8 words, written as the person ("The year I ...") or as a sharp label. No hashtags, no emoji.
- kicker: one sentence under the title, at most 16 words.
- chapters: exactly three short lines (at most 7 words each) for the closing slide, each a concrete fact from the brief.
- deck: 4 to 8 slides that tell this story best.
- caption: the LinkedIn post text to publish with the carousel, 40 to 90 words, first person, in the person's own voice as you hear it in their post openings, ending with a question or a thank-you. At most 3 hashtags, at the end.
- why: one sentence on which numbers make this archetype fit.

Tone: ${TONES[tone] ?? tone}. Write in ${language}.`;
  const user = `Here is my brief for ${brief.year}:\n\n${JSON.stringify(brief, null, 2)}\n\nReply with JSON only, matching this schema:\n${JSON.stringify(SCHEMA)}`;
  return { system, user };
}

// Whatever came back (a well-behaved API, a local model, a pasted chat answer), make it safe to render.
export function cleanOptions(raw) {
  let data = raw;
  if (typeof raw === 'string') {
    // Models like to wrap JSON in prose or code fences; take the outermost object or array.
    const t = raw.trim(), arr = t.indexOf('['), obj = t.indexOf('{');
    const [open, close] = arr >= 0 && (obj < 0 || arr < obj) ? ['[', ']'] : ['{', '}'];
    data = JSON.parse(t.slice(t.indexOf(open), t.lastIndexOf(close) + 1));
  }
  const options = (Array.isArray(data) ? data : data?.options ?? []).slice(0, 5).map((o) => {
    const deck = (o.deck ?? []).filter((d) => SCENE_TYPES.includes(d));
    return {
      archetype: ARCHETYPES.some((a) => a.id === o.archetype) ? o.archetype : 'chapter-two',
      title: String(o.title ?? '').slice(0, 90),
      kicker: String(o.kicker ?? '').slice(0, 160),
      chapters: (o.chapters ?? []).map(String).slice(0, 3),
      deck: ['cover', ...deck.filter((d) => d !== 'cover' && d !== 'closing'), 'closing'],
      caption: String(o.caption ?? ''),
      why: String(o.why ?? ''),
    };
  }).filter((o) => o.title);
  if (!options.length) throw new Error('No story options found in the reply.');
  return options;
}

// Parser facts + chosen option + your extra sources -> the story the slides render.
export function mergeStory(facts, option, { extra = {}, name } = {}) {
  const { _posts, _skills, _companies, ...rest } = facts;
  const extraClean = Object.fromEntries(Object.entries(extra).filter(([, v]) => v !== '' && v !== null && v !== undefined));
  return {
    ...rest,
    person: { ...rest.person, name: name || rest.person?.name || '' },
    arc: { title: option.title, kicker: option.kicker, chapters: option.chapters, archetype: option.archetype },
    caption: option.caption,
    deck: option.deck,
    extra: Object.keys(extraClean).length ? extraClean : undefined,
  };
}
