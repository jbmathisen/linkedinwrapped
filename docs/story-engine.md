# Story engine: proposal

How LinkedIn Wrapped could find better stories in an export, and how the user's own LLM should think about them. Written from four seats at once: copywriter, personal-brand strategist, marketer and LinkedIn SEO. All example figures are invented for illustration; no real export data appears here.

Status: built. Parser signals and highlights are in `src/parse/linkedin.mjs`, shapes, goals and the prompt in `src/story/archetypes.mjs`, slides in `src/core/scenes.mjs`. `npm test` covers the privacy rules and the story room.

## 0. One year only

Every finding is about one calendar year: the year chosen in step 2, by default the latest one in the export (2026). The parser keeps only rows dated 1 January to 31 December of that year.

- **Last year as a baseline, nothing older.** A finding may compare with the year before in one figure ("2.4× more posts than in 2025"), but the story is always about this year. No multi-year trend lines, no "years on LinkedIn".
- **Undated data is context, not a finding.** Skills, Languages, Causes, Education and the profile summary have no year, so they never become a slide fact. The headline and the skills endorsed this year can still give the copywriter topic words.
- **Profile items count only if they happened this year:** a certificate earned, a role started, an honour received or volunteering begun in 2026.
- **Less data sent.** One year of counts is also the smallest brief that tells the story.

## 1. Privacy first

What the LLM sees stays what it is today: counts, dates, ratios and, if the user ticks the box, the first line of each of their own posts. Everything below keeps to that.

| Never read or sent | Why |
|---|---|
| messages, guide/coach messages, Email Addresses, PhoneNumbers, Whatsapp, Logins, Security Challenges, Registration, Receipts, SearchQueries | private by nature |
| Ad_Targeting, Ads Clicked, Inferences_about_you, Topical_profile_inferences | LinkedIn's guesses about the person (age, buyer groups); not theirs to tell |
| Jobs/ (applications, saved jobs, alerts), SavedJobAlerts | job hunting can be sensitive at a current employer |
| Names in Connections, Invitations, Endorsements, Recommendations, Member_Follows | other people's data |
| Recommendation text, invitation notes, comment text | other people's words, or private replies |

New rule in code: the brief is built from an allowlist of fields. A test feeds the sample export plus a planted "secret" string into every private file and fails if that string, or any name, reaches the brief.

## 2. New signals (all counts or ratios)

The parser reads 9 files today. These are the useful extra angles, each counted for the chosen year only and turned into a number before the LLM ever sees it.

| Signal | Source | Example fact (invented) |
|---|---|---|
| Change since last year, for every metric | all dated files | "2.4× more posts than in 2025" |
| Conversation ratio | Comments ÷ Shares | "4 comments for every post" |
| Reposts | InstantReposts | "16 reposts" |
| Reaction palette | Reactions Type | "Half your reactions were Celebrate" |
| Outreach | Invitations (OUTGOING vs INCOMING) | "You sent the first invitation 3 times out of 4" |
| Generosity | Endorsement_Given vs Received | "You endorsed 40 people" |
| Vouched for | Recommendations_Received / Given (count only) | "5 written recommendations" |
| Show-ups | Events (approved) | "7 events" |
| Learning | Learning watched/completed, Certifications, Courses | "25 courses watched, 2 certificates" |
| Curiosity | Saved_Items, Company Follows, Member_Follows (counts) | "80 posts saved for later" |
| Format mix | Shares with media/links, Rich_Media, Votes, Articles | "30 images, 5 polls answered" |
| Timing | dated posts and comments | busiest month, quietest month, longest gap, first post of 2026 |
| Milestones | Connections dates, Positions | "crossed 2,000 connections in June", "new role in March" |
| This year's firsts (opt-in) | Certifications, Honors, Volunteering, Publications dated this year | "first certificate", "first article" |

Two engineering notes:

- **Precompute the derived facts.** The parser writes a ranked `highlights` list (multiples, ratios, percentages, milestones, each with its source) so the model never does arithmetic. Small local models get maths wrong; this removes the risk.
- **Date fix needed.** Invitations and Recommendations use `MM/DD/YY, h:mm AM`. `parseDate` should handle the two-digit year explicitly instead of trusting `new Date()`.

## 3. A goal before a tone

Today the user picks a tone. A marketer starts from what the post is for. Add one question in the Story step, "What should this post do for you?":

