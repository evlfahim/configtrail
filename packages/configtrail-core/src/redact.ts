import { createHash } from 'node:crypto';

export interface RedactedValue {
  key: string;
  secret: boolean;
  /** Safe-to-print representation. Secrets are never printed in full. */
  display: string;
  /** sha256 prefix (first 12 hex chars) of the raw value. */
  hash: string;
  /** Length of the raw value in characters. */
  length: number;
}

const SECRET_KEY_RE = /(secret|token|password|passwd|pwd|credential|api[_-]?key|private|auth|access[_-]?key|webhook|signing|encryption|session|cookie|jwt|bearer|salt|nonce|hmac|oauth|client[_-]?secret)/i;

/** Heuristic: does this key name look secret? */
export function isSecretKey(key: string): boolean {
  return SECRET_KEY_RE.test(key);
}

function sha256Prefix(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex').slice(0, 12);
}

function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return value.slice(0, max - 1) + '…';
}

export interface RedactOptions {
  /** Keys treated as non-secret (e.g. keys present in .env.example). */
  allowlist?: ReadonlySet<string> | string[];
  /** Max chars for non-secret display. Default 80. */
  maxDisplay?: number;
}

/** Redact a single value. Secrets: first 4 chars + length + sha256 prefix. Non-secrets: truncated raw value. */
export function redactValue(key: string, value: string, options: RedactOptions = {}): RedactedValue {
  const allowlist = options.allowlist instanceof Set ? options.allowlist : new Set(options.allowlist ?? []);
  const maxDisplay = options.maxDisplay ?? 80;
  const hash = sha256Prefix(value);
  const length = value.length;
  const secret = isSecretKey(key) && !allowlist.has(key);
  if (!secret) {
    return { key, secret: false, display: truncate(value, maxDisplay), hash, length };
  }
  const first4 = value.length >= 4 ? value.slice(0, 4) : value;
  const display = value.length === 0 ? '(empty)' : `${first4}… (len ${length}, sha256:${hash})`;
  return { key, secret: true, display, hash, length };
}

/** Redact a whole env map. */
export function redactEnv(values: Record<string, string>, options: RedactOptions = {}): Record<string, RedactedValue> {
  const out: Record<string, RedactedValue> = {};
  for (const [k, v] of Object.entries(values)) out[k] = redactValue(k, v, options);
  return out;
}
