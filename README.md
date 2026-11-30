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
node packages/configtrail-cli/dist/cli.js fixtures/sample-repo
```

## Status
Step 1 (scaffold) complete. Parsers, redaction, baseline, consistency checks and reports land in later steps.
