#!/usr/bin/env node
// Handles a "play: <track>" issue: sets the now-playing track and rebuilds the README.
// Reads ISSUE_TITLE and ISSUE_USER from the environment; writes `track` to $GITHUB_OUTPUT
// (empty when the title names no known track).
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const tracks = JSON.parse(readFileSync(join(ROOT, 'data', 'tracks.json'), 'utf8'));

const title = process.env.ISSUE_TITLE ?? '';
const user = process.env.ISSUE_USER ?? '';
const wanted = /^\s*play:\s*(.+?)\s*$/i.exec(title)?.[1]?.toLowerCase() ?? '';
const track = tracks.find((t) => [t.name, t.label].filter(Boolean).some((n) => n.toLowerCase() === wanted));
// GitHub logins are letters, digits and single hyphens; anything else is not shown.
const by = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(user) ? user : null;

const output = (key, value) => {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
  else console.log(`${key}=${value}`);
};

if (!track) {
  output('track', '');
  process.exit(0);
}

writeFileSync(join(ROOT, 'data', 'now-playing.json'), JSON.stringify({ track: track.name, by }, null, 2) + '\n');
execFileSync(process.execPath, [join(ROOT, 'scripts', 'build-profile-art.mjs')], { stdio: 'inherit' });
output('track', track.label ?? track.name);
