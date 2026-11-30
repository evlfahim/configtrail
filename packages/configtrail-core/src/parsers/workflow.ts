export interface WorkflowInfo {
  name?: string;
  env: Record<string, string>;
  secrets: string[];
  scripts: string[]; // npm/yarn/pnpm script names referenced in run steps
  runCommands: string[];
  errors: string[];
}

/** Lightweight parser for GitHub Actions workflow YAML (subset: env, secrets, run steps). */
export function parseWorkflow(content: string): WorkflowInfo {
  const env: Record<string, string> = {};
  const secrets: string[] = [];
  const scripts: string[] = [];
  const runCommands: string[] = [];
  const errors: string[] = [];
  const lines = content.split(/\r?\n/);
  let inEnv = false;
  let envIndent = -1;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.replace(/#.*$/, '').trimEnd();
    const trimmed = line.trim();
    if (trimmed === '') continue;
    const envMatch = trimmed.match(/^env:\s*$/);
    if (envMatch) { inEnv = true; envIndent = raw.length - raw.trimStart().length; continue; }
    if (inEnv) {
      const indent = raw.length - raw.trimStart().length;
      if (indent > envIndent) {
        const m = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$/);
        if (m) { env[m[1]] = m[2].replace(/^['"]|['"]$/g, '').trim(); }
        continue;
      }
      inEnv = false;
    }
    const runMatch = trimmed.match(/^-\s*run:\s*(.*)$/);
    if (runMatch) {
      const cmd = runMatch[1].trim().replace(/^['"]|['"]$/g, '');
      runCommands.push(cmd);
      const sm = cmd.match(/(?:npm|yarn|pnpm)\s+(?:run\s+)?([a-zA-Z][\w:-]*)/);
      if (sm && !['install', 'ci'].includes(sm[1])) scripts.push(sm[1]);
      continue;
    }
    const secMatch = trimmed.match(/secrets\.([A-Za-z_][A-Za-z0-9_]*)/g);
    if (secMatch) for (const s of secMatch) { const n = s.split('.')[1]; if (!secrets.includes(n)) secrets.push(n); }
  }
  // secrets referenced anywhere
  const all = content.match(/secrets\.([A-Za-z_][A-Za-z0-9_]*)/g);
  if (all) for (const s of all) { const n = s.split('.')[1]; if (!secrets.includes(n)) secrets.push(n); }
  const nameM = content.match(/^name:\s*(.+)$/m);
  return { name: nameM ? nameM[1].trim().replace(/^['"]|['"]$/g, '') : undefined, env, secrets, scripts: [...new Set(scripts)], runCommands, errors };
}
