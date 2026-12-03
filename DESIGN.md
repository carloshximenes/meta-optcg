---
name: Meta OPTCG
description: Phone-first One Piece TCG meta tracker with a tournament-score-sheet identity.
colors:
  paper: "#151514"
  sheet: "#222220"
  sheet-2: "#30302d"
  line: "#85857e"
  ink: "#f5f2e7"
  ink-2: "#d3d5c6"
  ink-3: "#b6bca9"
  accent: "#f2ac75"
  mark: "#e7c77f"
  game-red: "#ef5a55"
  game-green: "#2fc47a"
  game-blue: "#5aa6f2"
  game-purple: "#aa7bfe"
  game-black: "#8b95a7"
  game-yellow: "#f2c14e"
typography:
  display:
    fontFamily: "Display Digits, Hubot Sans Variable, Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.5625rem"
    fontWeight: 800
    lineHeight: 1.1
    fontVariation: "\"wdth\" 125"
  headline:
    fontFamily: "Display Digits, Hubot Sans Variable, Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 800
    lineHeight: 1.1
    fontVariation: "\"wdth\" 125"
  title:
    fontFamily: "Display Digits, Hubot Sans Variable, Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.4
    fontVariation: "\"wdth\" 125"
  figure:
    fontFamily: "Display Digits, Hubot Sans Variable, Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 800
    lineHeight: 1
    fontVariation: "\"wdth\" 125"
    fontFeature: "\"tnum\""
  rank:
    fontFamily: "Display Digits, Hubot Sans Variable, Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 800
    lineHeight: 1
    fontVariation: "\"wdth\" 125"
  lead:
    fontFamily: "Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  ui:
    fontFamily: "Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.43
  data:
    fontFamily: "Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.33
  meta:
    fontFamily: "Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.5
  tiny:
    fontFamily: "Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.625rem"
    fontWeight: 600
    lineHeight: 1.1
rounded:
  md: "6px"
  lg: "8px"
  box: "10px"
  full: "9999px"
spacing:
  row: "10px"
  panel: "12px"
  gutter: "16px"
  section: "32px"
  container: "72rem"
components:
  button-outline:
    textColor: "{colors.accent}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
    height: "26px"
  button-outline-hover:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.paper}"
  button-ghost:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
    height: "26px"
  segment-active:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
    padding: "6px 12px"
    height: "28px"
  segment:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.full}"
    padding: "6px 12px"
    height: "28px"
  tab-active:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "10px 10px 0 0"
    padding: "10px 16px"
    height: "41px"
  chip:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
    height: "26px"
  input-search:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.box}"
    padding: "0 44px 0 40px"
    height: "44px"
  panel:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.box}"
  nav-tab-active:
    backgroundColor: "{colors.sheet-2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.box}"
    height: "52px"
  nav-tab:
    textColor: "{colors.ink-3}"
    rounded: "{rounded.box}"
    height: "52px"
  placement-first:
    backgroundColor: "{colors.mark}"
    textColor: "{colors.paper}"
    rounded: "{rounded.lg}"
    size: "32px"
---

# Design System: Meta OPTCG

## Overview

**Creative North Star: "Mesa de torneio"**

A tournament score sheet translated into a phone-first interface. Warm charcoal grounds dark graphite surfaces, with orange for interactive emphasis and fine rules separating the data. Numbers lead: share of top cut, Top 8 and conversion use the OPlayTCG display voice (Hubot Sans expanded at 800, Mona Sans figures) with tabular figures. Reference sites inform the finish, not the identity.

The system is dense on purpose. A ranking row is about 80px tall and carries rank, leader art, name, colour dots, a proportional leader-colour bar, card code, T8, conversion and percentage. A shared column heading identifies vacancies so the row can give names more space. Game colours remain data; the first-place mark is distinct from the interface accent.

