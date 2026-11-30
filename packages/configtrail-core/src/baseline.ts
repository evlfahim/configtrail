import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { parseEnv } from './parsers/env.js';
import { parsePackageJson } from './parsers/packageJson.js';
import { parseWorkflow } from './parsers/workflow.js';
import { parseFlags } from './parsers/flags.js';
import { redactEnv, type RedactedValue } from './redact.js';

export interface BaselineSnapshot {
  version: 1;
  createdAt: string;
  env: Record<string, RedactedValue>;
  scripts: Record<string, string>; // name -> sha256 prefix of command
  workflow: {
    env: Record<string, string>; // key -> sha256 prefix
    secrets: string[];
    scripts: string[];
  };
  flags: Record<string, boolean>;
}

export interface RepoSnapshot {
  env: Record<string, string>;
  envErrors: string[];
  exampleEnv: Record<string, string>;
  exampleErrors: string[];
  scripts: Record<string, string>;
  packageErrors: string[];
  workflows: { file: string; env: Record<string, string>; secrets: string[]; scripts: string[]; errors: string[] }[];
  flags: Record<string, boolean>;
  flagErrors: string[];
}

function sha256Prefix(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex').slice(0, 12);
}

function readText(path: string): string | undefined {
  try { return readFileSync(path, 'utf8'); } catch { return undefined; }
}

export function loadSnapshot(repoPath: string): RepoSnapshot {
  const envRaw = readText(join(repoPath, '.env'));
  const exampleRaw = readText(join(repoPath, '.env.example'));
  const env = envRaw !== undefined ? parseEnv(envRaw) : { values: {}, errors: [] };
  const example = exampleRaw !== undefined ? parseEnv(exampleRaw) : { values: {}, errors: [] };

  const pkgRaw = readText(join(repoPath, 'package.json'));
  const pkg = pkgRaw !== undefined ? parsePackageJson(pkgRaw) : { scripts: {}, errors: [] };

  const workflows: RepoSnapshot['workflows'] = [];
  const wfDir = join(repoPath, '.github', 'workflows');
  if (existsSync(wfDir)) {
    for (const f of readdirSync(wfDir)) {
      if (!/\.(yml|yaml)$/.test(f)) continue;
      const content = readText(join(wfDir, f));
      if (content === undefined) continue;
      const w = parseWorkflow(content);
      workflows.push({ file: f, env: w.env, secrets: w.secrets, scripts: w.scripts, errors: w.errors });
    }
  }

  const flagsRaw = readText(join(repoPath, 'flags.json'));
  const flags = parseFlags(env.values, flagsRaw);

  return {
    env: env.values,
    envErrors: env.errors,
    exampleEnv: example.values,
    exampleErrors: example.errors,
    scripts: pkg.scripts,
    packageErrors: pkg.errors,
    workflows,
    flags: flags.flags,
    flagErrors: flags.errors,
  };
}

export function buildBaseline(repoPath: string): BaselineSnapshot {
  const snap = loadSnapshot(repoPath);
  const allowlist = new Set(Object.keys(snap.exampleEnv));
  const env = redactEnv(snap.env, { allowlist });
  const scripts: Record<string, string> = {};
  for (const [k, v] of Object.entries(snap.scripts)) scripts[k] = sha256Prefix(v);
  const wfEnv: Record<string, string> = {};
  const secrets = new Set<string>();
  const wfScripts = new Set<string>();
  for (const w of snap.workflows) {
    for (const [k, v] of Object.entries(w.env)) wfEnv[k] = sha256Prefix(v);
    for (const s of w.secrets) secrets.add(s);
    for (const s of w.scripts) wfScripts.add(s);
  }
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    env,
    scripts,
    workflow: { env: wfEnv, secrets: [...secrets].sort(), scripts: [...wfScripts].sort() },
    flags: snap.flags,
  };
}

export function baselinePath(repoPath: string): string {
  return join(repoPath, '.configtrail', 'baseline.json');
}

export function writeBaseline(repoPath: string): BaselineSnapshot {
  const baseline = buildBaseline(repoPath);
  const dir = join(repoPath, '.configtrail');
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(baselinePath(repoPath), JSON.stringify(baseline, null, 2) + '\n');
  return baseline;
}

export function loadBaseline(repoPath: string): BaselineSnapshot | undefined {
  const raw = readText(baselinePath(repoPath));
  if (raw === undefined) return undefined;
  try {
    const obj = JSON.parse(raw);
    if (obj && obj.version === 1) return obj as BaselineSnapshot;
    return undefined;
  } catch { return undefined; }
}
