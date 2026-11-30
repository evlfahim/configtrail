import * as vscode from 'vscode';
import * as path from 'path';
import { check, writeBaseline, buildReport, type Finding } from 'configtrail-core';

let statusBar: vscode.StatusBarItem;
let diagnostics: vscode.DiagnosticCollection;

function severityFor(f: Finding): vscode.DiagnosticSeverity {
  switch (f.severity) {
    case 'error': return vscode.DiagnosticSeverity.Error;
    case 'warning': return vscode.DiagnosticSeverity.Warning;
    default: return vscode.DiagnosticSeverity.Information;
  }
}

function targetUri(folder: vscode.WorkspaceFolder, code: string): vscode.Uri {
  const root = folder.uri.fsPath;
  const rel =
    code.startsWith('ENV_') || code.startsWith('EXAMPLE_') ? '.env' :
    code.startsWith('SCRIPT_') ? 'package.json' :
    code.startsWith('CI_') || code.startsWith('WORKFLOW_') ? '.github/workflows' :
    code.startsWith('FLAG_') || code.startsWith('CODE_') ? 'flags.json' :
    'package.json';
  const full = path.join(root, rel);
  return vscode.Uri.file(full);
}

function runCheck(): void {
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) {
    vscode.window.showErrorMessage('ConfigTrail: no workspace folder open');
    return;
  }
  const result = check({ repoPath: folder.uri.fsPath });
  const report = buildReport(result);

  diagnostics.clear();
  const byFile = new Map<string, vscode.Diagnostic[]>();
  for (const f of result.findings) {
    const uri = targetUri(folder, f.code);
    const diag = new vscode.Diagnostic(
      new vscode.Range(0, 0, 0, 0),
      `[${f.code}] ${f.message}`,
      severityFor(f)
    );
    diag.source = 'ConfigTrail';
    diag.code = f.code;
    const key = uri.toString();
    if (!byFile.has(key)) byFile.set(key, []);
    byFile.get(key)!.push(diag);
  }
  for (const [key, diags] of byFile) {
    diagnostics.set(vscode.Uri.parse(key), diags);
  }

  const icon = report.ok ? '$(check)' : '$(warning)';
  statusBar.text = `${icon} ConfigTrail: ${report.summary.errors}E ${report.summary.warnings}W ${report.summary.infos}I`;
  statusBar.tooltip = `ConfigTrail: ${report.summary.total} finding(s)`;
  statusBar.backgroundColor = report.ok ? undefined : new vscode.ThemeColor('statusBarItem.warningBackground');

  if (report.ok) {
    vscode.window.showInformationMessage('ConfigTrail: clean');
  } else {
    vscode.window.showWarningMessage(`ConfigTrail: ${report.summary.total} finding(s) (${report.summary.errors} errors, ${report.summary.warnings} warnings)`);
  }
}

export function activate(context: vscode.ExtensionContext): void {
  diagnostics = vscode.languages.createDiagnosticCollection('configtrail');
  statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = 'configtrail.check';
  statusBar.show();
  context.subscriptions.push(diagnostics, statusBar);

  context.subscriptions.push(
    vscode.commands.registerCommand('configtrail.check', runCheck),
    vscode.commands.registerCommand('configtrail.baseline', () => {
      const folder = vscode.workspace.workspaceFolders?.[0];
      if (!folder) {
        vscode.window.showErrorMessage('ConfigTrail: no workspace folder open');
        return;
      }
      try {
        writeBaseline(folder.uri.fsPath);
        vscode.window.showInformationMessage('ConfigTrail: baseline pinned');
        runCheck();
      } catch (err) {
        vscode.window.showErrorMessage(`ConfigTrail: failed to pin baseline: ${err instanceof Error ? err.message : String(err)}`);
      }
    })
  );

  runCheck();
}

export function deactivate(): void {}
