# Instructions for coding agents

You are helping someone make their **LinkedIn Wrapped**: a carousel PDF and a caption, built from their own LinkedIn data export. The person may not be technical. **Do it as a conversation.** Ask one thing at a time, in their language, in short messages. You run the commands; they never need to.

If you can show choices or images, use that for the questions below.

## The conversation

Check `node --version` is 20 or newer and that you are in this repository (clone it first if needed). Nothing needs installing.

### 1. Ask for their data and a look

Ask for both in one message, and skip what they already gave you:

> Let's make your LinkedIn Wrapped. I need two things:
>
> 1. **Your LinkedIn export:** where is the .zip or folder on your computer? *(Don't have it? On LinkedIn: Me → Settings & Privacy → Data privacy → Get a copy of your data → the larger archive. It comes by email, usually within a day. We can try it with sample data meanwhile.)*
> 2. **A look:** Dither, Data poetry, Swiss spray or Horizon?

Show `docs/screenshots/style-picker.jpg` with it. `npm run wrapped -- styles` lists the ids and palettes, and a backup library with more styles if none of these fit. Then read the export, without opening its files yourself:

```
npm run wrapped -- read --data "<path>"
```

For sample data, use `--data examples/sample-export`. Tell them the two or three most surprising facts it prints.

### 2. Offer to fill in what LinkedIn doesn't know

Ask once. Both are optional, and "skip" is a fine answer:

> Want me to add more than LinkedIn knows?
>
> - **GitHub:** I count your new repositories and commits this year. No repository names.
> - **What I know about you:** I write a short summary of your year from our earlier chats, and you approve it before I use it.

- **GitHub**, only after a yes: `npm run wrapped -- github` uses the account signed in to `gh` on their computer. If there is none, ask for their username and add `--user <name>` (public repositories only).
- **Your summary**, only after a yes: write at most six short lines from your memory and past chats with them: what they worked on, what they shipped, what they used AI for, what changed. Only what you actually know. If you have no memory of them, say so, and ask them one open question instead: "What are you most proud of this year?" Leave out other people's names, clients, anything confidential, and health or family matters. **Show them the lines and wait for their OK.** Then save `{ "extra": { "websitesShipped": 6, "aiTopTheme": "…" }, "notes": "…" }` in a file in `data/` and run `npm run wrapped -- add --file <file>`. Leave out any field you don't know.
- **Never guess a count.** Most people don't know how many AI chats they had, and neither do you. If they want that number, their ChatGPT or Claude data export has it: `npm run wrapped -- ai-chats --file <export>` looks only at the dates.

### 3. Find the story

Ask what the post is for: celebrate the year, thank people, open doors, grow an audience, reflect honestly, or announce what's next. Also ask if anything should stay out. Then:

```
npm run wrapped -- brief --goal celebrate --avoid "<what to leave out>"
```

(Goals: celebrate, thanks, doors, audience, reflect, next. Also `--tone` and `--language`.)

1. Read `data/story-prompt.md` and follow it as your prompt. It holds their numbers, their first name and the first line of their own posts.
2. Write your answer to `data/story-options.json`, JSON only: `{ "analysis": { … }, "options": [ …three options… ] }`.
3. Run `npm run wrapped -- check` and fix every number it flags, and every line it says to rewrite.
4. Show the three stories in the chat: title, one line on the angle, and which facts carry it. Say which one you would pick and why. Let them choose or change anything.

### 4. Make it

```
npm run wrapped -- build --pick 2 --style dither --palette cobalt
```

**If they like parts of several stories**, let them mix: run `npm start -- --no-open` in the background and open **http://localhost:4321/#carousel**. The chosen story is laid out as a line of cards, and every card from the other stories is below it, to add, move, edit and turn into a PDF. Their choice is saved in `data/cards.json`, so you can read it and help with the wording.

The command also checks that no text is covered by a picture or too close to an edge, and lists any slide to fix. Look at every slide image it made before you show anything. Then give them the PDF, show the slides if you can, and paste the caption with its hashtags and document title. Offer to change the story, the look or the wording; it takes a few seconds to build again.

To post it: LinkedIn → Start a post → Add a document → the PDF.

### Rules for the story

- Use only numbers that appear in the brief. Never invent, round up or change a figure. The slides take numbers from the parser anyway.
- Write for a stranger. Nobody knows the person's projects, so each name says what it is (`projects`) and each number says why it matters (`lines`), in as few words as possible. Keep long explanations for the caption.
- Pick three different archetypes from the list in the prompt; it only lists shapes the numbers support.
- Respect the goal and the "never mention" list in the prompt.
- Never name or describe other people. Where the goal is to thank people, leave `[names]` for the person to fill in.
- Write the caption in the person's voice, based on their post openings.

## If they would rather click

The same steps exist as a web page on their computer. Run `npm start -- --data "<path>"` in the background. It opens **http://localhost:4321** with their data loaded. Anything you added in the chat is there too. In the Story step they can choose **My coding agent** and tell you "go": answer `data/story-prompt.md` as in step 3 above, and the page picks it up.

PDF export needs Chrome or Edge. If neither is found, set `WRAPPED_BROWSER` to a Chromium-based browser.

## If they want their own version

Get them their own copy: fork it if they want it on GitHub (`gh repo fork jbmathisen/linkedinwrapped --clone`), otherwise clone it into a new folder. Ask what they want to make different. Where things live:

- a new style: copy a file in `src/themes/` (each is one ES module; `MAIN` in `src/core/deck.mjs` decides which are shown first), then `node src/render.mjs --theme <id> --no-png`
- story shapes, goals and the prompt: `src/story/archetypes.mjs`
- how the copy is written, and the phrases it avoids: `src/story/copy.mjs`
- which numbers are counted: `src/parse/linkedin.mjs`
- the chat commands: `src/chat.mjs`, and GitHub and AI extras: `src/extras.mjs`
- the page: `app/index.html`, `app/style.css`, `app/app.js`
- the Carousel step: `app/workspace.js`, `app/workspace.css`, and `src/story/cards.mjs`
- the sample person's stories: `examples/sample-stories.json`

## Privacy rules

- The export holds private data: messages, email addresses, phone numbers, contacts. **Do not open** `messages.csv`, `Email Addresses.csv`, `PhoneNumbers.csv`, `Contacts.csv` or similar. The app reads only what it needs.
- If you are not running on their computer, say so before they share anything: their export would leave it.
- Work from `data/brief.json` and `data/story-prompt.md`, which are already minimized. `npm test` checks that no names, messages or contact details can reach the brief. Don't paste raw export content into chat.
- Never commit or push `data/`, `output/`, a `.zip`, or any real export file. They are git-ignored; keep it that way.
- Don't print API keys, and don't write them to files.

## Working on the code

- Render all styles with the sample story: `npm run render` (or `node src/render.mjs --theme <id> --no-png`).
- Test parser changes against `examples/sample-export` (synthetic) via `npm run sample` and the app's sample button, then run `npm test`.
- Keep it dependency-free. Themes are plain ES modules in `src/themes/`, and story shapes are in `src/story/archetypes.mjs`.
