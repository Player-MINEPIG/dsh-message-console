import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';

// The compatible Jev lives in a monorepo. Extract only that package.
const revision = 'bd030635e3b6447e48c8743d69a3a1cfa4f15ff5';
const target = resolve('.local/ci/jev');
mkdirSync(target, { recursive: true });
const archive = join(mkdtempSync('.local/ci/jev-source-'), 'source.tgz');
execFileSync('curl', ['-fsSL', '--retry', '3', '-o', archive,
  'https://codeload.github.com/Player-MINEPIG/dsh-orchestration/tar.gz/' + revision]);
if (createHash('sha256').update(readFileSync(archive)).digest('hex') !== '8971be0c999433062eff830235614c071565e85abce277942a24229cccbb1ce9') {
  throw new Error('Unexpected Jev source archive');
}
execFileSync('tar', ['-xzf', archive, '-C', target, '--strip-components=3', 'dsh-orchestration-' + revision + '/packages/jev']);
