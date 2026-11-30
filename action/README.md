# ConfigTrail GitHub Action

Runs `configtrail check` against a repository and fails the build on drift.

## Usage

```yaml
- uses: <owner>/configtrail/action@v0.1.0
  with:
    path: '.'          # optional, default '.'
    json: 'false'      # optional, machine-readable output
    fix-suggest: 'false'
```

Exit codes: 0 clean, 1 drift (build fails), 2 error.

The action builds the workspace from source (`npm ci` + `npm run build`), then runs the CLI.
