import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { matchesFormat } from '../src/store.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
// Sem isso, no Actions o sync dos testes escreveria no resumo da execução.
const QUIET = { GITHUB_OUTPUT: '', GITHUB_STEP_SUMMARY: '' };

function runSync(env) {
  const data = mkdtempSync(join(tmpdir(), 'data-'));
  const out = mkdtempSync(join(tmpdir(), 'out-'));
  execFileSync(process.execPath, ['--no-warnings', 'src/sync.mjs'], {
    cwd: ROOT,
    env: { ...process.env, ...QUIET, MOCK_DIR: 'test/fixtures', SKIP_IMAGES: '1', DATA_DIR: data, OUT_DIR: out, ...env },
    stdio: 'pipe',
  });
  return { data, out };
}

test('matchesFormat compara a edição sem diferenciar maiúsculas e espaços', () => {
  assert.ok(matchesFormat({ format: 'OP18' }, 'op18'));
  assert.ok(matchesFormat({ format: ' OP18 ' }, 'OP18'));
  assert.ok(!matchesFormat({ format: 'ENG OP18' }, 'OP18'));
  assert.ok(!matchesFormat({ format: 'OP17' }, 'OP18'));
});

test('sync guarda só a edição configurada, na pasta dela', () => {
  const { data } = runSync({ FORMAT: 'OP18' });
  assert.deepEqual(readdirSync(data).sort(), ['OP18', 'cards.json']);
  assert.deepEqual(readdirSync(join(data, 'OP18', 'tournaments')).sort(), ['t-alicante.json', 't-chinoize-142.json', 't-total.json']);
  assert.ok(existsSync(join(data, 'OP18', 'meta.sqlite')));
  const stats = JSON.parse(readFileSync(join(data, 'OP18', 'stats.json'), 'utf8'));
  assert.equal(stats.format, 'OP18');
  assert.equal(stats.leaders[0].leader, 'OP09-042');
});

test('FORMAT escolhe outra edição', () => {
  const { data } = runSync({ FORMAT: 'op17' });
  assert.deepEqual(readdirSync(data).sort(), ['OP17', 'cards.json']);
  assert.deepEqual(readdirSync(join(data, 'OP17', 'tournaments')), ['t-old.json']);
});

test('sync apaga o formato antigo (todas as edições misturadas)', () => {
  const data = mkdtempSync(join(tmpdir(), 'data-'));
  mkdirSync(join(data, 'tournaments'));
  writeFileSync(join(data, 'tournaments', 'x.json'), '{}');
  writeFileSync(join(data, 'meta.sqlite'), '');
  mkdirSync(join(data, 'stats'));
  execFileSync(process.execPath, ['--no-warnings', 'src/sync.mjs'], {
    cwd: ROOT,
    env: { ...process.env, ...QUIET, MOCK_DIR: 'test/fixtures', SKIP_IMAGES: '1', DATA_DIR: data, OUT_DIR: mkdtempSync(join(tmpdir(), 'out-')), FORMAT: 'OP18' },
    stdio: 'pipe',
  });
  assert.deepEqual(readdirSync(data).sort(), ['OP18', 'cards.json']);
});

test('sem edição informada, falha sem criar nem apagar dados', () => {
  const data = mkdtempSync(join(tmpdir(), 'data-'));
  mkdirSync(join(data, 'tournaments'));
  let erro;
  try {
    execFileSync(process.execPath, ['--no-warnings', 'src/sync.mjs'], {
      cwd: ROOT,
      env: { ...process.env, ...QUIET, MOCK_DIR: 'test/fixtures', SKIP_IMAGES: '1', DATA_DIR: data, OUT_DIR: mkdtempSync(join(tmpdir(), 'out-')), FORMAT: '  ' },
      stdio: 'pipe',
    });
  } catch (e) {
    erro = e;
  }
  assert.equal(erro?.status, 1);
  assert.match(String(erro.stdout), /Informe a edição/);
  assert.deepEqual(readdirSync(data), ['tournaments']);
});
