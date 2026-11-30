import { describe, it, expect } from 'vitest';
import { isSecretKey, redactValue, redactEnv } from './redact.js';

describe('isSecretKey', () => {
  it('flags secret-ish keys', () => {
    for (const k of ['API_KEY', 'DB_PASSWORD', 'JWT_SECRET', 'STRIPE_WEBHOOK_SECRET', 'AUTH_TOKEN']) {
      expect(isSecretKey(k)).toBe(true);
    }
  });
  it('passes non-secret keys', () => {
    for (const k of ['APP_ENV', 'PORT', 'LOG_LEVEL', 'FEATURE_X']) {
      expect(isSecretKey(k)).toBe(false);
    }
  });
});

describe('redactValue', () => {
  it('never prints full secret values', () => {
    const r = redactValue('API_KEY', 'super-secret-value-1234567890');
    expect(r.secret).toBe(true);
    expect(r.display).not.toContain('super-secret-value-1234567890');
    expect(r.display).toContain('supe');
    expect(r.display).toContain('len 29');
    expect(r.display).toMatch(/sha256:[0-9a-f]{12}/);
    expect(r.hash).toMatch(/^[0-9a-f]{12}$/);
  });
  it('shows non-secret values truncated', () => {
    const r = redactValue('APP_ENV', 'production');
    expect(r.secret).toBe(false);
    expect(r.display).toBe('production');
  });
  it('truncates long non-secret values', () => {
    const r = redactValue('APP_ENV', 'x'.repeat(200));
    expect(r.display.length).toBeLessThanOrEqual(80);
    expect(r.display.endsWith('…')).toBe(true);
  });
  it('allowlist overrides secret heuristic', () => {
    const r = redactValue('API_KEY', 'example-key-value', { allowlist: ['API_KEY'] });
    expect(r.secret).toBe(false);
    expect(r.display).toBe('example-key-value');
  });
  it('handles empty secret', () => {
    const r = redactValue('API_KEY', '');
    expect(r.display).toBe('(empty)');
  });
});

describe('redactEnv', () => {
  it('redacts every key', () => {
    const out = redactEnv({ API_KEY: 'abc123secret', APP_ENV: 'prod' });
    expect(out.API_KEY.secret).toBe(true);
    expect(out.APP_ENV.secret).toBe(false);
  });
});
