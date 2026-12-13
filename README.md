![Your year on LinkedIn, as a carousel. Made from your own data, with the AI you already use. Free and open source.](docs/hero.jpg)

# LinkedIn Wrapped

Turn your own LinkedIn data into a carousel you can post, with a caption to go with it. It's free, and you don't need to know how to code.

## Start

Open the AI agent you already use, like Claude Code, Codex or Cursor, and paste this:

```text
I want to make a LinkedIn Wrapped with github.com/jbmathisen/linkedinwrapped
```

The rest is a conversation:

1. **It asks for your data and a look.** LinkedIn emails you a copy of your data when you [ask for it](#get-your-data), usually within a day. You can try it with sample data while you wait.
2. **It offers to add what LinkedIn doesn't know.** It can count your GitHub year, or sum up what it remembers about you. You approve the summary before it's used.
3. **It pitches three stories** your numbers support. You pick one, or change it.
4. **You get the PDF and the caption**, ready to post.

It runs on your own computer and needs [Node 20 or newer](https://nodejs.org) and Chrome or Edge. There is nothing else to install and no account to create.

## Pick a look

![The four looks: Dither, Data poetry, Swiss spray and Horizon](docs/screenshots/style-picker.jpg)

Each look covers the whole carousel, from the cover to the closing card. If none of them feels like you, ask your agent to design a new one.

<details>
<summary><b>See all four looks, six cards each</b></summary>

![Four looks, six cards each](docs/screenshots/styles-overview.jpg)

</details>

## What happens to your data

- **Your export stays on your computer.** A small local program reads it. There is no scraping and no cloud.
- **The AI you choose gets a short brief:** your numbers, your first name, your career events, your endorsed skills, the companies of your new connections (as counts) and the first line of your own posts.
- **Never in the brief:** your messages, the names of your connections, email addresses and phone numbers.
- **The numbers come from your data, not from the AI.** It writes the words, and any number it gets wrong is flagged.

With a local model, nothing leaves your computer at all. [The details are further down.](#your-data-and-the-llm)

## Prefer to click?

There is a web page with the same steps:

```bash
git clone https://github.com/jbmathisen/linkedinwrapped.git
cd linkedinwrapped
npm start
```

`npm start` opens **http://localhost:4321**. To load your export straight away, run `npm start -- --data path/to/your/export` (a folder, the zip, or the files). To look around first, use **Try it with sample data** on the first page, or open http://localhost:4321/#demo-5.

## The web page, step by step

| | Step | What happens |
|---|---|---|
| 01 | **Data** | Drop your export zip or folder. No export yet? The page tells you how to get one, or you can try the sample. |
| 02 | **Numbers** | See every number we found. Optional: paste a summary of your year from your own AI, add GitHub, add impressions. |
| 03 | **Story** | Say what the post is for and what to leave out. Your LLM works through your year as a small team (analyst, brand strategist, story editor, copywriter, LinkedIn SEO, fact checker) and pitches three stories your numbers support. Any number not in your data is flagged. Pick the one that feels right. |
| 04 | **Style** | Pick a look. You can still switch it in the next step. |
| 05 | **Carousel** | Your story is laid out as a line of cards. Drag to reorder, click to edit, and add cards from the other stories or a project of your own. **Finish** gives you the PDF, the caption, hashtags and a document title. |

| Add your data | Check your numbers |
|---|---|
| ![Step 1](docs/screenshots/app-1.jpg) | ![Step 2](docs/screenshots/app-2.jpg) |
| **Find the story** | **Get the carousel** |
| ![Step 3](docs/screenshots/app-3.jpg) | ![Step 5](docs/screenshots/app-5.jpg) |

## Get your data

1. **Data export.** On LinkedIn, go to Me → Settings & Privacy → Data privacy → *Get a copy of your data*. Choose the larger archive. LinkedIn emails a zip, usually within a day.
2. **Creator Analytics** (optional, adds impressions and reach). Go to Me → Posts & Activity → post analytics, set the range to the past year, and click *Export*. Drop the `.xlsx` in with the zip.

### What you can and can't get

| From the data export | Only with the analytics `.xlsx` | Not available at all |
|---|---|---|
| Posts with exact dates and times, comments and reactions you gave, connections and when you made them, roles, certifications, skills, endorsements | Impressions, people reached, new followers, top posts with their views and engagements | Reactions and comments **on each** of your posts, profile views over time, who saw your posts |

Some limits to know about:

- Post times in the export are UTC. The app converts them to your computer's time zone.
- The analytics export only covers the last 365 days, so export it before the year turns over.
- LinkedIn changes column names now and then. The parser looks for columns by name, not by position. If something is missing, [open an issue](https://github.com/jbmathisen/linkedinwrapped/issues) and say which file (never attach your data).
- A slide whose data is missing is skipped, so a deck still works with the zip alone.

## Your data and the LLM

- The export is read by `server.mjs` on `127.0.0.1`. The server refuses requests addressed to other hosts or coming from other websites.
- Parsed results live in memory and in `data/`. Rendered decks go to `output/`. Both are git-ignored, along with `*.zip`, `*.csv` and `*.xlsx` outside `examples/`.
- **The only thing that leaves your machine** is the brief from step 02, and only to the LLM you pick. It contains your numbers, the first line of your own posts, career events, endorsed skills, the companies of your new connections (counts only), and your first name. Each part except the numbers can be switched off.
- **Only if you ask for it:** GitHub is contacted to count your repositories, and a summary from your AI is added. Both become part of the brief.
- **Never sent:** connection names, messages, emails, phone numbers, addresses.
- **Numbers come from the parser, not the model.** The LLM writes words. A story can miss the tone, but it can't change a figure.
- API keys are used for the one request and never saved. You can also set `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` before `npm start`.

## Bring your own LLM

| Option | Setup | Good for |
|---|---|---|
| **Claude** | API key from [console.anthropic.com](https://console.anthropic.com). Uses `claude-opus-5-5` by default. | Best story quality |
| **OpenAI-compatible** | Base URL + model. Presets for OpenAI, Ollama, LM Studio, OpenRouter | Your existing account, or fully local |
| **Your coding agent** | None. The agent reads `data/story-prompt.md` and writes `data/story-options.json` | No key in the app at all |
| **Copy & paste** | None. Copy the prompt into any chat, paste the answer back | Any chat app, including free tiers |

With a local model (Ollama, LM Studio) nothing leaves your computer at all. Larger models write noticeably better stories.

## Story shapes

Every story is about one year (the latest in your export, or the one you pick), with only the year before as a baseline. The parser counts that year's posts, comments, reactions, reposts, invitations, endorsements, recommendations, events, courses, saves and follows, then ranks the most surprising facts so the LLM quotes rather than calculates. The LLM only sees the shapes your numbers support:

<details>
<summary><b>All twenty story shapes</b></summary>

- **The Breakout**: one post changed the year
- **Building in Public**: shipping and sharing became one act
- **Quiet Compounding**: just showing up, week after week
- **The Pivot**: a new role split the year in two
- **The Comeback**: from silence to a rhythm
- **Network Effect**: the year was about people
- **The Teacher**: you gave more than you posted
- **Signal over Noise**: few posts, big reach
- **The Listener**: an honest year in the audience
- **Chapter Two**: this year set something up
- **The Multiplier**: everything grew at once
- **The Conversationalist**: the real work happened in the comments
- **The Cheerleader**: a year of celebrating others
- **The Door Opener**: you sent the first message
- **Vouched For**: others put their name behind you
- **The Student**: a year of learning
- **The Curator**: you collected the best of the feed
- **In the Room**: the year happened offline too
- **Milestone Year**: a round number crossed
- **The Honest Year**: not the loudest year, and that's the story

</details>

Goals: celebrate, thank people, open doors, grow an audience, reflect honestly, announce what's next. Tones: proud, humble, playful, deadpan, candid. Shapes live in [`src/story/archetypes.mjs`](src/story/archetypes.mjs); the thinking behind them is in [`docs/story-engine.md`](docs/story-engine.md). Add your own.

## Styles

| Style | Palettes | What it looks like |
|---|---|---|
| Dither | cobalt, acid, mac, phosphor | big bold type over one-bit sculpture, or your numbers drawn in the same dots |
| Data poetry | one | bold serif on paper; every mark is something counted |
| Swiss spray | one | heavy grotesk, sprayed colour that bleeds from card to card |
| Horizon | clay, tide, moss, iris | your year of posts as one glowing edge through every card |

Backup library: Body heat (ultra, noctiluca, negative), Riso color block, Spray (ember, lagoon, ultraviolet, citrus). Every style in `src/themes/` can be used; `MAIN` in `src/core/deck.mjs` sets which come first.

## Command line

```bash
npm run render                                              # every style, sample story
node src/render.mjs --theme spray --variant lagoon          # one style
node src/render.mjs --story data/story.json --deck full     # your story, all eight slides
npm run sample                                              # rebuild the synthetic sample export
```

Slides: `cover, reach, posts, rhythm, topPost, network, builder, closing`. Set `WRAPPED_BROWSER` if Chrome or Edge isn't found.

## Make it yours

Tell your agent "I want to build my own version of it", or start here. The code is small on purpose, has no dependencies, and [AGENTS.md](AGENTS.md) tells a coding agent where everything lives.

```
server.mjs                local app server
app/                      onboarding UI (plain HTML, CSS, JS; see DESIGN.md)
src/parse/                zip/CSV/xlsx readers + LinkedIn export parser
src/story/                story shapes, prompt, LLM connectors
src/core/                 scenes, deck builder, shared helpers
src/elements/             layers, type, charts, chrome used by themes
src/themes/*.mjs          one file per style
assets/                   backgrounds, manifest.json, bundled fonts
examples/                 synthetic story and sample export (fake person)
tools/                    dither, pixel sort, contact sheet, sample export, fonts
```

- **New style:** copy a file in `src/themes/` and change it. A theme is `{ id, name, fonts, deck, variants, css(t), scenes: { cover(sc, ctx), … } }`. Missing scenes fall back to `stat`. Run `npm run render -- --theme yours`. If it uses new Google fonts, run `node tools/fetch-fonts.mjs` to bundle them so it renders offline.
- **New story shape:** add an entry to `ARCHETYPES` in `src/story/archetypes.mjs`.
- **New data source:** add fields under `extra` (see `examples/dummy-story.json`) and show them in the `builder` scene.

Pull requests are welcome. Please test with `examples/sample-export`, never with a real export.

## Credits and license

- Code: [MIT](LICENSE). Artwork and fonts: see [LICENSE-ARTWORK.md](LICENSE-ARTWORK.md).
- Artwork in `assets/` (except `assets/fonts/`) and `docs/`: free to use, remix and redistribute ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)). The backgrounds were generated with AI image models; `assets/manifest.json` lists each prompt.
- The dither style reinterprets public-domain (CC0) works from [The Metropolitan Museum of Art Open Access](https://www.metmuseum.org/about-the-met/policies-and-documents/open-access): a marble head of Herakles, a marble kouros, Dürer's *Melencolia I*, Blaeu's celestial globe, Stubbs's *Anatomy of the Horse*, and a Corinthian capital engraving. Object IDs are in the manifest.
- Fonts: Libre Franklin (the app) and the carousel fonts in `assets/fonts/` are under the [SIL Open Font License](assets/fonts/OFL.md). Everything runs offline; nothing is loaded from the internet.
- The app's design was directed with [Impeccable](https://github.com/pbakaus/impeccable) (Apache-2.0); its decisions are in `PRODUCT.md` and `DESIGN.md`.
- Not affiliated with or endorsed by LinkedIn. LinkedIn is a trademark of LinkedIn Corporation.
