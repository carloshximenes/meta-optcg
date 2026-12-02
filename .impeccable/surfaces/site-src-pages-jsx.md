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

THESIS: A phone-first meta tracker that sits beside OPlayTCG and ChinoizeCupStats at their finish level: who is topping, in one scan, then the lists. Refuses ornament and novelty skins; convention is the commitment.

OWN-WORLD: Night navy ground (#050b16) with faint radial glows, surfaces #0c1a2d / #11233a with 1px #1e2f47 borders and 12px radius, text #f3f6fa / #c5cdd8 / #97a3b4, cyan accent #5ccbf2 for active state and links, gold #f2c14e for 1st place, game colours as data. Mona Sans variable: expanded 800 for headings and figures, regular for body. Signature: rounded ranking bars split in the leader's colours, with card art thumbnails.

STORY: The player opens the site and sees the ranking of leaders topping the edition (share of top cut spots, Top 8, conversion with its base), filters to official events if wanted, taps a leader, opens its best lists by placement, favourites it, and comes back to the same place.

FIRST VIEWPORT: Translucent navy header (wordmark, edition select). "Meta agora OP18" heading, data line with tournaments, top cut spots and last check. Segmented "Todos os torneios / Só oficiais". Ranking panel with rows ~80px: rank, thumb, name + colour dots, split-colour bar, code/T8/conversion line, share % right. Six or more rows at 390x844. Bottom tab bar Meta / Torneios / Líderes with active pill.

FORM: seed: none (pinned) — world pinned by the user: "Use esses 2 sites como referencias de design system: https://chinoizecupstats.com/ https://oplaytcg.com/en". First surface pinned by confirmed answers: "Celular primeiro", PRODUCT.md top priority "Ver o que está topando", and "Tudo" (address every critique finding, including F2's "Meta agora" first screen).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
