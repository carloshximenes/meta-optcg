---
name: Meta OPTCG
description: Phone-first One Piece TCG meta tracker, at the finish level of OPlayTCG and ChinoizeCupStats.
colors:
  paper: "#050b16"
  sheet: "#0c1a2d"
  sheet-2: "#11233a"
  line: "#1e2f47"
  ink: "#f3f6fa"
  ink-2: "#c5cdd8"
  ink-3: "#97a3b4"
  accent: "#5ccbf2"
  mark: "#f2c14e"
  game-red: "#ef5a55"
  game-green: "#2fc47a"
  game-blue: "#5aa6f2"
  game-purple: "#aa7bfe"
  game-black: "#8b95a7"
  game-yellow: "#f2c14e"
typography:
  display:
    fontFamily: "Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.4rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.02em"
    fontVariation: "\"wdth\" 112"
  headline:
    fontFamily: "Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.2rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.02em"
    fontVariation: "\"wdth\" 112"
  title:
    fontFamily: "Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.02em"
    fontVariation: "\"wdth\" 112"
  figure:
    fontFamily: "Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.7rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.02em"
    fontVariation: "\"wdth\" 112"
    fontFeature: "\"tnum\""
  body:
    fontFamily: "Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Mona Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.33
    letterSpacing: "0.08em"
rounded:
  md: "6px"
  lg: "8px"
  xl: "12px"
  full: "9999px"
spacing:
  row: "10px"
  panel: "12px"
  gutter: "16px"
  section: "36px"
  container: "72rem"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.paper}"
    rounded: "{rounded.xl}"
    padding: "0 12px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "0 12px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.sheet-2}"
  chip-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.paper}"
    rounded: "{rounded.xl}"
    padding: "0 12px"
    height: "44px"
  chip-unselected:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "0 12px"
    height: "44px"
  input-search:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "0 44px 0 40px"
    height: "44px"
  panel:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.xl}"
  nav-tab-active:
    backgroundColor: "{colors.sheet-2}"
    textColor: "{colors.accent}"
    rounded: "{rounded.xl}"
    height: "52px"
  nav-tab:
    textColor: "{colors.ink-3}"
    rounded: "{rounded.xl}"
    height: "52px"
  placement-first:
    backgroundColor: "{colors.mark}"
    textColor: "{colors.paper}"
    rounded: "{rounded.lg}"
    size: "32px"
---

# Design System: Meta OPTCG

## Overview

**Creative North Star: "The Night Scoreboard"**

A dark navy scoreboard that sits beside OPlayTCG and ChinoizeCupStats as a peer: same category convention, same finish. Convention is the commitment. The ground is a near-black night navy with two faint radial glows fixed to the viewport; everything readable lives on rounded navy sheets with a soft 1px border. Numbers are the heroes: share of top cut, Top 8, conversion, each set in Mona Sans expanded at 800 weight with tabular figures, so the eye lands on the figure first and the label second.

The system is phone-first and dense on purpose. A ranking row is about 80px tall and carries rank, leader art, name, colour dots, a leader-colour bar, a code/T8/conversion line and the headline percentage, so six or more leaders fit in one 390x844 viewport. Colour is spent sparingly: cyan marks what is active or tappable, gold marks first place, and the six One Piece card colours appear only as data (dots, bars, thumbnails, deck charts). There is no ornament layer; depth comes from tone, not shadow.

**Key Characteristics:**
- Night navy ground with fixed radial glows; navy sheets with 1px line borders and 12px corners.
- Mona Sans variable throughout: expanded 800 for headings and figures, regular 400 for body.
- Cyan for active state and links, gold for first place, game colours only as data.
- Rounded ranking bars use a continuous gradient between a leader's two colours, or a solid fill for one colour.
- Card art as the imagery: face-cropped leader thumbnails and full card tiles in deck grids.
- Bottom tab bar on phones, inline pill nav on desktop; every control at least 44px tall.

## Colors

A cold, low-chroma navy ramp carrying one cyan voice and one gold signal, with the game's six colours reserved for data.

### Primary
- **Signal Cyan** (accent): active chips and toggles (filled, with paper text), the active bottom tab label, links and "more" links, the edition code in page titles, the wordmark's "OPTCG", the cost-curve bars (at 80%), count badges in deck grids (15% fill), text selection and the focus ring.

### Secondary
- **Podium Gold** (mark): first place only. The rank numeral of the #1 ranking row, the filled 32px placement square for 1st, the trophy icon beside a tournament winner, the outline around the leader card in a deck grid, and the star inside an active favourite button.

