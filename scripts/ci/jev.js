import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';

// The compatible Jev lives in a monorepo. Extract only that package.
const revision = '85c74b6e96bc170418a8f8ade891088084c9bfb7';
const target = resolve('.local/ci/jev');
mkdirSync(target, { recursive: true });
const archive = join(mkdtempSync('.local/ci/jev-source-'), 'source.tgz');
execFileSync('curl', ['-fsSL', '--retry', '3', '-o', archive,
  'https://codeload.github.com/Player-MINEPIG/dsh-orchestration/tar.gz/' + revision]);
if (createHash('sha256').update(readFileSync(archive)).digest('hex') !== '1c82c3cb9c8f43ad5af032797b06a9286be54cd613446e0a2827d2e7e5adc38d') {
  throw new Error('Unexpected Jev source archive');
}
execFileSync('tar', ['-xzf', archive, '-C', target, '--strip-components=3', 'dsh-orchestration-' + revision + '/packages/jev']);
