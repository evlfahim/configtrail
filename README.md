# ConfigTrail

Local-first config drift checker for apps/services: diffs .env files, package.json scripts, CI workflows and feature flags against a pinned baseline and each other, flagging drift without printing secret values.

## Layout
- `packages/configtrail-core` — pure TypeScript, zero runtime deps. Exposes `check({ repoPath })`.
- `packages/configtrail-cli` — `configtrail` bin (npx-runnable).
- `packages/configtrail-vscode` — VS Code extension wrapping the core.
- `action/` — GitHub Action wrapper (`configtrail/action`).
- `fixtures/sample-repo` — sample fixture repo used for manual checks.

## Develop
```sh
npm install
npm run build
npm test
```

## Run the CLI
```sh
npx configtrail [path]              # check (default)
npx configtrail baseline [path]     # pin .configtrail/baseline.json
npx configtrail --json              # machine-readable output
npx configtrail --fix-suggest       # append suggested fixes
```
Exit codes: 0 clean, 1 drift, 2 error.

## GitHub Action
```yaml
- uses: <owner>/configtrail/action@v0.1.0
  with:
    path: '.'
    json: 'false'
    fix-suggest: 'false'
```
The action installs and builds the workspace, then runs `configtrail check`; the build fails (exit 1) on drift. See `action/README.md`.

## Status
Steps 1-8 complete: parsers, redaction, baseline pinning, cross-file consistency, JSON/human reports and the CLI (`check`, `baseline`, `--json`, `--fix-suggest`).

## VS Code extension

`packages/configtrail-vscode` wraps `configtrail-core`. Install/build:

```sh
npm install
npm run build --workspace=configtrail-core
npm run build --workspace=configtrail-vscode
```

Then press `F5` in VS Code (with the extension folder open) or package with `vsce`.

- Status bar item (bottom right) shows finding counts; click it to re-run the check.
- Command palette: **ConfigTrail: Check drift** and **ConfigTrail: Pin baseline**.
- Findings appear in the Problems panel as diagnostics (redacted values, never raw secrets).

## Web dashboard

`configtrail-web` serves a local, zero-dependency dashboard rendering the JSON report:

```sh
node packages/configtrail-web/dist/server.js [path] [--port=4173]
# or after build: npx configtrail-web [path]
```

- `/` — HTML dashboard (summary cards + findings with redacted values and suggested fixes)
- `/api/report` — JSON report (same shape as `configtrail check --json`)
- `/api/health` — health check

Pass `?path=/abs/path` to view a different repo.
