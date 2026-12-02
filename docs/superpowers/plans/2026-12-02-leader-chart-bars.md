# Leader Chart Bars Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every leader bar show its share of the relevant total, distinguish dual-colour leaders with one continuous gradient, and identify leaders with their card art and code.

**Architecture:** Add pure helpers for proportional widths, metric bases, fill styles, and leader image URLs, then use them in the existing shared meter and leader rows. Update every leader-chart call site with an explicit denominator while leaving non-leader meters and card imagery unchanged.

**Tech Stack:** React 19, Vite 8, JavaScript ES modules, Node.js built-in test runner.

---

## Historical plan

The user subsequently supplied local square thumbnails and approved falling back to the existing Egman card image for missing or failed thumbnails. The Nova Era TLS gate and the original remote-image implementation below are superseded; consult the updated specification and actual implementation for the current behavior.

## File map

- Create `site/src/leader-bars.js` for pure chart and leader-image helpers.
- Create `test/leader-bars.test.mjs` for exact scale, base, fill, and URL behavior.
- Modify `site/src/ui.jsx` so `ToneMeter` uses the helper calculations and `LeaderThumb` can receive the leader CDN URL while retaining its current fallback.
- Modify `site/src/pages.jsx` to supply the right denominator and use a shared image/name/code identity in every leader chart.
- Modify `DESIGN.md` and `.impeccable/surfaces/site-src-pages-jsx.md` so the written design system no longer contradicts the approved gradient and total-based scale.

### Task 1: Add tested leader-bar helpers

**Files:**
- Create: `site/src/leader-bars.js`
- Create: `test/leader-bars.test.mjs`

- [ ] **Step 1: Verify the CDN execution gate**

Run the `curl` command in the Execution gate section. Expected: HTTPS success and `content-type: image/webp`. If it fails, do not continue to image implementation; return to the user for a valid source.

- [ ] **Step 2: Write focused failing tests**

Create `test/leader-bars.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  leaderBarFill,
  leaderBarWidth,
  leaderImageUrl,
  leaderMetricBase,
} from '../site/src/leader-bars.js';

test('leader bar width uses the full base without a minimum-width distortion', () => {
  assert.equal(leaderBarWidth(2, 8), 25);
  assert.equal(leaderBarWidth(1, 8), 12.5);
  assert.ok(Math.abs(leaderBarWidth(11, 81) - (11 / 81) * 100) < 1e-10);
  assert.equal(leaderBarWidth(1, 1000), 0.1);
});

test('leader bar width is zero for empty or non-positive inputs and caps at 100%', () => {
  assert.equal(leaderBarWidth(0, 8), 0);
  assert.equal(leaderBarWidth(1, 0), 0);
  assert.equal(leaderBarWidth(-1, 8), 0);
  assert.equal(leaderBarWidth(9, 8), 100);
});

test('metric bases sum the whole leader set and conversion uses a 100% base', () => {
  const leaders = [
    { topCut: 2, conversion: 0.25 },
    { topCut: 1, conversion: 0.1 },
    { topCut: null, conversion: null },
  ];
  assert.equal(leaderMetricBase(leaders, 'topCut'), 3);
  assert.equal(leaderMetricBase(leaders, 'conversion'), 1);
});

test('dual-colour leaders use a continuous gradient while single colours stay solid', () => {
  assert.equal(leaderBarFill(['#2fc47a']), '#2fc47a');
  assert.equal(leaderBarFill(['#2fc47a', '#aa7bfe']), 'linear-gradient(90deg, #2fc47a 0%, #aa7bfe 100%)');
  assert.equal(leaderBarFill([]), 'var(--color-ink-3)');
});

test('leader image URLs use the Nova Era square-card path and omit unknown leaders', () => {
  assert.equal(
    leaderImageUrl('OP17-039'),
    'https://cdn-novaera.lotusbr.com.br/images/leaders/squares/OP17-039.webp',
  );
  assert.equal(leaderImageUrl(null), null);
});
```

