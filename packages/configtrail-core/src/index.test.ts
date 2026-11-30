import { describe, it, expect } from 'vitest';
import { check } from './index.js';

describe('check', () => {
  it('returns a clean result for a repo path', () => {
    const result = check({ repoPath: '/tmp/example' });
    expect(result.repoPath).toBe('/tmp/example');
    expect(result.ok).toBe(true);
    expect(result.findings.map((f) => f.code)).toEqual(['NO_BASELINE']);
  });
});
