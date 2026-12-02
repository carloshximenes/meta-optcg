// HTML das imagens enviadas ao grupo. Funções puras: recebem dados, devolvem HTML.
import { normalizeLeader, parseDeckUrl, deckUrlOf } from '../normalize.mjs';
import { CARD_IMAGE_BASE } from '../fetch.mjs';

const COLORS = { Red: '#e5484d', Green: '#30a46c', Blue: '#3e63dd', Purple: '#8e4ec6', Black: '#8b8d98', Yellow: '#f5d90a' };
const WIDTH = 1080;

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const dateBR = (iso) => (iso ? iso.split('-').reverse().join('/') : '');

const EVENT_PT = {
  'Large Official Event': 'Oficial grande',
  'Small Official Event': 'Oficial pequeno',
  'Unofficial Event': 'Não oficial',
};

function leaderInfo(rawType, byCode) {
  const code = normalizeLeader(rawType);
  const card = code ? byCode[code] : null;
  const colors = (card?.color ?? []).map((c) => COLORS[c] ?? '#666');
  return { code, name: card?.name ?? code ?? 'Desconhecido', colors: colors.length ? colors : ['#666'] };
}

const swatch = (colors) =>
  colors.length > 1 ? `linear-gradient(90deg, ${colors.join(', ')})` : colors[0];

const cardImage = (code, byCode) => CARD_IMAGE_BASE + (byCode[code]?._defaultImagePath ?? `${code}.webp`);

/** Resultados do Top 8 em ordem. */
export function top8Of(t) {
  return (t.tournament_results ?? [])
    .filter((r) => r.placement <= 8)
    .sort((a, b) => (a.result_order ?? a.placement) - (b.result_order ?? b.placement));
}

const BASE_CSS = `
* { box-sizing: border-box; margin: 0; padding: 0; }
body { width: ${WIDTH}px; background: #16171b; color: #ececf1; font-family: 'Inter', 'Segoe UI', 'DejaVu Sans', Arial, sans-serif; padding: 48px; }
h1 { font-size: 52px; font-weight: 800; letter-spacing: -0.5px; }
h2 { font-size: 30px; font-weight: 700; margin: 44px 0 18px; display: flex; justify-content: space-between; align-items: baseline; }
h2 small { font-size: 22px; font-weight: 400; color: #9b9ca6; }
.meta { margin-top: 12px; font-size: 26px; color: #b4b5bf; }
.tag { display: inline-block; margin-top: 16px; padding: 6px 16px; border-radius: 8px; background: #23324d; color: #9fc0ff; font-size: 22px; font-weight: 600; }
.bar { display: grid; grid-template-columns: 330px 1fr 130px; align-items: center; gap: 18px; margin: 12px 0; font-size: 25px; }
.bar .name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bar .code { color: #8d8e99; font-size: 18px; margin-right: 8px; }
.track { height: 30px; background: #24252c; border-radius: 6px; overflow: hidden; }
.fill { height: 100%; border-radius: 6px; }
.val { text-align: right; color: #d0d1d9; font-variant-numeric: tabular-nums; }
table { width: 100%; border-collapse: collapse; font-size: 26px; }
td { padding: 16px 10px; border-bottom: 1px solid #2a2b33; }
td.pos { width: 70px; font-weight: 800; color: #ffd166; text-align: center; }
td.leader { color: #c9cad3; }
.dot { display: inline-block; width: 18px; height: 18px; border-radius: 50%; margin-right: 10px; vertical-align: -2px; }
.foot { margin-top: 36px; font-size: 18px; color: #6f707a; }
`;

function barsHtml(rows, total, byCode) {
  const max = Math.max(...rows.map((r) => r.count), 1);
  return rows
    .map((r) => {
      const info = r.raw === null ? { code: '', name: 'Outros', colors: ['#555'] } : leaderInfo(r.raw, byCode);
      const pct = total ? Math.round((r.count / total) * 100) : 0;
      return `<div class="bar"><div class="name">${info.code ? `<span class="code">${esc(info.code)}</span>` : ''}${esc(info.name)}</div>
<div class="track"><div class="fill" style="width:${(r.count / max) * 100}%;background:${swatch(info.colors)}"></div></div>
<div class="val">${r.count} (${pct}%)</div></div>`;
    })
    .join('\n');
}

/** Agrupa contagens por líder normalizado; o que passar de `limit` vira "Outros". */
function groupCounts(entries, limit) {
  const m = new Map();
  let outros = 0;
  for (const { raw, count } of entries) {
    const code = normalizeLeader(raw);
    if (!code) {
      outros += count;
      continue;
    }
    const cur = m.get(code) ?? { raw: code, count: 0 };
    cur.count += count;
    m.set(code, cur);
  }
  const sorted = [...m.values()].sort((a, b) => b.count - a.count);
  const top = sorted.slice(0, limit);
  outros += sorted.slice(limit).reduce((s, r) => s + r.count, 0);
  if (outros) top.push({ raw: null, count: outros });
  return top;
}

