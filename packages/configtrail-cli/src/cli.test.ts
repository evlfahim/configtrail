import { describe, it, expect } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const cli = join(here, '..', 'dist', 'cli.js');
const fixture = join(here, '..', '..', '..', 'fixtures', 'sample-repo');

describe('cli', () => {
  it('runs check and exits 0 on clean fixture', () => {
    const r = spawnSync('node', [cli, fixture], { encoding: 'utf8' });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('configtrail:');
  });
  it('--json emits parseable JSON with summary', () => {
    const r = spawnSync('node', [cli, fixture, '--json'], { encoding: 'utf8' });
    const out = JSON.parse(r.stdout);
    expect(out.summary).toBeDefined();
    expect(Array.isArray(out.findings)).toBe(true);
  });
  it('--fix-suggest adds suggestions', () => {
    const r = spawnSync('node', [cli, fixture, '--json', '--fix-suggest'], { encoding: 'utf8' });
    const out = JSON.parse(r.stdout);
    expect(out.findings[0].suggestion).toBeDefined();
  });
  it('exits 2 on missing path', () => {
    const r = spawnSync('node', [cli, '/nonexistent-path-xyz'], { encoding: 'utf8' });
    expect(r.status).toBe(2);
  });
  it('--help exits 0', () => {
    const r = spawnSync('node', [cli, '--help'], { encoding: 'utf8' });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('Usage');
  });
});