**Key Characteristics:**
- Warm charcoal ground, graphite sheets, 1px rules and 12px panel corners.
- OPlayTCG typography: Hubot Sans expanded 800 for headings and figures, Mona Sans for everything else; see docs/typography.md.
- Warm orange for active state and links, muted gold for first place, game colours only as data.
- Rounded ranking bars use a continuous gradient between a leader's two colours, or a solid fill for one colour.
- Card art as the imagery: local square leader thumbnails when available and full card tiles in deck grids.
- Bottom tab bar on phones, inline pill nav on desktop; every control at least 44px tall.

## Colors

A warm charcoal and graphite ramp carrying an orange interactive accent and a muted podium mark, with the game's six colours reserved for data.

### Primary
- **Burnt Orange** (accent): active chips and toggles, navigation rules, links, edition code, wordmark, cost-curve bars, text selection and focus ring.

### Secondary
- **Podium Gold** (mark): first place only. The rank numeral of the #1 ranking row, the filled 32px placement square for 1st, the trophy icon beside a tournament winner, the outline around the leader card in a deck grid, and the star inside an active favourite button.

### Neutral
- **Warm Charcoal** (paper): page ground, opaque header and tab bar, text on accent and podium fills, quantity badges on card tiles.
- **Deep Sheet** (sheet): panels, tournament rows, date badges, inputs, the edition select, unselected chips and secondary buttons.
- **Raised Sheet** (sheet-2): hover on rows and secondary buttons, active mobile navigation, ranking heading, image placeholders and loading skeleton bars.
- **Graphite Rule** (line): borders and dividers: panel outlines, rows, tables, deck groups, navigation edges and scrollbar thumb.
- **Frost** (ink): primary text, headings, figures.
- **Mist** (ink-2): secondary text, data lines under titles, meta prose, footer.
- **Slate** (ink-3): tertiary text: card codes, unit labels under figures, table headers, inactive nav, placeholders, "amostra pequena" and "sem base".
- Neutral white overlays on the ground: 6% for meter tracks, 8% and 14% for the small and large official-event tags.

### Tertiary: game colours (data only)
- **Red, Green, Blue, Purple, Black, Yellow** (game-*): a leader's card colours, used in colour dots, ranking bars, thumbnail fallbacks and the deck colour chart. Their source of truth is `COLOR_HEX` in `site/src/data.js`. Unknown colour falls back to a neutral slate.

### Named Rules
**The One Voice Rule.** Orange identifies interactive emphasis; active navigation also uses a rule and semantic current-page state.

**The Podium Rule.** Gold means first place and nothing else. Second place and below stay in ink or slate.

**The Colours Are Data Rule.** The six game colours appear only when they describe a leader or a deck. They never tint chrome, buttons or backgrounds.

## Typography

The full scale, token table and font licences live in [docs/typography.md](docs/typography.md). It replicates the OPlayTCG typography, measured on its meta-stats pages.

**Display Font:** Hubot Sans Variable at width 125%, weight 800, with Mona Sans figures through the `Display Digits` face (the same pairing OPlayTCG ships as "OPlay Display"), self-hosted via Fontsource
**Body Font:** Mona Sans Variable, normal width, with `font-feature-settings: "palt"`

**Character:** Two GitHub sibling families doing two jobs: wide and heavy for anything you scan for (titles, ranks, percentages, counts), compact and quiet for dense data. No letter spacing or uppercase, except section labels (12px, semibold, uppercase, 0.08em) as on OPlayTCG.

### Hierarchy
- **Hero / Display** (800, 41px desktop / 26px phone, 1.1): every page H1 (`text-display sm:text-hero`) and the wordmark (26px).
- **Title** (800, 20px): section headings, with an optional meta aside on the baseline.
- **Figure** (800, 22px, tabular): headline numbers and summary stats. **Rank** (800, 17px) for rank numerals, placements and date-badge days.
- **Lead** (400, 15px, 1.5): introductory paragraph under an H1 and long prose. **Input** (16px) for search fields.
- **UI** (600, 14px): navigation, tabs, buttons and action links.
- **Data** (400-600, 13px, tabular): table cells, data lines and footer.
- **Label** (500-600, 12px): table headers, field labels, edition select, deck-group rules.
- **Meta** (500, 11px, 1.5): codes, captions, chips, counts, help text and phone tab labels. **Tiny** (10px) only for event tags and month abbreviations.