export function summaryHtml(t, byCode) {
  const results = t.tournament_results ?? [];
  const topCut = groupCounts(results.map((r) => ({ raw: r.deck_type, count: 1 })), 8);
  const breakdown = groupCounts((t.leader_breakdown ?? []).map((l) => ({ raw: l.deck_type, count: Number(l.count) || 0 })), 8);
  const registrados = breakdown.reduce((s, r) => s + r.count, 0);
  const meta = [dateBR(t.start_date), t.format, t.player_count ? `${t.player_count} jogadores` : null, t.rounds ? `${t.rounds} rodadas` : null]
    .filter(Boolean)
    .join(' · ');

  const top8Rows = top8Of(t)
    .map((r) => {
      const info = leaderInfo(r.deck_type, byCode);
      return `<tr><td class="pos">${r.placement}</td><td>${esc(r.player_name)}</td>
<td class="leader"><span class="dot" style="background:${swatch(info.colors)}"></span>${esc(info.name)} <span style="color:#7d7e88;font-size:20px">${esc(info.code ?? '')}</span></td></tr>`;
    })
    .join('\n');

  const parcial = t.player_count && registrados < t.player_count * 0.9
    ? `<small>${registrados} de ${t.player_count} registrados</small>`
    : `<small>${registrados} jogadores</small>`;

  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_CSS}</style></head><body>
<h1>${esc(t.tournament_name)}</h1>
<div class="meta">${esc(meta)}</div>
${t.event_type && EVENT_PT[t.event_type] ? `<div class="tag">${EVENT_PT[t.event_type]}</div>` : ''}
<h2>Top cut <small>${results.length} jogadores</small></h2>
${barsHtml(topCut, results.length, byCode)}
${breakdown.length ? `<h2>Líderes jogados ${parcial}</h2>\n${barsHtml(breakdown, registrados, byCode)}` : ''}
<h2>Top 8</h2>
<table>${top8Rows}</table>
<div class="foot">Fonte: Egman Deck Builder · deckbuilder.egmanevents.com</div>
</body></html>`;
}

const DECK_CSS = `
.deck { margin-top: 40px; padding-top: 28px; border-top: 2px solid #2a2b33; }
.deck:first-of-type { margin-top: 28px; }
.head { display: flex; align-items: center; gap: 18px; font-size: 30px; font-weight: 700; margin-bottom: 18px; }
.head .pos { color: #ffd166; font-size: 36px; font-weight: 800; min-width: 60px; }
.head .leader { color: #b4b5bf; font-weight: 500; font-size: 26px; }
.grid { display: grid; grid-template-columns: repeat(8, 1fr); gap: 10px; }
.card { position: relative; aspect-ratio: 600 / 838; background: #24252c; border-radius: 8px; overflow: hidden; }
.card img { width: 100%; height: 100%; object-fit: cover; display: block; }
.card .alt { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 16px; color: #8d8e99; text-align: center; padding: 4px; }
.card.leader-card { outline: 3px solid #ffd166; }
.qty { position: absolute; right: 6px; bottom: 6px; min-width: 36px; height: 36px; padding: 0 8px; border-radius: 18px; background: rgba(0,0,0,.85); color: #fff; font-size: 22px; font-weight: 800; display: flex; align-items: center; justify-content: center; border: 2px solid #ffd166; }
.missing { color: #8d8e99; font-size: 24px; font-style: italic; }
`;

export function decksHtml(t, results, byCode) {
  const blocks = results
    .map((r) => {
      const info = leaderInfo(r.deck_type, byCode);
      const deck = parseDeckUrl(deckUrlOf(r));
      const body = deck.length
        ? `<div class="grid">${deck
            .map((c) => {
              const isLeader = normalizeLeader(c.code) === info.code;
              return `<div class="card${isLeader ? ' leader-card' : ''}"><div class="alt">${esc(c.code)}</div>
<img src="${esc(cardImage(c.code, byCode))}" onerror="this.remove()"><div class="qty">${c.qty}</div></div>`;
            })
            .join('')}</div>`
        : '<div class="missing">lista não publicada</div>';
      return `<div class="deck"><div class="head"><span class="pos">${r.placement}º</span><span>${esc(r.player_name)}</span>
<span class="leader">· ${esc(info.name)}</span></div>${body}</div>`;
    })
    .join('\n');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_CSS}${DECK_CSS}</style></head><body>
<h1 style="font-size:40px">${esc(t.tournament_name)}</h1>
<div class="meta">${esc(dateBR(t.start_date))} · decklists do Top 8</div>
${blocks}
</body></html>`;
}
