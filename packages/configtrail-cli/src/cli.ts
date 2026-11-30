#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { check, writeBaseline, formatJson, formatHuman } from 'configtrail-core';

const args = process.argv.slice(2);
const cmd = args.find((a) => a === 'baseline' || a === 'check') ?? 'check';
const json = args.includes('--json');
const repoPath = args.find((a) => !a.startsWith('-') && a !== 'baseline' && a !== 'check') ?? process.cwd();

try {
  if (!existsSync(repoPath)) {
    console.error(`configtrail: error: repo path not found: ${repoPath}`);
    process.exit(2);
  }
  if (cmd === 'baseline') {
    const b = writeBaseline(repoPath);
    console.log(`configtrail: baseline pinned at ${repoPath}/.configtrail/baseline.json (${Object.keys(b.env).length} env keys, ${Object.keys(b.scripts).length} scripts, ${Object.keys(b.flags).length} flags)`);
    process.exit(0);
  }
  const result = check({ repoPath });
  console.log(json ? formatJson(result) : formatHuman(result));
  process.exit(result.ok ? 0 : 1);
} catch (err) {
  console.error(`configtrail: error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(2);
}