### Neutral
- **Night Navy** (paper): page ground, the translucent header and tab bar (85-90% opacity with backdrop blur), text on cyan and gold fills, quantity badges on card tiles (90%).
- **Deep Sheet** (sheet): panels, tournament rows, date badges, inputs, the edition select, unselected chips and secondary buttons.
- **Raised Sheet** (sheet-2): hover on rows and secondary buttons, the active nav pill, image placeholders, loading skeleton bars.
- **Hairline Navy** (line): every border and divider: panel outlines, row dividers, table rules, deck-group rules, the header and tab-bar edge, the scrollbar thumb.
- **Frost** (ink): primary text, headings, figures.
- **Mist** (ink-2): secondary text, data lines under titles, meta prose, footer.
- **Slate** (ink-3): tertiary text: card codes, unit labels under figures, table headers, inactive nav, placeholders, "amostra pequena" and "sem base".
- Neutral white overlays on the ground: 6% for meter tracks, 8% and 14% for the small and large official-event tags.

### Tertiary: game colours (data only)
- **Red, Green, Blue, Purple, Black, Yellow** (game-*): a leader's card colours, used in colour dots, ranking bars, thumbnail fallbacks and the deck colour chart. Their source of truth is `COLOR_HEX` in `site/src/data.js`. Unknown colour falls back to a neutral slate.

### Named Rules
**The One Voice Rule.** Cyan is the only interactive colour. If it is cyan it is active, selected or tappable; nothing decorative is cyan.

**The Podium Rule.** Gold means first place and nothing else. Second place and below stay in ink or slate.

**The Colours Are Data Rule.** The six game colours appear only when they describe a leader or a deck. They never tint chrome, buttons or backgrounds.

## Typography

**Display Font:** Mona Sans Variable, expanded (width 112%), self-hosted via Fontsource (with ui-sans-serif, system-ui)
**Body Font:** Mona Sans Variable, normal width
**Label Font:** Mona Sans Variable, bold, small caps-style uppercase

**Character:** One variable family doing two jobs: stretched and heavy for anything you scan for (titles, ranks, percentages, counts), plain and quiet for everything you read. The width axis is the display device, so the face stays the same while the voice changes.

### Hierarchy
- **Display** (800, 2.4rem, 1.05, expanded): the dashboard's "Meta agora OP18" heading. Other page titles step down slightly (2.1-2.2rem; 1.9rem for long tournament names).
- **Title** (800, 1.25rem, expanded): section headings ("Mais jogados", "Torneios recentes"), with an optional slate aside on the baseline.
- **Figure** (800, 1.5-1.7rem, expanded, tabular): the headline number at the right of a ranking row, stat figures, ranks (1.5rem), date-badge day, placement numerals and card quantities (smaller, same voice).
- **Body** (400, 1rem, 1.5): default text; meta prose sets at 0.95rem, relaxed leading, `max-width: 65ch`, in Mist.
- **Body small** (400, 0.875rem): data lines under titles, chip and button labels (bold), table cells.
- **Label** (700, 0.75rem, 0.08em tracking, uppercase): column headers in the leaders table and group rules inside deck grids and consensus lists ("Personagens", "Eventos"). Captions and unit labels use the same 0.75rem size without uppercase, in Slate.

### Named Rules
**The Figure First Rule.** Every number a player scans for is set in the expanded display voice with tabular figures; its label sits beneath or beside it in 0.75rem Slate.

**The 12px Floor Rule.** No text below 0.75rem (12px), anywhere, including badges and chart axes.

## Layout

Single column at phone width (390px reference), 16px side gutter, content capped at 72rem and centred. The dashboard splits into a 3fr / 2fr two-column grid at 1024px with a 40px gap: ranking on the left, latest tournament, most-played and recent tournaments on the right. Sections are separated by 36px, with headings 12px above their content. Panels hold rows divided by hairlines rather than gaps; standalone cards (tournament rows) stack with 8px gaps.

Main content reserves 112px at the bottom on phones for the fixed tab bar (64px on desktop). Horizontal chip rows scroll edge to edge by bleeding through the gutter. The leaders page is a card list on phones and a sortable table at 768px and up. Deck grids run 4 columns on phones, 6 at 640px, 8 at 1024px.

Scroll position is remembered per route: going back restores the place, following a link starts at the top. Filters and sort live in the URL hash so a shared link reproduces the view.

## Elevation & Depth

Flat. No box shadows exist in the system. Depth is tonal: night navy ground, then Deep Sheet surfaces, then Raised Sheet for hover and active, each step outlined by the 1px Hairline Navy border. The only atmospheric depth is the pair of fixed radial glows on the body (deep blue at 27-33% opacity, top left and top right) and the backdrop blur on the translucent header and tab bar.

### Named Rules
**The Tone Not Shadow Rule.** A surface rises by moving one step up the navy ramp, never by casting a shadow.

## Shapes

Soft, consistent rounding: 12px on everything you touch or read inside (panels, tournament cards, buttons, chips, inputs, the edition select, nav tabs, date badges); 8px on art and small squares (leader thumbnails, card tiles, placement squares, desktop nav pills, sort buttons); 6px on tags and count badges; fully round for meters and colour dots. Card tiles keep the real card aspect ratio (600:838). Borders are always 1px Hairline Navy; the only heavier stroke is the 3px gold outline on the leader card in a deck grid.

