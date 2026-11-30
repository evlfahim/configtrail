import { describe, it, expect } from 'vitest';
import { buildReport, formatJson, formatHuman, summarize } from './report.js';
import type { CheckResult } from './index.js';

const result: CheckResult = {
  repoPath: '/x',
  ok: false,
  findings: [
    { severity: 'error', code: 'A', message: 'a' },
    { severity: 'warning', code: 'B', message: 'b' },
    { severity: 'info', code: 'C', message: 'c' },
  ],
};

describe('report', () => {
  it('summarizes findings', () => {
    expect(summarize(result.findings)).toEqual({ total: 3, errors: 1, warnings: 1, infos: 1 });
  });
  it('builds report with summary', () => {
    expect(buildReport(result).summary.total).toBe(3);
  });
  it('formats JSON', () => {
    const parsed = JSON.parse(formatJson(result));
    expect(parsed.summary.errors).toBe(1);
    expect(parsed.findings).toHaveLength(3);
  });
  it('formats human output', () => {
    const out = formatHuman(result);
    expect(out).toContain('[A]');
    expect(out).toContain('drift found');
  });
});

describe('formatHuman with fixSuggest', () => {
  it('prints suggestions inline per finding', () => {
    const r: CheckResult = {
      repoPath: '/x', ok: false,
      findings: [{ severity: 'error', code: 'NO_BASELINE', message: 'no baseline' }],
    };
    const out = formatHuman(r, { fixSuggest: true });
    const lines = out.split('\n');
    expect(lines[0]).toContain('[NO_BASELINE]');
    expect(lines[1]).toContain('→');
    expect(lines[1]).toContain('configtrail baseline');
  });
});
