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

export function check(options: CheckOptions): CheckResult {
  return {
    repoPath: options.repoPath,
    ok: true,
    findings: [],
  };
}
