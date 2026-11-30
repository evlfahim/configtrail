# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-12-01

Initial release.

### Added
- `configtrail-core`: pure, zero-dependency TypeScript core with a pure `check(repoPath)` API.
- Parsers for `.env` / `.env.example` / `.env.*` (comments, quotes, `export` prefix, multiline), `package.json` scripts, GitHub Actions workflows (env/secrets/`npm run` references) and flag sources (env-prefixed flags, `flags.json` LaunchDarkly-style JSON).
- Secret-safe redaction: key-name heuristics (`secret`, `token`, `password`, `api_key`, …); secrets are never printed in full — only the first 4 characters, the length and a sha256 prefix.
- Baseline pinning (`configtrail baseline` writes `.configtrail/baseline.json`) and drift diffing vs baseline and vs `.env.example`.
- Cross-file consistency checks: CI env vs `.env` keys, scripts referenced in CI vs `package.json`, flags used in code vs defined, with severity levels.
- Machine-readable JSON output plus human-readable report; exit codes 0 clean / 1 drift / 2 error.
- `configtrail` CLI (npx-runnable): `check`, `baseline`, `--json`, `--fix-suggest`.
- GitHub Action wrapper (`action/`) that fails the build on drift.
- VS Code extension: status bar item, command palette (Check drift, Pin baseline), Problems panel diagnostics with redacted values.
- Optional local web dashboard (`configtrail-web`): HTML report, `/api/report`, `/api/health`, EADDRINUSE handling and graceful shutdown.
- Fixture repos (`sample-repo`, `error-warning-repo`) and a vitest suite covering parsers, redaction, baseline, consistency, reporting, suggestions, CLI and web server.
