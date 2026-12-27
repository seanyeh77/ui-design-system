// Keeps the repository small: what is committed once stays in the history of every clone, also after it is deleted.
// Fails for a big file, a packed archive or a folder of generated files in git. Run by pnpm lint.
import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';

const MAX_KB = 500;
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  .split('\0')
  .filter((f) => f && existsSync(f));

const problems: string[] = [];
for (const f of files) {
  const kb = Math.ceil(statSync(f).size / 1024);
  if (/^tests\/visual\/baseline\//.test(f)) problems.push(`${f}: baselines are not committed, see scripts/visual-baselines.sh`);
  else if (/\.(tgz|tar|gz|zip|mp4|webm)$/.test(f)) problems.push(`${f}: a packed or generated file, keep it out of git`);
  else if (kb > MAX_KB) problems.push(`${f}: ${kb} KB, at most ${MAX_KB} KB`);
}

if (problems.length > 0) {
  console.error(`Not in git, it would stay in the history for good:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`${files.length} files in git, none over ${MAX_KB} KB.`);
