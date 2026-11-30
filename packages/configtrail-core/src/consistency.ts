import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Finding } from './index.js';
import type { RepoSnapshot } from './baseline.js';

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.configtrail', 'coverage', '.next', '.turbo']);
const SOURCE_EXT = /\.(ts|tsx|js|jsx|mjs|cjs|mts|cts)$/;
const MAX_FILES = 500;
const MAX_FILE_BYTES = 512 * 1024;

function walk(dir: string, out: string[]): void {
  let entries;
  try { entries = readdirSync(dir); } catch { return; }
  for (const e of entries) {
    if (out.length >= MAX_FILES) return;
    const p = join(dir, e);
    let st;
    try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(e)) continue;
      walk(p, out);
    } else if (st.isFile() && SOURCE_EXT.test(e) && st.size <= MAX_FILE_BYTES) {
      out.push(p);
    }
  }
}

/** Collect env var names referenced in source code (process.env.X, import.meta.env.X). */
export function collectCodeEnvRefs(repoPath: string): Map<string, string[]> {
  const files: string[] = [];
  walk(repoPath, files);
  const refs = new Map<string, string[]>();
  const re = /(?:process\.env|import\.meta\.env)\.([A-Za-z_][A-Za-z0-9_]*)/g;
  for (const f of files) {
    let content;
    try { content = readFileSync(f, 'utf8'); } catch { continue; }
    let m;
    while ((m = re.exec(content)) !== null) {
      const key = m[1];
      const rel = relative(repoPath, f);
      if (!refs.has(key)) refs.set(key, []);
      const arr = refs.get(key)!;
      if (!arr.includes(rel)) arr.push(rel);
    }
  }
  return refs;
}

/** Cross-file consistency checks with severity levels. */
export function consistencyChecks(snap: RepoSnapshot, repoPath: string): Finding[] {
  const findings: Finding[] = [];
  const envKeys = new Set(Object.keys(snap.env));
  const exampleKeys = new Set(Object.keys(snap.exampleEnv));
  const scriptNames = new Set(Object.keys(snap.scripts));
  const flagNames = new Set(Object.keys(snap.flags));

  // CI env vs .env keys
  const wfEnvKeys = new Set<string>();
  const wfScripts = new Set<string>();
  for (const w of snap.workflows) {
    for (const k of Object.keys(w.env)) wfEnvKeys.add(k);
    for (const s of w.scripts) wfScripts.add(s);
  }
  for (const k of wfEnvKeys) {
    if (!envKeys.has(k) && !exampleKeys.has(k)) {
      findings.push({ severity: 'warning', code: 'CI_ENV_NOT_IN_ENV', message: `CI workflow env var '${k}' is not defined in .env or .env.example` });
    }
  }
  // .env keys missing from CI env (info only)
  for (const k of envKeys) {
    if (!wfEnvKeys.has(k) && !/^(FEATURE|FLAG|FF)_/.test(k) && !/^(PORT|HOST|NODE_ENV)$/.test(k)) {
      // only flag non-flag, non-runtime keys that CI might expect; keep as info
      findings.push({ severity: 'info', code: 'ENV_NOT_IN_CI', message: `Env key '${k}' is not referenced in any CI workflow env block` });
    }
  }

  // scripts referenced in CI vs package.json
  for (const s of wfScripts) {
    if (!scriptNames.has(s)) {
      findings.push({ severity: 'error', code: 'CI_SCRIPT_MISSING', message: `CI workflow references script '${s}' but it is missing in package.json` });
    }
  }

  // flags used in code vs defined
  const codeRefs = collectCodeEnvRefs(repoPath);
  for (const [key, files] of codeRefs) {
    if (/^(FEATURE|FLAG|FF)_/.test(key)) {
      if (!flagNames.has(key)) {
        findings.push({ severity: 'warning', code: 'FLAG_USED_NOT_DEFINED', message: `Flag '${key}' used in code (${files.slice(0, 3).join(', ')}) but not defined in .env or flags.json` });
      }
    } else if (!envKeys.has(key) && !exampleKeys.has(key)) {
      findings.push({ severity: 'warning', code: 'CODE_ENV_NOT_DEFINED', message: `Env var '${key}' used in code (${files.slice(0, 3).join(', ')}) but not defined in .env or .env.example` });
    }
  }

  // unused flags (defined but never referenced in code)
  for (const k of flagNames) {
    if (!codeRefs.has(k)) {
      findings.push({ severity: 'info', code: 'FLAG_UNUSED', message: `Flag '${k}' is defined but never referenced in code` });
    }
  }

  return findings;
}
