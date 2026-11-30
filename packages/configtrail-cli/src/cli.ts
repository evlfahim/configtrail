#!/usr/bin/env node
import { check, writeBaseline } from 'configtrail-core';

const args = process.argv.slice(2);
const cmd = args.find((a) => a === 'baseline' || a === 'check') ?? 'check';
const repoPath = args.find((a) => !a.startsWith('-') && a !== 'baseline' && a !== 'check') ?? process.cwd();

if (cmd === 'baseline') {
  const b = writeBaseline(repoPath);
  console.log(`configtrail: baseline pinned at ${repoPath}/.configtrail/baseline.json (${Object.keys(b.env).length} env keys, ${Object.keys(b.scripts).length} scripts, ${Object.keys(b.flags).length} flags)`);
  process.exit(0);
}

const result = check({ repoPath });
for (const f of result.findings) {
  const icon = f.severity === 'error' ? '✗' : f.severity === 'warning' ? '⚠' : 'ℹ';
  console.log(`${icon} [${f.code}] ${f.message}`);
}
console.log(`configtrail: ${result.ok ? 'clean' : 'drift found'} (${result.findings.length} finding(s))`);
process.exit(result.ok ? 0 : 1);
