import { createHash } from 'node:crypto';
import type { Finding } from './index.js';
import type { BaselineSnapshot, RepoSnapshot } from './baseline.js';
import { redactEnv } from './redact.js';

export function diffBaseline(snap: RepoSnapshot, baseline: BaselineSnapshot | undefined): Finding[] {
  const findings: Finding[] = [];
  if (!baseline) {
    findings.push({ severity: 'info', code: 'NO_BASELINE', message: 'No baseline pinned (.configtrail/baseline.json). Run `configtrail baseline` to pin one.' });
    return findings;
  }
  // env keys
  const curKeys = new Set(Object.keys(snap.env));
  const baseKeys = new Set(Object.keys(baseline.env));
  for (const k of curKeys) if (!baseKeys.has(k)) findings.push({ severity: 'warning', code: 'ENV_KEY_ADDED', message: `Env key '${k}' added since baseline` });
  for (const k of baseKeys) if (!curKeys.has(k)) findings.push({ severity: 'error', code: 'ENV_KEY_REMOVED', message: `Env key '${k}' removed since baseline` });
  // env value changes (compare hashes)
  const allowlist = new Set(Object.keys(snap.exampleEnv));
  const curRedacted = redactEnv(snap.env, { allowlist });
  for (const k of curKeys) {
    if (baseKeys.has(k) && baseline.env[k] && baseline.env[k].hash !== curRedacted[k].hash) {
      findings.push({ severity: 'warning', code: 'ENV_VALUE_CHANGED', message: `Env key '${k}' value changed since baseline (${baseline.env[k].display} -> ${curRedacted[k].display})` });
    }
  }
  // scripts
  const curScripts = new Set(Object.keys(snap.scripts));
  const baseScripts = new Set(Object.keys(baseline.scripts));
  for (const k of curScripts) if (!baseScripts.has(k)) findings.push({ severity: 'warning', code: 'SCRIPT_ADDED', message: `Script '${k}' added since baseline` });
  for (const k of baseScripts) if (!curScripts.has(k)) findings.push({ severity: 'error', code: 'SCRIPT_REMOVED', message: `Script '${k}' removed since baseline` });
  const hash = (v: string) => createHash('sha256').update(v, 'utf8').digest('hex').slice(0, 12);
  for (const k of curScripts) {
    if (baseScripts.has(k) && baseline.scripts[k] !== hash(snap.scripts[k])) {
      findings.push({ severity: 'warning', code: 'SCRIPT_CHANGED', message: `Script '${k}' changed since baseline` });
    }
  }
  // workflow env
  const curWfEnv: Record<string, string> = {};
  for (const w of snap.workflows) for (const [k, v] of Object.entries(w.env)) curWfEnv[k] = v;
  for (const k of Object.keys(baseline.workflow.env)) {
    if (!(k in curWfEnv)) findings.push({ severity: 'error', code: 'WORKFLOW_ENV_REMOVED', message: `Workflow env var '${k}' removed since baseline` });
    else if (baseline.workflow.env[k] !== hash(curWfEnv[k])) findings.push({ severity: 'warning', code: 'WORKFLOW_ENV_CHANGED', message: `Workflow env var '${k}' changed since baseline` });
  }
  for (const k of Object.keys(curWfEnv)) if (!(k in baseline.workflow.env)) findings.push({ severity: 'warning', code: 'WORKFLOW_ENV_ADDED', message: `Workflow env var '${k}' added since baseline` });
  // flags
  const curFlags = snap.flags;
  const baseFlags = baseline.flags;
  for (const k of Object.keys(curFlags)) {
    if (!(k in baseFlags)) findings.push({ severity: 'warning', code: 'FLAG_ADDED', message: `Flag '${k}' added since baseline` });
    else if (baseFlags[k] !== curFlags[k]) findings.push({ severity: 'warning', code: 'FLAG_CHANGED', message: `Flag '${k}' changed since baseline (${baseFlags[k]} -> ${curFlags[k]})` });
  }
  for (const k of Object.keys(baseFlags)) if (!(k in curFlags)) findings.push({ severity: 'warning', code: 'FLAG_REMOVED', message: `Flag '${k}' removed since baseline` });
  return findings;
}

export function diffExample(snap: RepoSnapshot): Finding[] {
  const findings: Finding[] = [];
  const exampleKeys = new Set(Object.keys(snap.exampleEnv));
  const envKeys = new Set(Object.keys(snap.env));
  for (const k of exampleKeys) if (!envKeys.has(k)) findings.push({ severity: 'warning', code: 'MISSING_IN_ENV', message: `Key '${k}' present in .env.example but missing in .env` });
  for (const k of envKeys) if (!exampleKeys.has(k)) findings.push({ severity: 'info', code: 'EXTRA_IN_ENV', message: `Key '${k}' present in .env but not in .env.example` });
  return findings;
}
