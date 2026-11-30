import { describe, it, expect } from 'vitest';
import { parseEnv } from './env.js';
import { parsePackageJson } from './packageJson.js';
import { parseWorkflow } from './workflow.js';
import { parseFlags, parseFlagsJson, parseFlagsFromEnv } from './flags.js';

describe('parseEnv', () => {
  it('parses simple key=value', () => {
    const r = parseEnv('A=1\nB=two\n');
    expect(r.values).toEqual({ A: '1', B: 'two' });
  });
  it('handles comments, blanks, export prefix', () => {
    const r = parseEnv('# comment\n\nexport A=1\nB=2 # inline\n');
    expect(r.values).toEqual({ A: '1', B: '2' });
  });
  it('handles quoted values and multiline double-quoted', () => {
    const r = parseEnv('A="line1\nline2"\nB=\'single\'\n');
    expect(r.values.A).toBe('line1\nline2');
    expect(r.values.B).toBe('single');
  });
  it('reports invalid lines', () => {
    const r = parseEnv('no-equals\n1BAD=x\n');
    expect(r.errors.length).toBe(2);
  });
});

describe('parsePackageJson', () => {
  it('extracts scripts', () => {
    const r = parsePackageJson('{"name":"x","scripts":{"build":"tsc","test":"vitest"}}');
    expect(r.name).toBe('x');
    expect(r.scripts).toEqual({ build: 'tsc', test: 'vitest' });
  });
  it('reports invalid JSON', () => {
    const r = parsePackageJson('{');
    expect(r.errors.length).toBe(1);
  });
});

describe('parseWorkflow', () => {
  it('extracts env, secrets, scripts', () => {
    const yml = `name: CI
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    env:
      APP_ENV: test
      API_KEY: \${{ secrets.API_KEY }}
    steps:
      - uses: actions/checkout@v4
      - run: npm test
      - run: npm run build
`;
    const r = parseWorkflow(yml);
    expect(r.name).toBe('CI');
    expect(r.env.APP_ENV).toBe('test');
    expect(r.secrets).toContain('API_KEY');
    expect(r.scripts).toContain('test');
    expect(r.scripts).toContain('build');
  });
});

describe('flags', () => {
  it('parses env-prefixed flags', () => {
    expect(parseFlagsFromEnv({ FEATURE_X: 'true', FLAG_Y: '0', OTHER: 'true' })).toEqual({ FEATURE_X: true, FLAG_Y: false });
  });
  it('parses flags.json nested', () => {
    const r = parseFlagsJson('{"a":true,"b":{"c":"yes"}}');
    expect(r.flags).toEqual({ a: true, 'b.c': true });
  });
  it('merges env and json', () => {
    const r = parseFlags({ FEATURE_X: 'true' }, '{"json_flag":false}');
    expect(r.flags).toEqual({ FEATURE_X: true, json_flag: false });
    expect(r.source).toBe('mixed');
  });
});
