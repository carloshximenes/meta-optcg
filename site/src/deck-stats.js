// Detalhes de uma decklist: curva de custo, cores, tipos e counter (sem contar o líder).

/**
 * @param {{code: string, qty: number}[]} deck
 * @param {string|null} leader código do líder (fica de fora das contas)
 * @param {Record<string, {category?: string, colors?: string[], cost?: number|null, counter?: number|null}>} cards
 */
export function deckStats(deck, leader, cards) {
  const curve = Array(11).fill(0);
  const colors = new Map();
  const types = {};
  const counter = { plus1000: 0, plus2000: 0, none: 0 };
  let total = 0;
  let unknown = 0;
  let costSum = 0;
  let costN = 0;

  for (const { code, qty } of deck) {
    if (code === leader) continue;
    total += qty;
    const c = cards?.[code];
    if (!c) {
      unknown += qty;
      continue;
    }
    if (Number.isFinite(c.cost)) {
      curve[Math.min(Math.max(c.cost, 0), 10)] += qty;
      costSum += c.cost * qty;
      costN += qty;
    }
    for (const color of c.colors ?? []) colors.set(color, (colors.get(color) ?? 0) + qty);
    if (c.category) types[c.category] = (types[c.category] ?? 0) + qty;
    if (c.counter >= 2000) counter.plus2000 += qty;
    else if (c.counter >= 1000) counter.plus1000 += qty;
    else counter.none += qty;
  }

  return {
    total,
    unknown,
    curve,
    avgCost: costN ? Math.round((costSum / costN) * 10) / 10 : null,
    colors: [...colors.entries()].map(([color, count]) => ({ color, count })).sort((a, b) => b.count - a.count),
    types,
    counter,
  };
}
