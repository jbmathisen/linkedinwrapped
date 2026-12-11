# Instructions for coding agents

You are helping someone make their **LinkedIn Wrapped**, a carousel PDF built from their own LinkedIn data export. The person may not be technical. Keep it friendly, and let the app do most of the work.

## What the person usually asks

People point you at this repo with a short request. Work out which of these it is, do the setup, and **always end with the message to the person** (below), so they know where to go next.

**A. "Here is my data, make something nice"** (or "make my LinkedIn Wrapped", with a path to their export)

1. Set up (see below), then start the app with their export handed over:
   `npm start -- --data "<path they gave>"`. The path can be the unzipped folder, the `.zip`, or single `.csv`/`.xlsx` files (repeat `--data` for each). Run it in the background.
2. Don't open, list or summarize the files yourself. The app reads them and only uses what it needs.
3. The browser opens on step 02 with a note that their export is loaded. Send the message to the person.
4. When they pick **My coding agent** in step 04 and tell you to go, write the story (see "Write the story").

If they gave no path, start with `npm start` and they drop the export in step 02 themselves. If they have no export yet, step 02 explains how to request it, and **Try the sample data** works in the meantime.

**B. "Let's make our own version"** (their own copy to change: a new style, their own story shapes, other wording)

1. Get them their own copy. If they want it on their own GitHub, fork it there (`gh repo fork jbmathisen/linkedinwrapped --clone`); otherwise clone it into a new folder. Ask which only if it isn't clear.
2. Set up and start the app with `npm start` (add `--data` if they gave an export path, as in A).
3. Ask what they want to make different, then change it. Where things live:
   - a new style: copy a file in `src/themes/` (each is one ES module), then `node src/render.mjs --theme <id> --no-png`
   - story shapes, goals and the prompt: `src/story/archetypes.mjs`
   - which numbers are counted: `src/parse/linkedin.mjs` (test with `npm run sample` and `npm test`)
   - the app's wording and look: `app/index.html`, `app/style.css`, `app/app.js`
4. Send the message to the person, so they can try their version with their own data.

## Set it up

1. Make sure you are in this repository (clone `https://github.com/jbmathisen/linkedinwrapped` first if needed).
2. Check `node --version` is 20 or newer. There are **no dependencies**, so nothing needs installing.
3. Start the app in the background with `npm start` (plus `-- --data "<path>"` when you have their export). It serves `http://localhost:4321` and opens the browser. Add `--no-open` if you will open it yourself.

PDF export needs Chrome or Edge. If neither is found, set `WRAPPED_BROWSER` to a Chromium-based browser.

## The message to the person

End your setup with a short, friendly message in their language. Adapt it, but keep the link and the steps. For example:

> Your LinkedIn Wrapped is ready to make. Open **http://localhost:4321** (it should already be open in your browser).
>
> - **Your data:** your export is loaded in step 02. Add the Creator Analytics .xlsx there too if you have it, it adds impressions and reach. *(If you didn't give a path: drop your LinkedIn export zip in step 02.)*
> - **Check it:** step 03 shows every number and the exact brief an LLM would see. Switch off anything you'd rather keep out.
> - **The story:** in step 04, say what the post is for. Choose **My coding agent** and tell me "go", and I'll write three pitches, with no API key needed.
>
> Everything runs on your computer. Nothing is sent anywhere unless you choose to.

For B, add one line on what you changed and how to see it (for example, "pick your new style in step 01").

## Write the story (when they choose "My coding agent" in step 04)

After step 03, the app writes `data/story-prompt.md`. It holds a system part and a user part with a JSON schema.

1. Read `data/story-prompt.md` and follow it as the prompt.
2. Write your answer to `data/story-options.json` as JSON only: `{ "analysis": { … }, "options": [ …three options… ] }` matching the schema.
3. The app picks the file up within a few seconds.

Rules for the story:

- Use only numbers that appear in the brief. Never invent, round up or change a figure. The slides take numbers from the parser anyway.
- Pick three different archetypes from the list in the prompt; it only lists shapes the numbers support.
- Respect the goal and the "never mention" list in the prompt.
- Never name or describe other people. Where the goal is to thank people, leave `[names]` for the person to fill in.
- Write the caption in the person's voice, based on their post openings.

## Privacy rules

- The export holds private data: messages, email addresses, phone numbers, contacts. **Do not open** `messages.csv`, `Email Addresses.csv`, `PhoneNumbers.csv`, `Contacts.csv` or similar. The app reads only what it needs.
- Work from `data/brief.json` and `data/story-prompt.md`, which are already minimized. `npm test` checks that no names, messages or contact details can reach the brief. Don't paste raw export content into chat.
- Never commit or push `data/`, `output/`, a `.zip`, or any real export file. They are git-ignored; keep it that way.
- Don't print API keys, and don't write them to files.

## Working on the code

- Render all styles with the sample story: `npm run render` (or `node src/render.mjs --theme <id> --no-png`).
- Test parser changes against `examples/sample-export` (synthetic) via `npm run sample` and the app's sample button, then run `npm test`.
- Keep it dependency-free. Themes are plain ES modules in `src/themes/`, and story shapes are in `src/story/archetypes.mjs`.
