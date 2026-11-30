# ConfigTrail

> A local-first CLI and VS Code extension that diffs your .env files, package.json scripts, CI workflows and feature flags against a pinned baseline and each other, flagging drift and inconsistencies while never printing secret values.

Task: ConfigTrail: local-first config drift checker for apps/services comparing .env, package.json scripts, CI configs and flags; flags inconsistencies without leaking secrets #devtools #vscode #web _(idea from Jarvis)_

## Why it is better than what exists
- driftlint only checks agent context files, not app config
- toolport scans agent setups but not app/service config drift
- ArmConfigurationDrift is Azure-specific and noisy with false positives
- jameskomo/config-drift-checker targets coding-agent setups, not runtime config

## Features
- Parse .env / .env.example / .env.* and package.json scripts, CI workflows (GitHub Actions) and flag configs (env-based flags, LaunchDarkly-style JSON, feature-flag files)
- Secret-safe: values are hashed/redacted (e.g. first 4 chars + length + sha256 prefix), never printed in full
- Drift detection: compare current config vs a pinned baseline (.configtrail/baseline.json) and vs .env.example as the expected shape
- Cross-file consistency: flags referenced in code/CI but missing in .env.example; scripts referenced in CI but missing in package.json; CI env vars vs .env keys
- CI drift: workflow env/secrets vs .env.example keys, duplicated or unused flags
- Machine-readable JSON output plus human-readable report, exit codes for CI gating
- Zero-config npx run, no API keys, no network calls
- VS Code extension wrapping the same core (commands: check, baseline, report)

## Stack
TypeScript/Node (zero runtime deps, npx-runnable) with a thin VS Code extension and a small local web dashboard (optional)

## Becoming a plugin
Core logic lives in a standalone npm package (configtrail-core) with a pure check(repoPath) API; the VS Code extension and web UI are thin wrappers around it, so it can be re-wrapped as a CLI, GitHub Action, or other plugin without touching the core.

## Steps
- [x] 1. Scaffold npm workspace: configtrail-core (pure TS, zero deps), configtrail-cli (npx bin), configtrail-vscode (extension), with vitest tests and a sample fixture repo
- [x] 2. Implement parsers: .env family (with comments/quotes/multiline), package.json scripts, GitHub Actions workflows (env/secrets/scripts), flag sources (env-prefixed flags, flags.json)
- [x] 3. Implement secret redaction: classify values (secret vs non-secret by key name heuristics + .env.example allowlist), hash and truncate, never print raw secret values
- [x] 4. Implement baseline pinning: `configtrail baseline` writes .configtrail/baseline.json; `configtrail check` diffs current vs baseline and vs .env.example
- [x] 5. Implement cross-file consistency checks: CI env vs .env keys, scripts referenced in CI vs package.json, flags used in code vs defined, with severity levels
- [x] 6. Add JSON and human-readable report output plus exit codes (0 clean, 1 drift, 2 error)
- [x] 7. Write CLI: `npx configtrail` runs check, `--baseline`, `--json`, `--fix-suggest`
- [x] 8. Add GitHub Action wrapper (configtrail/action) that runs check and fails the build on drift
- [x] 9. Build VS Code extension: status bar item, command palette (Check drift, Pin baseline), Problems panel diagnostics with redacted values
- [x] 10. Add optional local web dashboard (node server, no deps) rendering the JSON report
- [x] 11. Write README with quickstart, plugin/extension instructions, and how to consume configtrail-core as a library
- [ ] 12. Fix action/action.yml to resolve the CLI path from github.workspace and run npm ci/build from the repo root
- [ ] 13. Make .env.example allowlist not override secret key-name heuristics (e.g. API_KEY stays redacted)
- [ ] 14. Print --fix-suggest suggestions inline per finding in human mode
- [ ] 15. Add EADDRINUSE/graceful-shutdown handling to the web server and a fixture exercising error/warning drift paths
