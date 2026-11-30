import type { Finding } from './index.js';

export function suggestFix(finding: Finding): string | undefined {
  const m = finding.message.match(/'([^']+)'/);
  const key = m ? m[1] : undefined;
  switch (finding.code) {
    case 'NO_BASELINE':
      return 'Run `configtrail baseline` to pin the current config as the baseline.';
    case 'ENV_KEY_ADDED':
      return `Add '${key}' to .env.example (and document it) or remove it if unintended.`;
    case 'ENV_KEY_REMOVED':
      return `Restore '${key}' in .env or remove it from the baseline with \`configtrail baseline\`.`;
    case 'ENV_VALUE_CHANGED':
      return `Verify '${key}' is intentional; if so, re-pin with \`configtrail baseline\`.`;
    case 'MISSING_IN_ENV':
      return `Add '${key}' to .env (or remove it from .env.example).`;
    case 'EXTRA_IN_ENV':
      return `Add '${key}' to .env.example or remove it from .env.`;
    case 'SCRIPT_ADDED':
      return `Document '${key}' in .env.example/README or remove it.`;
    case 'SCRIPT_REMOVED':
      return `Restore '${key}' in package.json or re-pin the baseline.`;
    case 'SCRIPT_CHANGED':
      return `Verify the change to '${key}'; if intentional, re-pin with \`configtrail baseline\`.`;
    case 'WORKFLOW_ENV_ADDED':
      return `Add '${key}' to .env.example or remove it from the workflow.`;
    case 'WORKFLOW_ENV_REMOVED':
      return `Restore '${key}' in the workflow or re-pin the baseline.`;
    case 'WORKFLOW_ENV_CHANGED':
      return `Verify the change to '${key}'; if intentional, re-pin the baseline.`;
    case 'FLAG_ADDED':
      return `Document '${key}' in flags.json or .env.example.`;
    case 'FLAG_REMOVED':
      return `Restore '${key}' or re-pin the baseline.`;
    case 'FLAG_CHANGED':
      return `Verify the change to '${key}'; if intentional, re-pin the baseline.`;
    case 'CI_ENV_NOT_IN_ENV':
      return `Add '${key}' to .env.example (and .env) or remove it from the workflow.`;
    case 'ENV_NOT_IN_CI':
      return `Reference '${key}' in CI or remove it from .env.example.`;
    case 'CI_SCRIPT_MISSING':
      return `Add script '${key}' to package.json or fix the workflow reference.`;
    case 'FLAG_USED_NOT_DEFINED':
      return `Define '${key}' in .env.example or flags.json.`;
    case 'CODE_ENV_NOT_DEFINED':
      return `Define '${key}' in .env.example or flags.json.`;
    case 'FLAG_UNUSED':
      return `Remove '${key}' or reference it in code/CI.`;
    default:
      return undefined;
  }
}
