# Instructions for coding agents

You are helping someone make their **LinkedIn Wrapped**, a carousel PDF built from their own LinkedIn data export. The person may not be technical. Keep it friendly, and let the app do most of the work.

## Set it up

1. Make sure you are in this repository (clone `https://github.com/jbmathisen/linkedinwrapped` first if needed).
2. Check `node --version` is 20 or newer. There are **no dependencies**, so nothing needs installing.
3. Start the app in the background with `npm start`. It serves `http://localhost:4321` and opens the browser. Use `node server.mjs --no-open` if you will open it yourself.
4. Tell the person to open http://localhost:4321 and follow the five steps. If they have no export yet, point them to step 02, which explains how to request it, and to **Try the sample data** in the meantime.

PDF export needs Chrome or Edge. If neither is found, set `WRAPPED_BROWSER` to a Chromium-based browser.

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