- [ ] **Step 3: Run the tests and confirm they fail**

Run: `node --test test/leader-bars.test.mjs`

Expected: FAIL because `site/src/leader-bars.js` does not exist yet.

- [ ] **Step 4: Implement the pure helpers**

Create `site/src/leader-bars.js`:

```js
const LEADER_IMAGE_BASE = 'https://cdn-novaera.lotusbr.com.br/images/leaders/squares/';

export function leaderImageUrl(code) {
  return code ? `${LEADER_IMAGE_BASE}${encodeURIComponent(code)}.webp` : null;
}

export function leaderBarWidth(value, base) {
  if (!Number.isFinite(value) || !Number.isFinite(base) || value <= 0 || base <= 0) return 0;
  return Math.min(100, (value / base) * 100);
}

export function leaderMetricBase(leaders, metric) {
  if (metric === 'conversion') return 1;
  return leaders.reduce((total, leader) => total + Math.max(0, leader[metric] ?? 0), 0);
}

export function leaderBarFill(colors) {
  const [first, second] = colors;
  if (!first) return 'var(--color-ink-3)';
  if (!second) return first;
  return `linear-gradient(90deg, ${first} 0%, ${second} 100%)`;
}
```

- [ ] **Step 5: Run the helper tests**

Run: `node --test test/leader-bars.test.mjs`

Expected: all five tests pass, including the exact 2/8, 1/8, 11/81 and 1/1000 widths.

- [ ] **Step 6: Commit the helper and tests**

```bash
git add site/src/leader-bars.js test/leader-bars.test.mjs
git commit -m "feat: add proportional leader bar helpers"
```

### Task 2: Use gradient fills and leader CDN thumbnails

**Files:**
- Modify: `site/src/ui.jsx`

- [ ] **Step 1: Route `ToneMeter` through the pure helpers**

Import `leaderBarFill` and `leaderBarWidth` from `./leader-bars.js`. Replace the existing 3% minimum calculation and split fill with:

```jsx
const w = leaderBarWidth(value, max);
const fill = leaderBarFill(colors);
```

Keep the existing track and rounded ends; render the fill with `width: \`${w}%\`` and `background: fill`. Do not change `splitFill`, which still supplies the existing thumbnail fallback.

- [ ] **Step 2: Allow leader rows to pass a CDN image source**

Extend `LeaderThumb` with an optional `src` prop, keeping all existing callers on the current `cardImage` source:

```jsx
export function LeaderThumb({ code, cards, src, size = 'h-10 w-10' }) {
  const [erro, setErro] = useState(false);
  const cs = leaderColors(code, cards);
  if (!code || erro) {
    return (
      <div className={`${size} shrink-0 rounded-lg border border-line`} style={{ background: splitFill(cs, '#2a3a52') }} />
    );
  }
  return (
    <img
      src={src ?? cardImage(code, cards)}
      alt=""
      loading="lazy"
      onError={() => setErro(true)}
      className={`${size} shrink-0 rounded-lg border border-line bg-sheet-2 object-cover object-[50%_22%]`}
    />
  );
}
```

- [ ] **Step 3: Build the site**

Run: `npm run build --prefix site`

Expected: Vite completes successfully. Review `git status` for generated-data changes and keep only intentional source changes.

- [ ] **Step 4: Commit the shared UI changes**

```bash
git add site/src/ui.jsx
git commit -m "feat: render continuous leader meter fills"
```

### Task 3: Apply bases and leader identity to every leader chart

**Files:**
- Modify: `site/src/pages.jsx`

- [ ] **Step 1: Add a shared identity for chart rows**

Import `leaderImageUrl` from `./leader-bars.js` and add a local `LeaderChartIdentity` component near `BreakdownBars`. Use `LeaderThumb` at 44×44, the leader name on the first text line, and the card code directly underneath. Keep the existing leader link for known codes; render “Outros” without a link or card code.

