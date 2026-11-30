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

export function check(options: CheckOptions): CheckResult {
  return {
    repoPath: options.repoPath,
    ok: true,
    findings: [],
  };
}
