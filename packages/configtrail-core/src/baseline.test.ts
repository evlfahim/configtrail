import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeBaseline, loadBaseline, loadSnapshot, buildBaseline } from './baseline.js';
import { check } from './index.js';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'ct-'));
  writeFileSync(join(dir, '.env'), 'APP_NAME=x\nAPI_KEY=supersecretvalue123\n');
  writeFileSync(join(dir, '.env.example'), 'APP_NAME=\nAPI_KEY=\n');
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { build: 'tsc' } }));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('baseline', () => {
  it('writes and loads baseline', () => {
    writeBaseline(dir);
    expect(existsSync(join(dir, '.configtrail', 'baseline.json'))).toBe(true);
    const b = loadBaseline(dir);
    expect(b).toBeDefined();
    expect(b!.version).toBe(1);
    // API_KEY is allowlisted via .env.example but still secret by key-name heuristic
    expect(b!.env.API_KEY.secret).toBe(true);
    expect(b!.env.API_KEY.display).not.toContain('supersecretvalue123');
  });
  it('check is clean right after pinning', () => {
    writeBaseline(dir);
    const r = check({ repoPath: dir });
    expect(r.findings.filter((f) => f.code === 'NO_BASELINE')).toEqual([]);
    expect(r.findings.filter((f) => (f.code.startsWith('ENV_') || f.code.startsWith('SCRIPT_')) && f.code !== 'ENV_NOT_IN_CI')).toEqual([]);
  });
  it('flags drift after baseline pinned', () => {
    writeBaseline(dir);
    writeFileSync(join(dir, '.env'), 'APP_NAME=x\nAPI_KEY=changedvalue999\nNEW_KEY=1\n');
    const r = check({ repoPath: dir });
    const codes = r.findings.map((f) => f.code);
    expect(codes).toContain('ENV_VALUE_CHANGED');
    expect(codes).toContain('ENV_KEY_ADDED');
  });
  it('reports missing baseline', () => {
    const r = check({ repoPath: dir });
    expect(r.findings.map((f) => f.code)).toContain('NO_BASELINE');
  });
  it('flags missing keys vs .env.example', () => {
    writeFileSync(join(dir, '.env.example'), 'APP_NAME=\nAPI_KEY=\nEXTRA=\n');
    const r = check({ repoPath: dir });
    expect(r.findings.map((f) => f.code)).toContain('MISSING_IN_ENV');
  });
});
