import { describe, it, expect } from 'vitest';
import { suggestFix } from './suggest.js';

describe('suggestFix', () => {
  it('suggests for known codes', () => {
    expect(suggestFix({ severity: 'warning', code: 'ENV_KEY_ADDED', message: "Env key 'FOO' added since baseline" })).toContain('FOO');
    expect(suggestFix({ severity: 'info', code: 'NO_BASELINE', message: 'No baseline' })).toContain('configtrail baseline');
    expect(suggestFix({ severity: 'warning', code: 'CI_SCRIPT_MISSING', message: "Script 'build' referenced in CI but missing" })).toContain('build');
  });
  it('returns undefined for unknown codes', () => {
    expect(suggestFix({ severity: 'info', code: 'UNKNOWN_CODE', message: 'x' })).toBeUndefined();
  });
});
