# ConfigTrail

Local-first config drift checker for apps/services: diffs .env files, package.json scripts, CI workflows and feature flags against a pinned baseline and each other, flagging drift without printing secret values.

## Layout
- `packages/configtrail-core` — pure TypeScript, zero runtime deps. Exposes `check({ repoPath })`.
- `packages/configtrail-cli` — `configtrail` bin (npx-runnable).
- `packages/configtrail-vscode` — VS Code extension wrapping the core.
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

## Status
Steps 1-7 complete: parsers, redaction, baseline pinning, cross-file consistency, JSON/human reports and the CLI (`check`, `baseline`, `--json`, `--fix-suggest`).