| Goal | Shapes it favours | Call to action |
|---|---|---|
| Celebrate the year | Breakout, Compounding, Multiplier | a question to the reader |
| Thank people | Network Effect, Cheerleader, Vouched For | thanks, with names the user adds themselves |
| Open doors (clients, roles) | Pivot, Teacher, Signal | "my DMs are open for …" |
| Grow an audience | Build in Public, Conversationalist | "follow for …" |
| Reflect honestly | Listener, Comeback, Student | an open question |
| Announce what's next | Chapter Two, Pivot | the next step, in one line |

Tone stays as a second, optional choice.

## 4. New story shapes

Ten exist today. These ten come from the new signals; each has a hook formula a copywriter would use, and each is about the chosen year.

| Shape | Fits when | Cover hook formula | Deck |
|---|---|---|---|
| **The Multiplier** | most metrics up ≥ 2× | "The year everything ×3" | cover, posts, network, reach, closing |
| **The Conversationalist** | comments ≥ 3× posts | "I said more in the comments" | cover, conversation, posts, closing |
| **The Cheerleader** | reactions high, Celebrate-heavy, endorsements given | "I clapped for 1,000 wins" | cover, generosity, network, closing |
| **The Door Opener** | mostly outbound invitations, big network multiple | "I sent the first message" | cover, network, outreach, closing |
| **Vouched For** | several recommendations or endorsements received | "What people said about me" (counts only) | cover, network, generosity, closing |
| **The Student** | many courses watched, certificates | "25 lessons later" | cover, learning, posts, closing |
| **The Curator** | many saves, reposts, link shares | "I collected the best of it" | cover, curiosity, posts, closing |
| **In the Room** | many events | "7 rooms I walked into" | cover, events, network, closing |
| **Milestone Year** | a round number crossed during the year | "The year I passed 2,000" | cover, milestone, network, closing |
| **The Honest Year** | flat or falling numbers against last year | "Not my loudest year" | cover, rhythm, posts, closing |

Some need new slide types (`conversation`, `generosity`, `outreach`, `learning`, `curiosity`, `events`, `milestone`). They can start as variations of the generic `stat` scene, so all styles support them on day one.

## 5. The story room: roles for the user's LLM

The prompt stops being "an editor" and becomes a small team that works in order. Every role works only from the brief.

1. **Analyst.** Ranks the five most surprising facts of the year in `highlights`: biggest change since last year, rarest ratio, round numbers crossed, streaks, firsts. Surprising beats big. Nothing from before last year exists for it.
2. **Brand strategist.** Reads the goal, the headline and the post openings, then answers three questions: who should read this, what one sentence they should remember, and what the person wants to be known for next year.
3. **Story editor.** Picks three shapes that the facts support and that differ from each other, and drops any that need a number the brief doesn't have.
4. **Copywriter.** Writes the cover hook (number-led, contrast, confession or "the year I …"). It writes the caption to LinkedIn's fold, with the first ~140 characters working alone before "…see more". Short lines, the person's own voice from their openings, and one call to action that matches the goal.
5. **LinkedIn SEO.** Puts the person's real topic words (headline, top skills) in the caption's first lines. It suggests a document title for the carousel (shown on the post and indexed), and at most three specific hashtags, never generic ones.
6. **Fact checker.** Every number in the title, kicker, chapters and caption must appear in the brief exactly. No names, no claims about other people, no invented events.

The model returns its working notes first, so a small model thinks before it writes and the user can see why:

```json
{
  "analysis": { "topFacts": ["…"], "audience": "…", "remember": "…" },
  "options": [{
    "archetype": "multiplier", "title": "…", "kicker": "…", "chapters": ["…"], "deck": ["…"],
    "hook": "first 140 characters of the caption",
    "caption": "…", "cta": "…", "documentTitle": "…", "hashtags": ["…"],
    "factsUsed": ["40 posts", "2.4×"], "why": "…"
  }]
}
```

## 6. What gets smoother for the user

- **"Why these three"** shows the analyst's top facts and the strategist's one-liner above the pitches, so the choice makes sense.
- **Automatic fact check:** the app checks `factsUsed` and every number in the text against the brief and flags anything it can't find, before the slides are built.
- **Regenerate one** pitch, or "more like this", without losing the other two.
- **Avoid list:** a free-text "don't mention …" field (a job change, a bad quarter) that goes into the prompt as a hard rule.
- **Posting kit** in step 5: hook preview cut at LinkedIn's fold, document title, hashtags and suggested posting time, each with a copy button.

## 7. Build order

1. Date fix, allowlisted brief and the leak test.
2. One-year window for every source, new signals and the precomputed `highlights` list, in the parser and the sample export.
3. Goal question, new shapes and the story-room prompt with `analysis`.
4. Fact check and the posting kit in the app.
5. New slide types, first as `stat` variations, then designed per style.
