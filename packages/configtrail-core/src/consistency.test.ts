import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check } from './index.js';
import { collectCodeEnvRefs } from './consistency.js';

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'ct-cons-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

function write(rel: string, content: string) {
  const p = join(dir, rel);
  mkdirSync(join(p, '..'), { recursive: true });
  writeFileSync(p, content);
}

describe('consistency checks', () => {
  it('flags CI env var missing from .env', () => {
    write('.env', 'APP_ENV=development\n');
    write('.env.example', 'APP_ENV=\n');
    write('package.json', JSON.stringify({ scripts: { test: 'vitest' } }));
    write('.github/workflows/ci.yml', 'name: CI\njobs:\n  test:\n    env:\n      CI_SECRET_KEY: x\n    steps:\n      - run: npm test\n');
    const r = check({ repoPath: dir });
    expect(r.findings.some((f) => f.code === 'CI_ENV_NOT_IN_ENV' && f.message.includes('CI_SECRET_KEY'))).toBe(true);
  });

  it('flags CI script missing from package.json', () => {
    write('.env', '');
    write('package.json', JSON.stringify({ scripts: { test: 'vitest' } }));
    write('.github/workflows/ci.yml', 'name: CI\njobs:\n  test:\n    steps:\n      - run: npm run lint\n');
    const r = check({ repoPath: dir });
    expect(r.findings.some((f) => f.code === 'CI_SCRIPT_MISSING' && f.message.includes('lint'))).toBe(true);
  });

  it('flags flag used in code but not defined', () => {
    write('.env', 'APP_ENV=dev\n');
    write('package.json', JSON.stringify({ scripts: {} }));
    write('src/app.ts', 'const x = process.env.FEATURE_NEW_UI;\n');
    const r = check({ repoPath: dir });
    expect(r.findings.some((f) => f.code === 'FLAG_USED_NOT_DEFINED' && f.message.includes('FEATURE_NEW_UI'))).toBe(true);
  });

  it('flags env var used in code but not defined', () => {
    write('.env', 'APP_ENV=dev\n');
    write('package.json', JSON.stringify({ scripts: {} }));
    write('src/app.ts', 'const x = process.env.DATABASE_URL;\n');
    const r = check({ repoPath: dir });
    expect(r.findings.some((f) => f.code === 'CODE_ENV_NOT_DEFINED' && f.message.includes('DATABASE_URL'))).toBe(true);
  });

  it('collects code refs and reports unused flags', () => {
    write('.env', 'FEATURE_ENABLED=true\n');
    write('package.json', JSON.stringify({ scripts: {} }));
    write('src/app.ts', 'const x = process.env.FEATURE_ENABLED;\n');
    const refs = collectCodeEnvRefs(dir);
    expect(refs.has('FEATURE_ENABLED')).toBe(true);
    const r = check({ repoPath: dir });
    expect(r.findings.some((f) => f.code === 'FLAG_UNUSED')).toBe(false);
  });
});