### Named Rules
**The Figure First Rule.** Every number a player scans for is set in the display voice with tabular figures; its label sits beneath or beside it in Meta or Label size.

**The Token Only Rule.** Tailwind's default font sizes are disabled; use the named tokens. 11px (`text-meta`) is the floor for readable text; 10px and 9px are reserved for tags.

## Layout

Single column at phone width (390px reference), 16px side gutter, content capped at 72rem and centred. The dashboard splits into a 3fr / 2fr two-column grid at 1024px with a 40px gap: ranking on the left, latest tournament, most-played and recent tournaments on the right. Sections are separated by 36px, with headings 12px above their content. Panels hold rows divided by hairlines rather than gaps; standalone cards (tournament rows) stack with 8px gaps.

Main content reserves 112px at the bottom on phones for the fixed tab bar (64px on desktop). Horizontal chip rows scroll edge to edge by bleeding through the gutter. The leaders page is a card list on phones and a sortable table at 768px and up. Deck grids run 4 columns on phones, 6 at 640px, 8 at 1024px.

Scroll position is remembered per route: going back restores the place, following a link starts at the top. Filters and sort live in the URL hash so a shared link reproduces the view.

## Elevation & Depth

Flat. No box shadows or background glows: depth is tonal, from warm charcoal ground to graphite sheets and the raised hover and active surfaces, with 1px rules.

### Named Rules
**The Tone Not Shadow Rule.** A surface rises by moving one step up the graphite ramp, never by casting a shadow.

## Shapes

OPlayTCG rounding: 10px (`rounded-box`) on panels, tournament cards, inputs, selects and date badges; full pills on buttons, chips and segmented controls; 8px on art and small squares; 6px on tags and count badges; fully round for meters and colour dots. Card tiles keep the real card aspect ratio (600:838). The desktop navigation uses a 2px active rule and content tabs use 10px top corners; the leader card in a deck grid has a 3px gold outline.

Icons are hand-drawn inline SVG on a 24x24 grid, 2px round-capped stroke, set at 16 or 20px.

## Components

Every component replicates OPlayTCG's meta-stats page; only the colours are ours. Classes live in the `ds` object in `site/src/ui.jsx`; the full table is in [docs/design-system.md](docs/design-system.md).

### Buttons
- **Outline (`ds.buttonOutline`):** 26px pill, 1px Burnt Orange border and text, 11px medium label; hover fills orange with charcoal text. "Exibir todos (93)", "Ver lista", retry.
- **Ghost (`ds.buttonGhost`):** same pill with a line border and Ash text; hover turns the border orange. "Fechar lista", "Favoritar", "Lista consenso".
- **Text links:** orange, semibold, underline on hover; "more" links carry a chevron.

### Segmented controls, tabs and chips
- **Segmented (`ds.segmented` + `ds.segment`):** a pill outline with 2px padding holding 28px pills (36px on phones); the active one is solid orange, the rest are borderless Ash text. Fixed choices: event type, matrix and table sort.
- **Tabs (`ds.tabList` + `ds.tab`):** 41px with 10px top corners; the active tab gets a line border and Deep Sheet fill and merges into the line below. No underline.
- **Chips (`ds.chip`):** 26px pills, 11px; active has an orange border and 12% orange tint. Clicking the active chip clears the filter; there is no "All" chip.

### Sections
- **Labels (`Block`):** 12px semibold uppercase with 0.08em tracking, a line below and 32px between sections. Sections are accordions (open by default): the label is a button with `aria-expanded`, an accent bar and a rotating chevron. Optional help ("Como ler os números") and pickers use `<details>`. Any card mentioned is shown as its image (OPlay layout), not only its name.
- **Leader ranking table:** one shared `LeaderTable` for the OPlay tier list, Ranked Top 10 and the desktop Leaders table: left-aligned cells, plain position, thumbnail + colour dots + code, rates tinted green/red, optional group rows. Leaders retains sortable headers, detail links, favourites and its compact mobile list.
- **Matchup matrix:** one shared `MatchupMatrix` component for OPlay and Ranked (Ranked cells show only the rate, centred). OPlay cells (rate, 1st/2nd split, games) tinted green or red in 13/24/34% steps; leaders show only the thumbnail and code, as on Ranked; the same leader shows 50% on a hatched cell; the page is capped at 1452px like OPlay.

