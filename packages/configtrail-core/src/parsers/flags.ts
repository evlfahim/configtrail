export interface FlagInfo {
  flags: Record<string, boolean>;
  source: 'env' | 'json' | 'mixed';
  errors: string[];
}

/** Flags from env-prefixed keys (e.g. FEATURE_*, FLAG_*) and a flags.json file. */
export function parseFlagsFromEnv(envValues: Record<string, string>): Record<string, boolean> {
  const flags: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(envValues)) {
    if (/^(FEATURE|FLAG|FF)_/.test(k)) {
      flags[k] = /^(true|1|yes|on)$/i.test(v.trim());
    }
  }
  return flags;
}

export function parseFlagsJson(content: string): { flags: Record<string, boolean>; errors: string[] } {
  const errors: string[] = [];
  try {
    const obj = JSON.parse(content);
    const flags: Record<string, boolean> = {};
    const walk = (o: unknown, prefix: string) => {
      if (o === null || o === undefined) return;
      if (typeof o === 'boolean') { flags[prefix] = o; return; }
      if (typeof o === 'object') {
        for (const [k, v] of Object.entries(o as Record<string, unknown>)) {
          const key = prefix ? `${prefix}.${k}` : k;
          if (typeof v === 'boolean') flags[key] = v;
          else if (v && typeof v === 'object') walk(v, key);
          else if (typeof v === 'string') flags[key] = /^(true|1|yes|on)$/i.test(v.trim());
        }
      }
    };
    walk(obj, '');
    return { flags, errors };
  } catch (e) {
    errors.push(`invalid flags.json: ${(e as Error).message}`);
    return { flags: {}, errors };
  }
}

export function parseFlags(envValues: Record<string, string>, flagsJson?: string): FlagInfo {
  const envFlags = parseFlagsFromEnv(envValues);
  const jsonFlags = flagsJson !== undefined ? parseFlagsJson(flagsJson) : { flags: {}, errors: [] };
  const merged = { ...envFlags, ...jsonFlags.flags };
  const source = envFlags && Object.keys(envFlags).length && jsonFlags.flags && Object.keys(jsonFlags.flags).length ? 'mixed'
    : Object.keys(envFlags).length ? 'env' : Object.keys(jsonFlags.flags).length ? 'json' : 'env';
  return { flags: merged, source, errors: jsonFlags.errors };
}
