---
name: LinkedIn Wrapped setup app
description: An annual report being prepared, on white stock, in the colour of the chosen carousel style.
colors:
  report-white: "#FFFFFF"
  press-black: "#121212"
  caption-grey: "#4A4A4A"
  hairline: "#D6D6D6"
  proof-tint: "#F3F3F3"
  error-red: "#B3261E"
  style-accent: "#FF4A1C"
typography:
  display:
    fontFamily: "Libre Franklin, Franklin Gothic Medium, Segoe UI, system-ui, sans-serif"
    fontSize: "52px"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  figure-lead:
    fontFamily: "Libre Franklin, sans-serif"
    fontSize: "40px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  figure:
    fontFamily: "Libre Franklin, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.5
    fontFeature: "tnum"
  heading:
    fontFamily: "Libre Franklin, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Libre Franklin, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Libre Franklin, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.5
rounded:
  none: "0px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "36px"
  xxl: "56px"
components:
  button-primary:
    backgroundColor: "{colors.style-accent}"
    textColor: "{colors.press-black}"
    rounded: "{rounded.none}"
    padding: "10px 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.press-black}"
    textColor: "{colors.report-white}"
  button-secondary:
    backgroundColor: "{colors.report-white}"
    textColor: "{colors.press-black}"
    rounded: "{rounded.none}"
    padding: "10px 20px"
    height: "44px"
  input:
    backgroundColor: "{colors.report-white}"
    textColor: "{colors.press-black}"
    rounded: "{rounded.none}"
    padding: "10px 12px"
    height: "44px"
  contents-rail:
    backgroundColor: "{colors.style-accent}"
    textColor: "{colors.press-black}"
    width: "300px"
  contents-item-current:
    backgroundColor: "{colors.press-black}"
    textColor: "{colors.style-accent}"
---

# Design System: LinkedIn Wrapped setup app

## Overview

The setup app is the user's annual report in preparation. White report stock, black ink, ruled tables and plain figures, with notes that disclose exactly what the LLM will see. It refuses the dark neon "Wrapped" dashboard: no glow, no pills, no italic serif accents, no grain. The one expressive move is the contents rail, a full-height cover band printed in the chosen carousel style's own colour that fills in like a table of contents as each section is done.

## Colors

### Primary
`style-accent` is not fixed: app.js sets `--accent` from the chosen theme and palette (for example dither/mac `#FF4A1C`, heatmap/noctiluca `#1F5BFF`, spray/citrus `#C6F25A`) and picks `--on-accent` as white or `press-black`, whichever has more contrast. The value above is the default.

### Neutral
`report-white` ground, `press-black` ink and heavy rules, `caption-grey` for secondary text (8.9:1 on white), `hairline` for row rules, `proof-tint` for hover and quiet fills.

### Named Rules
- **The cover band rule.** The accent fills whole regions only: the contents rail and primary buttons. It never colours body text on white, because several style colours fail contrast there.
- **One ink.** Selection, checked states and the chosen proposal are shown in `press-black`, not the accent.

## Typography

One family, Libre Franklin (self-hosted, OFL, in `app/fonts/`), so the app looks right offline. Tabular figures everywhere.

### Hierarchy
Display 52px/800 for section titles (38px on narrow screens), heading 20px/700, body 16px/400, label 14px/600. Figures in the highlights table are 20px/700, with the first row at 40px/800.

## Layout

A fixed 300px contents rail on the left and a working column up to 1180px. Each section opens with its title over a 2px rule, and ends with a sticky action bar over a 2px rule, Back on the left and the primary action on the right. Two-column work areas (1.35fr / 1fr) collapse to one column below 960px, where the rail becomes a single scrolling row of section names.

## Elevation & Depth

Flat. No shadows. Depth comes from rules: 2px `press-black` for section heads, table heads and totals, 1px `hairline` between rows.

## Shapes

Square corners everywhere (`rounded.none`). Style thumbnails are 4:5 plates with a caption under a rule; the selected plate has a 4px black outline set 4px off.

## Components

- **Contents rail:** section number, name and live status (the style, file count, posts, story title, readiness). The current section is reversed out (`press-black` field, accent text).
- **Buttons:** primary is filled in the accent with a 1px black border and turns black on hover; secondary is white with a 1px black border.
- **Ledger table:** measure, figure (right-aligned, tabular), note. A source line follows it.
- **Proposals:** three story pitches as ruled columns; the chosen one is reversed out in black and labelled "Chosen".
- **Controls:** native checkboxes, selects and radios; a segmented control for tone; square checkbox buttons for slides; tabs with a ruled baseline for the LLM providers.

## Do's and Don'ts

- Do keep figures in tables, right-aligned, from the parser.
- Do keep the privacy statement visible in the rail.
- Do use standard controls; the world lends type, colour and rules, never custom widgets.
- Don't add glow, gradients, rounded cards, pills, grain or eyebrow labels above headings.
- Don't put accent-coloured text on white.
- Don't load fonts or anything else from the internet in the app UI.
