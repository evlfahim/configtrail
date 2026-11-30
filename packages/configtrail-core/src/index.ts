export interface CheckOptions {
  repoPath: string;
}

export interface CheckResult {
  repoPath: string;
  ok: boolean;
  findings: Finding[];
}

export interface Finding {
  severity: 'info' | 'warning' | 'error';
  code: string;
  message: string;
}

export * from './parsers/env.js';
export * from './parsers/packageJson.js';
export * from './parsers/workflow.js';
export * from './parsers/flags.js';
export * from './redact.js';
export * from './baseline.js';
export * from './diff.js';
export * from './consistency.js';

import { loadSnapshot, loadBaseline } from './baseline.js';
import { diffBaseline, diffExample } from './diff.js';
import { consistencyChecks } from './consistency.js';

export function check(options: CheckOptions): CheckResult {
  const snap = loadSnapshot(options.repoPath);
  const baseline = loadBaseline(options.repoPath);
  const findings = [
    ...diffBaseline(snap, baseline),
    ...diffExample(snap),
    ...consistencyChecks(snap, options.repoPath),
    ...snap.envErrors.map((e) => ({ severity: 'warning' as const, code: 'ENV_PARSE_ERROR', message: e })),
    ...snap.exampleErrors.map((e) => ({ severity: 'warning' as const, code: 'EXAMPLE_PARSE_ERROR', message: e })),
    ...snap.packageErrors.map((e) => ({ severity: 'warning' as const, code: 'PACKAGE_PARSE_ERROR', message: e })),
    ...snap.flagErrors.map((e) => ({ severity: 'warning' as const, code: 'FLAGS_PARSE_ERROR', message: e })),
    ...snap.workflows.flatMap((w) => w.errors.map((e) => ({ severity: 'warning' as const, code: 'WORKFLOW_PARSE_ERROR', message: `${w.file}: ${e}` }))),
  ];
  const ok = !findings.some((f) => f.severity === 'error' || f.severity === 'warning');
  return { repoPath: options.repoPath, ok, findings };
}
export * from './report.js';
export * from './suggest.js';
