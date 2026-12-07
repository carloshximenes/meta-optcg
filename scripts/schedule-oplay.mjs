import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runOplayJob } from '../src/oplay-github.mjs';
import { requestOplayCollection } from '../src/oplay-service.mjs';
import { parseCollectedOplay } from '../src/oplay.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const output = join(root, 'data', 'oplay', 'latest.json');
const env = { ...process.env };
delete env.OPLAY_GITHUB_TOKEN;
const options = { cwd: root, env, stdio: 'inherit' };

async function main() {
  const result = await runOplayJob({
    token: process.env.OPLAY_GITHUB_TOKEN,
    collect: async () => {
      const received = await requestOplayCollection('http://collector:3000/collect');
      const content = JSON.stringify(parseCollectedOplay(received)) + '\n';
      writeFileSync(output, content);
      return content;
    },
    verify: async () => {
      execFileSync('npm', ['test'], options);
      execFileSync('npm', ['--prefix', 'site', 'run', 'data'], options);
    },
  });
  console.log(result.changed ? 'Retrato publicado no GitHub.' : 'Retrato sem alterações; nenhuma publicação necessária.');
}

main().catch((error) => {
  console.error(`Falha na rotina OPlay: ${error.message}`);
  process.exitCode = 1;
});