Icons are hand-drawn inline SVG on a 24x24 grid, 2px round-capped stroke, set at 16 or 20px.

## Components

### Buttons
Quiet navy blocks that turn cyan when they are on.
- **Shape:** gently rounded (12px), 44px minimum height, 12px horizontal padding, bold 0.875rem label.
- **Secondary (default):** Deep Sheet fill, 1px line border, Frost text; hover moves to Raised Sheet.
- **Primary / on state:** Signal Cyan fill with Night Navy text. Used for the on state of toggles ("Ver lista" open, favourite on, active sort), not as a decorative call to action.
- **Text links:** cyan, semibold, underline on hover; "more" links carry a chevron and a 44px hit area.
- **State changes are instant.** No transitions except the chevron rotation on disclosures.

### Chips
- **Style:** the button shape used as a segmented choice in a horizontally scrolling row ("Todos os torneios / Só oficiais", event-type filters), with `aria-pressed`.
- **State:** selected is cyan fill with navy text; unselected is Deep Sheet with Frost text and a Raised Sheet hover.

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** Deep Sheet; rows inside hover to Raised Sheet.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** 1px Hairline Navy; rows inside a panel are separated by hairline dividers.
- **Internal Padding:** 10-12px for rows, 12px for tournament cards, 20px x 32px for empty states.

### Inputs / Fields
- **Style:** 44px tall, Deep Sheet fill, 1px line border, 12px corners, 1rem text (prevents phone zoom), Slate placeholder, leading search icon in Mist and a 44px clear button.
- **Focus:** the global focus ring: 2px Signal Cyan outline, 2px offset, on every focusable element.

### Navigation
- **Header:** sticky, 56px, Night Navy at 85% with backdrop blur and a bottom hairline. Wordmark "Meta OPTCG" in the display voice (1.65rem) with "OPTCG" in cyan; edition select on the right (44px, 12px corners, chevron).
- **Desktop:** inline section pills (44px, 8px corners): active is Raised Sheet with Frost text, inactive is Slate with Frost on hover.
- **Phone:** fixed bottom tab bar, three equal tabs (Meta / Torneios / Líderes), 52px tall, icon over 0.75rem bold label, safe-area padding; the active tab is a Raised Sheet pill with cyan icon and label, inactive tabs are Slate.

### Ranking Row (signature)
The core unit of the system. Rank numeral (display, 1.5rem; gold for #1), 44px leader thumbnail, then a stack of colour dots + bold name, the card code, a 0.75rem data line (T8 and conversion values bold in Frost), and a 10px leader-colour meter. The headline figure (1.7rem display) and its Slate unit label sit right-aligned. The whole row is one link with a Raised Sheet hover.

### Leader-Colour Meter (signature)
A fully rounded bar on a 6% white track. Width is the value divided by the relevant total, clamped to 0–100% without a minimum. Fill is the leader's single colour, or a continuous gradient from the first to the second. Used in the ranking (10px), most-played list (8px) and tournament breakdowns; other charts keep their own scales.

### Leader Thumbnail and Card Tile
Chart thumbnails use the local 44px square when available, otherwise the Egman card image, and then the leader's split-colour square if the image fails. Other thumbnails crop the leader card toward the face (`object-position: 50% 22%`). Both have 8px corners, a 1px line border and Raised Sheet behind. Card tiles show the full card at its true ratio, a Night Navy quantity badge in the bottom-right corner (8px top-left radius), and the card name and code as text until the image loads.

### Placement and Date Badges
Placement is a 32px square numeral: gold fill with navy numeral for 1st, Frost for 2nd-4th, Slate below. Date badges are 44x48px Deep Sheet tiles with a Slate month above a display-voice day.

### Disclosure ("Como ler os números")
A Deep Sheet panel with a 44px bold summary row and a rotating chevron; opens to a definition list (bold terms, Mist definitions) above a hairline.

## Do's and Don'ts

### Do:
- **Do** keep the night navy ramp (paper, sheet, sheet-2) and 1px line borders as the only surface vocabulary.
- **Do** reserve Signal Cyan for active, selected and tappable things, and Podium Gold for first place.
- **Do** set every scanned number in the expanded 800 display voice with tabular figures.
- **Do** blend two-colour leader meters continuously; keep the hard split for thumbnail fallbacks.
- **Do** give every control a 44px minimum target and keep text at 12px or above.
- **Do** use local square art in leader charts and card art elsewhere, with the split-colour square as the thumbnail fallback.
- **Do** keep icons as inline 24x24 SVG with a 2px round stroke.

### Don't:
- **Don't** add box shadows; raise a surface by one tonal step instead.
- **Don't** blend leader colours into gradients, or use game colours for chrome.
- **Don't** use cyan or gold decoratively, or gold for anything but first place.
- **Don't** load fonts or assets from a CDN; the site must work offline at the venue.
- **Don't** put uppercase tracked labels above headings as kickers; the uppercase label belongs only to table headers and in-grid group rules.
