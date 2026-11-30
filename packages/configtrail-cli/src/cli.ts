#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { check, writeBaseline, formatJson, formatHuman, suggestFix, buildReport } from 'configtrail-core';

const args = process.argv.slice(2);
const cmd = args.find((a) => a === 'baseline' || a === 'check') ?? 'check';
const json = args.includes('--json');
const fixSuggest = args.includes('--fix-suggest');
const help = args.includes('--help') || args.includes('-h');
const repoPath = args.find((a) => !a.startsWith('-') && a !== 'baseline' && a !== 'check') ?? process.cwd();

const USAGE = `configtrail - local-first config drift checker

Usage:
  configtrail [check] [path] [--json] [--fix-suggest]
  configtrail baseline [path]

Options:
  --json           Machine-readable JSON output
  --fix-suggest    Append a suggested fix for each finding
  -h, --help       Show this help

Exit codes: 0 clean, 1 drift, 2 error`;

if (help) { console.log(USAGE); process.exit(0); }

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
  if (json) {
    if (fixSuggest) {
      const report = buildReport(result);
      report.findings = report.findings.map((f) => ({ ...f, suggestion: suggestFix(f) }));
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(formatJson(result));
    }
  } else {
    console.log(formatHuman(result));
    if (fixSuggest) {
      for (const f of result.findings) {
        const s = suggestFix(f);
        if (s) console.log(`  → ${s}`);
      }
    }
  }
  process.exit(result.ok ? 0 : 1);
} catch (err) {
  console.error(`configtrail: error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(2);
}
