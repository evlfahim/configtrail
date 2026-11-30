# ConfigTrail

**Local-first config drift checker for apps and services** — it diffs your `.env` files, `package.json` scripts, CI workflows and feature flags against a pinned baseline and each other, flagging drift and inconsistencies without ever printing secret values.

Zero runtime dependencies, no API keys, no network calls.

## Why ConfigTrail

| Tool | What it covers | What it misses |
| --- | --- | --- |
| **ConfigTrail** | `.env` family, `package.json` scripts, GitHub Actions workflows, feature flags — vs baseline and each other | — |
| driftlint | Agent context files | App/service runtime config |
| toolport | Agent setups | App/service config drift |
| ArmConfigurationDrift | Azure-specific config | Broad app/service coverage, noisy false positives |
| jameskomo/config-drift-checker | Coding-agent setups | Runtime config |

## Features

- **Parse** `.env` / `.env.example` / `.env.*` (comments, quotes, `export` prefix, multiline), `package.json` scripts, GitHub Actions workflows (env/secrets/`npm run` references) and flag sources (env-prefixed flags, `flags.json` LaunchDarkly-style JSON).
- **Secret-safe**: values are classified by key-name heuristics (`secret`, `token`, `password`, `api_key`, …). Secrets are never printed in full — only the first 4 characters, the length and a sha256 prefix.
- **Drift detection**: compare current config vs a pinned baseline (`.configtrail/baseline.json`) and vs `.env.example` as the expected shape.
- **Cross-file consistency**: flags referenced in code/CI but missing in `.env.example`; scripts referenced in CI but missing in `package.json`; CI env vars vs `.env` keys.
- **CI drift**: workflow env/secrets vs `.env.example` keys, duplicated or unused flags.
- **Machine-readable JSON** plus a human-readable report, with exit codes for CI gating (0 clean · 1 drift · 2 error).
- **Zero-config npx run** — no API keys, no network calls.
- **VS Code extension** wrapping the same core (commands: check, baseline, report).

## Install and run

```sh
# Run against the current directory (npx, no install)
npx configtrail

# Pin a baseline (writes .configtrail/baseline.json)
npx configtrail baseline

# Machine-readable output
npx configtrail --json

# Append a suggested fix for each finding
npx configtrail --fix-suggest
```

Exit codes: **0** clean · **1** drift found · **2** error (e.g. repo path not found).

### What it checks

- **`.env` / `.env.example` / `.env.*`** — keys missing from `.env`, extra keys, value changes vs baseline.
- **`package.json` scripts** — added/removed/changed scripts vs baseline.
- **GitHub Actions workflows** (`.github/workflows/*.yml`) — env vars, secrets and `npm run` script references vs `.env` / `.env.example` / `package.json`.
- **Feature flags** — env-prefixed flags (`FEATURE_*`, `FLAG_*`, `FF_*`) and `flags.json`, vs baseline and code usage.
- **Code references** — `process.env.X` / `import.meta.env.X` in source files vs defined keys.

### CLI

```sh
configtrail [check] [path] [--json] [--fix-suggest]
configtrail baseline [path]
```

| Flag | Effect |
| --- | --- |
| `--json` | Machine-readable JSON report (`{ repoPath, ok, findings, summary }`) |
| `--fix-suggest` | Append a suggested fix per finding (human and JSON modes) |
| `-h`, `--help` | Usage |

## Tests

```sh
npm install
npm run build
npm test
```

The suite covers parsers, redaction, baseline diffing, cross-file consistency, reporting, suggestions, the CLI and the web server. Two fixture repos live under `fixtures/` (`sample-repo`, `error-warning-repo`).

## GitHub Action

```yaml
- uses: <owner>/configtrail/action@v0.1.0
  with:
    path: '.'
    json: 'false'
    fix-suggest: 'false'
```

The composite action installs and builds the workspace, then runs `configtrail check`; the build fails (exit 1) on drift. See `action/README.md`.

## VS Code extension

`packages/configtrail-vscode` wraps `configtrail-core`.

```sh
npm install
npm run build --workspace=configtrail-core
npm run build --workspace=configtrail-vscode
```

Then press `F5` in VS Code (extension folder open) or package with `vsce`.

- Status bar item (bottom right) shows finding counts; click to re-run.
- Command palette: **ConfigTrail: Check drift** and **ConfigTrail: Pin baseline**.
- Findings appear in the Problems panel as diagnostics with redacted values.

## Web dashboard (optional)

```sh
node packages/configtrail-web/dist/server.js [path] [--port=4173]
# or: npx configtrail-web [path]
```

- `/` — HTML dashboard (summary cards + findings with redacted values and suggested fixes)
- `/api/report` — JSON report (same shape as `configtrail check --json`)
- `/api/health` — health check

Pass `?path=/abs/path` to view a different repo (resolved relative to the server's cwd if not absolute). The server exits with code 2 and a clear message if the port is already in use (`EADDRINUSE`); pick another port with `--port=<n>` or `PORT=<n>`. It shuts down gracefully on SIGINT/SIGTERM.

## Use configtrail-core as a library

`configtrail-core` is a standalone, zero-dependency npm package with a pure `check(repoPath)` API. The CLI, VS Code extension, web dashboard and GitHub Action are thin wrappers around it — so it can be re-wrapped as a CLI, GitHub Action, or other plugin without touching the core.

```sh
npm install configtrail-core
```

```ts
import { check, buildReport, formatJson, formatHuman, suggestFix, writeBaseline } from 'configtrail-core';

const result = check({ repoPath: process.cwd() });
// result: { repoPath, ok, findings: Finding[] }

const report = buildReport(result);
// report: { ...result, summary: { total, errors, warnings, infos } }

console.log(formatHuman(result));   // human-readable report
console.log(formatJson(result));    // JSON string

for (const f of result.findings) {
  const fix = suggestFix(f);        // suggested fix or undefined
}

writeBaseline(process.cwd());       // pin .configtrail/baseline.json
```

### API reference

| Export | Signature | Purpose |
| --- | --- | --- |
| `check` | `({ repoPath }) => CheckResult` | Run all checks; `ok` is false on any error/warning |
| `buildReport` | `(result) => Report` | Adds `summary` counts |
| `formatJson` / `formatHuman` | `(result) => string` | Render the report |
| `suggestFix` | `(finding) => string \| undefined` | Suggested fix per finding code |
| `writeBaseline` / `loadBaseline` / `baselinePath` | `(repoPath) => BaselineSnapshot \| undefined` | Pin/load `.configtrail/baseline.json` |
| `loadSnapshot` | `(repoPath) => RepoSnapshot` | Raw parsed snapshot (env, scripts, workflows, flags) |
| `redactValue` / `redactEnv` | `(key, value, opts?) => RedactedValue` | Secret-safe redaction |
| `parseEnv` / `parsePackageJson` / `parseWorkflow` / `parseFlags` | `(content) => …` | Individual parsers |

Types: `CheckResult`, `Finding` (`severity: 'info' | 'warning' | 'error'`, `code`, `message`), `Report`, `BaselineSnapshot`, `RepoSnapshot`, `RedactedValue`.

## Layout

- `packages/configtrail-core` — pure TypeScript, zero runtime deps.
- `packages/configtrail-cli` — `configtrail` bin (npx-runnable).
- `packages/configtrail-vscode` — VS Code extension.
- `packages/configtrail-web` — local web dashboard.
- `action/` — GitHub Action wrapper.
- `fixtures/sample-repo` — sample fixture repo used for manual checks.

## Develop

```sh
npm install
npm run build
npm test
```