```jsx
function LeaderChartIdentity({ code, cards, edition }) {
  const label = (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <LeaderThumb code={code} cards={cards} src={leaderImageUrl(code)} size="h-11 w-11" />
      <span className="min-w-0">
        <span className="flex min-w-0 items-center gap-1.5">
          <ColorDots code={code} cards={cards} />
          <span className="truncate font-semibold">{leaderName(code, cards)}</span>
        </span>
        {code && <span className="block text-xs text-ink-3">{code}</span>}
      </span>
    </span>
  );
  return code ? (
    <Link to={`/${edition}/lider/${code}`} className="min-w-0 hover:underline">{label}</Link>
  ) : label;
}
```

- [ ] **Step 2: Update tournament breakdowns and “Mais jogados”**

In `BreakdownBars`, remove the maximum-row calculation and pass `max={total}` to `ToneMeter`; replace `LeaderLabel` with `LeaderChartIdentity`. Keep the visible count and percentage based on `r.count / total`.

In “Mais jogados”, replace `max={share.rows[0]?.share || 1}` with `max={1}` and use `LeaderChartIdentity` in a row layout that includes the 44×44 art and the code below the name.

- [ ] **Step 3: Update dashboard and sortable leader rankings**

For dashboard Top Cut rows and favorites, pass `meterMax={topTotal}` instead of `top[0]?.topCut`.

In the sortable leader page, calculate the base from the complete `ranked` collection before applying text search or favorite ordering:

```jsx
const meterMax = leaderMetricBase(ranked, sort);
```

Pass this base to every `LeaderRow`. Keep conversion at a base of `1`; for count metrics, `leaderMetricBase` sums that metric for all leaders in the edition. In `LeaderRow`, use the Nova Era URL for its `LeaderThumb`, move the card code directly under the name, and remove the duplicate code from the lower T8/conversion line.

- [ ] **Step 4: Build and verify all leader call sites**

Run: `npm run build --prefix site`

Expected: Vite completes successfully with no JSX or import errors. Confirm that every `ToneMeter` call in `pages.jsx` now receives a total or a 100% base, and that search/favorites do not recalculate the sortable page base.

- [ ] **Step 5: Commit the page changes**

```bash
git add site/src/pages.jsx
git commit -m "feat: scale leader charts to their total base"
```

### Task 4: Align design documentation and finish verification

**Files:**
- Modify: `DESIGN.md`
- Modify: `.impeccable/surfaces/site-src-pages-jsx.md`

- [ ] **Step 1: Update the documented meter rule**

Replace the rules that require a hard 50/50 split with the approved rule: a two-colour leader meter uses a continuous first-to-second-colour gradient; a single-colour leader stays solid; the bar width is the exact share of its explicit total base. Preserve hard colour splits only for thumbnail fallbacks.

- [ ] **Step 2: Run automated checks**

Run:

```bash
npm test
npm run build --prefix site
git diff --check
```

Expected: all Node tests pass, the Vite build succeeds, and `git diff --check` reports no whitespace errors.

- [ ] **Step 3: Run the required design detector**

Run:

```bash
node /Users/carlosximenes/.agents/skills/impeccable/scripts/detect.mjs --json site/src/pages.jsx site/src/ui.jsx site/src/leader-bars.js
```

Expected: the detector completes for the changed UI targets. Fix actionable findings within this feature before final visual review.

- [ ] **Step 4: Verify the rendered charts**

Run `npm run dev --prefix site`, then inspect the tournament detail and leader list at 390 px and 1280 px. Confirm: 2/8 fills 25%; 1/8 fills 12.5%; 11/81 fills about 13.6%; two-colour bars have no hard midpoint; names remain readable; code sits under the name; thumbnails load or use the existing fallback; empty/unknown rows do not show broken images. Check both the official-tournament filter and search/favorites without changing the base.

- [ ] **Step 5: Commit the design-system updates**

```bash
git add DESIGN.md .impeccable/surfaces/site-src-pages-jsx.md
git commit -m "docs: update leader chart meter rules"
```
