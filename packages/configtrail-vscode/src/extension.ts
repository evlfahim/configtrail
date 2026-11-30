import * as vscode from 'vscode';
import { check } from 'configtrail-core';

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('configtrail.check', () => {
      const folder = vscode.workspace.workspaceFolders?.[0];
      if (!folder) {
        vscode.window.showErrorMessage('ConfigTrail: no workspace folder open');
        return;
      }
      const result = check({ repoPath: folder.uri.fsPath });
      vscode.window.showInformationMessage(`ConfigTrail: ${result.ok ? 'clean' : 'drift found'}`);
    }),
    vscode.commands.registerCommand('configtrail.baseline', () => {
      vscode.window.showInformationMessage('ConfigTrail: baseline pinning not implemented yet');
    }),
  );
}

export function deactivate(): void {}
