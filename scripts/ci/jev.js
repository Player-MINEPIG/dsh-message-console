import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';

// The compatible Jev lives in a monorepo. Extract only that package.
const revision = '464289931ee83c32197a5a22188de6df523c34a4';
const target = resolve('.local/ci/jev');
mkdirSync(target, { recursive: true });
const archive = join(mkdtempSync('.local/ci/jev-source-'), 'source.tgz');
execFileSync('curl', ['-fsSL', '--retry', '3', '-o', archive,
  'https://codeload.github.com/Player-MINEPIG/dsh-orchestration/tar.gz/' + revision]);
if (createHash('sha256').update(readFileSync(archive)).digest('hex') !== '1ac48c8cfd72320c4cb5fda9838538d2be5d0a8a11c2534ae48a8110d49d60e6') {
  throw new Error('Unexpected Jev source archive');
}
execFileSync('tar', ['-xzf', archive, '-C', target, '--strip-components=3', 'dsh-orchestration-' + revision + '/packages/jev']);
