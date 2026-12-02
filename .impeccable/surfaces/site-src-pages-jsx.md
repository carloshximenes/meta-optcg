---
version: 1
slug: "site-src-pages-jsx"
primary_target: "site/src/pages.jsx"
related_targets: ["site/src/App.jsx","site/src/ui.jsx"]
---

# Surface brief: Meta OPTCG site (all routes)

Scope: the whole site (Dashboard/Meta, Torneios, Torneio, Líderes, Líder). Mode: Operate. Mobile first (390px reference), desktop 1280px second.
Audience/job: team players at a regional venue between rounds, on a phone, plus the wider community; job = see what is topping, then open a leader's best lists in few taps.
Constraints: offline-safe assets (self-hosted fonts, no CDN), AA contrast, min 12px text, 44px targets, pt-BR copy, honest numbers with base shown.
Unresolved: data freshness wording once scheduled sync is confirmed; favorites storage (localStorage, per device).

## Direction contract

THESIS: The meta reads like a weekly shōnen manga issue's ranking page: who is on top this week, inked plainly. Refuses the dark esports stats dashboard with glowing accents and card grids.

OWN-WORLD: Bright newsprint-white ground (#fafaf7), ink black (#121212) text and 2px ink panel rules, a Jump-red (#d4001c) shell band (header + active nav), the six game colours only as data. Type: Archivo variable, condensed 800 for headings and numbers, normal width for body, tabular figures. Signature move: screentone meters, every share/conversion bar filled with halftone dots in the leader's card colour inside an ink outline. No shadows, no gradients, no rounded cards beyond 2px.

STORY: The player opens the site and immediately sees the ranking of leaders topping this edition with share, Top 8 count and conversion, with the data date and sample. They tap a leader, see its consensus list and decks by placement, and come back to the same place.

FIRST VIEWPORT: Red band header (wordmark left, edition select right, 52px). Under it a "Meta agora" strip: last update date, tournaments and decks counted. Then a numbered ranking list, rows ~64px: rank numeral (condensed 800), leader thumb, name + colour dots, share % right, screentone meter below the name with Top 8 count. At least 5 rows visible at 390x844. Bottom nav (Meta / Torneios / Líderes) fixed, red underline on active. Primary action: tapping a row opens the leader.

FORM: Shōnen manga print, candidate 4 of 7 on my ordered list. seed:b4e83bb5fa7b5534

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
