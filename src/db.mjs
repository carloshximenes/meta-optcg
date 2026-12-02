// Base SQLite reconstruída a partir dos JSON brutos (pode ser aberta em qualquer visualizador de SQLite).
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { normalizeLeader, parseDeckUrl, deckUrlOf } from './normalize.mjs';
import { coverage } from './stats.mjs';

const SCHEMA = `
CREATE TABLE tournaments (id TEXT PRIMARY KEY, name TEXT, date TEXT, format TEXT, event_type TEXT,
  players INTEGER, rounds INTEGER, source TEXT, coverage REAL);
CREATE TABLE leader_breakdown (tournament_id TEXT, leader TEXT, leader_raw TEXT, count INTEGER);
CREATE TABLE results (tournament_id TEXT, placement INTEGER, player TEXT, leader TEXT, leader_raw TEXT, deck_url TEXT);
CREATE TABLE deck_cards (tournament_id TEXT, placement INTEGER, player TEXT, code TEXT, qty INTEGER);
CREATE TABLE cards (code TEXT PRIMARY KEY, name TEXT, category TEXT, colors TEXT, image TEXT);
CREATE INDEX idx_results_leader ON results(leader);
CREATE INDEX idx_deck_cards_code ON deck_cards(code);
CREATE VIEW leader_names AS
  SELECT DISTINCT r.leader AS leader, COALESCE(c.name, r.leader) AS name
  FROM (SELECT leader FROM results UNION SELECT leader FROM leader_breakdown) r
  LEFT JOIN cards c ON c.code = r.leader WHERE r.leader IS NOT NULL;
`;

export function buildDatabase(tournaments, cards, file) {
  mkdirSync(dirname(file), { recursive: true });
  rmSync(file, { force: true });
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  const insT = db.prepare('INSERT INTO tournaments VALUES (?,?,?,?,?,?,?,?,?)');
  const insL = db.prepare('INSERT INTO leader_breakdown VALUES (?,?,?,?)');
  const insR = db.prepare('INSERT INTO results VALUES (?,?,?,?,?,?)');
  const insD = db.prepare('INSERT INTO deck_cards VALUES (?,?,?,?,?)');
  const insC = db.prepare('INSERT OR REPLACE INTO cards VALUES (?,?,?,?,?)');

  db.exec('BEGIN');
  for (const t of tournaments) {
    insT.run(t.id, t.tournament_name ?? null, t.start_date ?? null, t.format ?? null, t.event_type ?? null,
      t.player_count ?? null, t.rounds ?? null, t.source ?? null, coverage(t));
    for (const l of t.leader_breakdown ?? []) {
      insL.run(t.id, normalizeLeader(l.deck_type), l.deck_type ?? null, Number(l.count) || 0);
    }
    for (const r of t.tournament_results ?? []) {
      const url = deckUrlOf(r);
      insR.run(t.id, r.placement ?? null, r.player_name ?? null, normalizeLeader(r.deck_type), r.deck_type ?? null, url);
      for (const c of parseDeckUrl(url)) insD.run(t.id, r.placement ?? null, r.player_name ?? null, c.code, c.qty);
    }
  }
  for (const c of cards) {
    insC.run(c.card_code, c.name ?? null, c.category ?? null, (c.color ?? []).join('/'), c._defaultImagePath ?? null);
  }
  db.exec('COMMIT');
  db.close();
}
