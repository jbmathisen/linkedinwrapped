# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Any LinkedIn user who wants a "year in review" of their own LinkedIn activity, mostly non-technical professionals. Typically a coding agent or a friend started the app for them, and they follow the steps in a browser on their own computer: request or find their LinkedIn data export, drop it in, and leave with a carousel to post.

## Product Purpose

LinkedIn Wrapped turns a person's own LinkedIn data export into a Wrapped-style carousel PDF (1080×1350 slides) plus a post caption, with the story of their year found by an LLM they choose. Success is ease of use: a non-technical person gets from export to a post they want to share without friction, and can tell their own story (successes, changes, whatever they want) rather than a template's.

## Positioning

An open-source, free alternative to paid "LinkedIn recap" services. It runs entirely on the user's machine, reads the official data export instead of scraping, and works with any LLM (Claude, OpenAI-compatible, a local model, the user's coding agent, or copy-paste into any chat). Numbers on the slides come from the parser, never from the model.

## Operating Context

- Started with `npm start` (or by a coding agent following AGENTS.md); served at http://localhost:4321 by `server.mjs`.
- Five steps: Style (pick a carousel theme) → Data (drop the export zip/folder/CSVs, optional analytics .xlsx and extra facts) → Review (every number found plus the exact brief the LLM will see, with privacy toggles) → Story (three LLM-pitched stories built on ten story shapes, editable) → Carousel (slide preview, style switch, PDF download, caption).
- The LinkedIn export can take up to a day to arrive, so a sample dataset lets people try it first.
- The finished PDF is posted on LinkedIn as a document post.

## Capabilities and Constraints

- No dependencies: plain HTML, CSS and JS, no build step, nothing to `npm install`.
- Works offline: the app must look right with no internet, so no web fonts or CDNs in the app UI. (The carousel themes currently load Google Fonts; open decision whether to bundle them.)
- Privacy must stay visible: the app makes clear it runs locally and shows exactly what is sent to the LLM.
- PDF export needs Chrome or Edge on the machine.
- Six carousel styles exist (Swiss spray, Data poetry, Body heat, Spray, Riso color block, Dither), several with palettes.

## Brand Commitments

- Name: LinkedIn Wrapped (repo: linkedinwrapped). Not affiliated with LinkedIn.
- Open source: code MIT, artwork CC0.
- Voice: plain, friendly, direct; short sentences.

## Evidence on Hand

- Real carousel renders and thumbnails: `app/thumbs/`, `docs/screenshots/`, `output/` (generated locally).
- Synthetic sample data: `examples/sample-export/` and `examples/dummy-story.json` (fake person "Alex Rivera"; label as sample wherever shown).
- No testimonials, user counts or press exist; do not invent them.

## Product Principles

1. The user's data never leaves their machine without them seeing it first.
2. Their story, their words: the tool suggests, the person decides and edits.
3. Free and open beats polished and paid: anyone can run it, change it, add a style.
4. Easy before clever: a non-technical person must never get stuck.
