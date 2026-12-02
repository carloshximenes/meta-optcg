import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { buildDatabase } from '../src/db.mjs';

const ts = JSON.parse(readFileSync(new URL('./fixtures/tournaments.json', import.meta.url)));
const cards = JSON.parse(readFileSync(new URL('./fixtures/cards.json', import.meta.url)));

test('buildDatabase cria as tabelas a partir dos brutos', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'meta-')), 'meta.sqlite');
  buildDatabase(ts, cards, file);
  buildDatabase(ts, cards, file); // recriar não duplica
  const db = new DatabaseSync(file, { readOnly: true });
  assert.equal(db.prepare('SELECT count(*) n FROM tournaments').get().n, 4);
  assert.equal(db.prepare("SELECT sum(qty) n FROM deck_cards WHERE player='LilyKei'").get().n, 51);
  assert.equal(db.prepare("SELECT leader FROM results WHERE player='Canepis'").get().leader, 'OP09-042');
  assert.equal(db.prepare("SELECT name FROM leader_names WHERE leader='OP09-042'").get().name, 'Buggy');
  assert.equal(db.prepare("SELECT coverage FROM tournaments WHERE id='t-old'").get().coverage, 0);
  db.close();
});
