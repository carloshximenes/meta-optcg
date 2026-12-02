import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLeader, parseDeckUrl } from '../src/normalize.mjs';

test('normalizeLeader limpa os formatos sujos do site', () => {
  assert.equal(normalizeLeader('OP09-81'), 'OP09-081');
  assert.equal(normalizeLeader('OP09-042'), 'OP09-042');
  assert.equal(normalizeLeader('OP11-041 Nami'), 'OP11-041');
  assert.equal(normalizeLeader('OP13-001 '), 'OP13-001');
  assert.equal(normalizeLeader('op13-001'), 'OP13-001');
  assert.equal(normalizeLeader('P-117 Nami'), 'P-117');
  assert.equal(normalizeLeader('Vinsmoke Reiju'), 'Vinsmoke Reiju');
  assert.equal(normalizeLeader('Other'), null);
  assert.equal(normalizeLeader('  '), null);
  assert.equal(normalizeLeader(null), null);
});

const URL_2O =
  'https://deckbuilder.egmanevents.com/?deck=OP11-040:1,EB05-028:2,P-107:4,OP18-046:3,EB01-061:4,OP16-056:4,OP11-054:3,OP13-043:4,OP07-064:2,OP06-119:4,ST18-001:4,OP17-074:4,OP11-080:4,OP09-078:4,OP08-076:2,OP15-078:2&type=optcg';

test('parseDeckUrl lê o parâmetro deck', () => {
  const deck = parseDeckUrl(URL_2O);
  assert.equal(deck.length, 16);
  assert.deepEqual(deck[0], { code: 'OP11-040', qty: 1 });
  assert.equal(deck.reduce((s, c) => s + c.qty, 0), 51);
});

test('parseDeckUrl aguenta entradas inválidas', () => {
  assert.deepEqual(parseDeckUrl(null), []);
  assert.deepEqual(parseDeckUrl('não é url'), []);
  assert.deepEqual(parseDeckUrl('https://x.com/?type=optcg'), []);
});
