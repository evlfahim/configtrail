import type { CheckResult, Finding } from './index.js';
import { suggestFix } from './suggest.js';

export interface ReportSummary {
  total: number;
  errors: number;
  warnings: number;
  infos: number;
}

export interface Report extends CheckResult {
  summary: ReportSummary;
}

export function summarize(findings: Finding[]): ReportSummary {
  return {
    total: findings.length,
    errors: findings.filter((f) => f.severity === 'error').length,
    warnings: findings.filter((f) => f.severity === 'warning').length,
    infos: findings.filter((f) => f.severity === 'info').length,
  };
}

export function buildReport(result: CheckResult): Report {
  return { ...result, summary: summarize(result.findings) };
}

export function formatJson(result: CheckResult): string {
  return JSON.stringify(buildReport(result), null, 2);
}

const ICONS: Record<Finding['severity'], string> = { error: '✗', warning: '⚠', info: 'ℹ' };

export function formatHuman(result: CheckResult, opts: { fixSuggest?: boolean } = {}): string {
  const lines: string[] = [];
  for (const f of result.findings) {
    lines.push(`${ICONS[f.severity]} [${f.code}] ${f.message}`);
    if (opts.fixSuggest) {
      const s = suggestFix(f);
      if (s) lines.push(`    → ${s}`);
    }
  }
  const s = summarize(result.findings);
  lines.push(`configtrail: ${result.ok ? 'clean' : 'drift found'} (${s.total} finding(s): ${s.errors} error, ${s.warnings} warning, ${s.infos} info)`);
  return lines.join('\n');
}
