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

THESIS: A phone-first meta tracker with its own tournament-score-sheet identity: who is topping, in one scan, then the lists. Reference sites inform the finish, not the visual identity.

OWN-WORLD: Warm charcoal ground (#151514), graphite surfaces #222220 / #30302d with 1px #85857e borders, ink #f5f2e7 / #d3d5c6 / #b6bca9, warm orange #f2ac75 for active state and links, and #e7c77f for first place. Game colours remain data. Mona Sans variable uses expanded 800 for figures and regular for body. Ranking is a ruled score sheet with leader thumbnails and proportional bars.

STORY: The player opens the site and sees the ranking of leaders topping the edition (share of top cut spots, Top 8, conversion with its base), filters to official events if wanted, taps a leader, opens its best lists by placement, favourites it, and comes back to the same place.

FIRST VIEWPORT: Opaque charcoal header (wordmark, edition select). "Meta agora OP18" heading, data line with tournaments, top cut spots and last check. Segmented "Todos os torneios / Só oficiais". A graphite header identifies the ordered ranking and percentage column; each row contains rank, thumb, name + colour dots, code, T8/conversion, leader-colour bar and share. Bottom tabs mark the active page with an orange top rule.

FORM: Mesa de torneio — user-approved replacement identity. The reference sites are inspiration rather than visual templates. First surface remains mobile-first, with the ranking immediately visible.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