### Cards / Containers
- **Corner Style:** 10px (`rounded-box`).
- **Background:** Deep Sheet; rows inside hover to Raised Sheet.
- **Shadow Strategy:** none (see Elevation & Depth).

### Inputs / Fields
- **Style:** 44px tall, Deep Sheet fill, 1px line border, 12px corners, 16px `text-input` (prevents phone zoom), Slate placeholder, leading search icon in Mist and a 44px clear button.
- **Focus:** the global focus ring: 2px Burnt Orange outline, 2px offset, on every focusable element.

### Navigation
- **Header:** sticky, 56px, opaque Warm Charcoal with a bottom rule. Wordmark "Meta OPTCG" uses orange for "OPTCG"; the edition select sits on the right.
- **Desktop:** inline section links, with an orange bottom rule on the active page.
- **Phone:** fixed bottom tab bar with three equal tabs, icon and label, safe-area padding; the active tab has a Raised Sheet fill and orange top rule.

### Ranking Row (signature)
The core unit of the system. A labelled score-sheet header identifies the percentage column. Each ordered-list row has a rank numeral (gold for #1), leader thumbnail, colour dots and bold name opposite the percentage. The second line has the card code and T8/conversion values, followed by a 10px leader-colour meter. The whole row is one link with a Raised Sheet hover.

### Leader-Colour Meter (signature)
A fully rounded bar on a 6% white track. Width is the value divided by the relevant total, clamped to 0–100% without a minimum. Fill is the leader's single colour, or a continuous gradient from the first to the second. Used in the ranking (10px), most-played list (8px) and tournament breakdowns; other charts keep their own scales.

### Leader Thumbnail and Card Tile
Leader thumbnails use the local square when available, otherwise the Egman card image cropped toward the face (`object-position: 50% 22%`), and then the leader's split-colour square if the image fails. They have 8px corners, a 1px line border and Raised Sheet behind. Card tiles show the full card at its true ratio, a Warm Charcoal quantity badge in the bottom-right corner, and the card name and code as text until the image loads.

### Placement and Date Badges
Placement is a 32px square numeral: gold fill with charcoal numeral for 1st, Frost for 2nd-4th, Slate below. Date badges are 44x48px Deep Sheet tiles with a Slate month above a display-voice day.

### Disclosure ("Como ler os números")
A Deep Sheet panel with a 44px bold summary row and a rotating chevron; opens to a definition list (bold terms, Mist definitions) above a hairline.

## Do's and Don'ts

### Do:
- **Do** keep the warm charcoal and graphite ramp (paper, sheet, sheet-2) and 1px rules.
- **Do** use orange for active, selected and tappable things, and Podium Gold for first place.
- **Do** set every scanned number in the expanded 800 display voice with tabular figures.
- **Do** use only the named type tokens from docs/typography.md.
- **Do** blend two-colour leader meters continuously; keep the hard split for thumbnail fallbacks.
- **Do** give every control a 44px minimum target and keep readable text at 11px or above.
- **Do** use local square art for leader thumbnails and full card art for card tiles, with the split-colour square as the thumbnail fallback.
- **Do** keep icons as inline 24x24 SVG with a 2px round stroke.

### Don't:
- **Don't** add box shadows; raise a surface by one tonal step instead.
- **Don't** use game colours for chrome.
- **Don't** use the podium mark for ordinary navigation.
- **Don't** load fonts or assets from a CDN; the site must work offline at the venue.
- **Don't** use uppercase outside section labels (`ds.sectionTitle`) and month abbreviations.
- **Don't** use `rounded-xl` or tall grey block buttons; use the `ds` components.
