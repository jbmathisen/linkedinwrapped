// The copywriting part of the prompt, and a check on what comes back.
// Change CRAFT to change how every caption and card is written. It goes to whichever LLM the person picked.
export const CRAFT = `How the copywriter works:
- Draft five hooks before choosing one, each from a different angle: a surprising number, a before and after, an honest admission, a belief that changed, one small moment. Keep the one that would stop a stranger and that the rest of the post can live up to.
- The caption has one idea. Hook, then what happened, then what it meant or what surprised them, then the call to action. Cut every sentence that would still be true for somebody else.
- Be concrete. Use the real post topics, the month, the number, the thing that was made. A detail does more than an adjective.
- Numbers need a yardstick: against last year, per week, or what it took. One or two numbers in the caption are enough, because the slides carry the rest.
- Sound like the post openings in the brief: their sentence length, their words, their humour or lack of it. If they never use exclamation marks or emoji, neither do you.
- Write the way people talk. Short common words, verbs instead of nouns, "I" instead of "we" unless it was a team. Vary the length of the sentences.
- Show pride through what was done, not by calling it great. Do not turn small things into life lessons.
- The call to action is one question or invitation that is easy to answer and that the person truly wants answers to.
- Leave out the phrases everyone skips: "thrilled to announce", "humbled", "what a year", "grateful for the journey", "game changer", "let that sink in", "here's the thing", "in today's world", "it's not just X, it's Y". No em dashes. No list of three adjectives. No engagement bait such as "agree?" or "comment YES".
- Last pass: read it aloud, cut a fifth, and check that the first line still works alone.`;

const STALE = [/\b(thrilled|excited|proud|happy) to (announce|share)\b/i, /\bhumbled\b/i, /\bwhat a (year|ride|journey)\b/i, /\bjourney\b/i, /\bgame[- ]chang\w+/i, /\blet that sink in\b/i, /\bhere['’]s the thing\b/i,
  /\bin today['’]s (\w+[- ]?){0,3}world\b/i, /\b(it['’]s|it is|this is|this was|it was)(n['’]t| not) (just|only|about) [^.!?\n]{2,60}[,.;] (it['’]s|it is|this is|it was)\b/i, /\b(unlock|unleash|elevate|delve|supercharge)\w*\b/i, /\bnext level\b/i, /\bbeyond (grateful|excited|proud)\b/i, /\bagree\?/i, /\bcomment ["“]?yes\b/i];

// What an editor would mark before anyone else sees it. Returns short notes; an empty list means the copy is clean.
export function copyCheck({ title = '', kicker = '', hook = '', caption = '', cta = '', chapters = [], projects = [], lines = [] }) {
  const notes = [], all = [title, kicker, hook, ...chapters, ...projects.flatMap((p) => [p.what, p.proof]), ...lines.map((l) => l.line), caption, cta].filter(Boolean).join('\n');
  const words = (t) => t.split(/\s+/).filter(Boolean).length;
  for (const r of STALE) { const m = all.match(r); if (m) notes.push(`worn phrase: “${m[0].replace(/\s+/g, ' ')}”`); }
  if (all.includes('—')) notes.push('uses an em dash');
  if (hook.length > 140) notes.push(`first line is ${hook.length} characters, LinkedIn cuts after about 140`);
  if (hook && !caption.trim().startsWith(hook.trim())) notes.push('the caption does not start with its hook');
  if (words(title) > 10) notes.push('the title is long for a cover');
  if (words(caption) > 190) notes.push(`the caption is ${words(caption)} words, aim for 60 to 140`);
  if (/(^|\s)#\p{L}/u.test(caption)) notes.push('hashtags inside the caption');
  return notes;
}
