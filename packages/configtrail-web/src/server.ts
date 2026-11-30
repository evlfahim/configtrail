#!/usr/bin/env node
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { check, buildReport, suggestFix, type Report } from 'configtrail-core';

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

function renderHtml(report: Report, repoPath: string): string {
  const s = report.summary;
  const rows = report.findings.map((f) => {
    const icon = f.severity === 'error' ? '✗' : f.severity === 'warning' ? '⚠' : 'ℹ';
    const suggestion = suggestFix(f);
    return `<tr class="sev-${f.severity}">
      <td class="icon">${icon}</td>
      <td><code>${escapeHtml(f.code)}</code></td>
      <td>${escapeHtml(f.message)}${suggestion ? `<div class="suggest">→ ${escapeHtml(suggestion)}</div>` : ''}</td>
    </tr>`;
  }).join('\n');
  const status = report.ok ? '<span class="ok">clean</span>' : '<span class="drift">drift found</span>';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ConfigTrail — ${escapeHtml(repoPath)}</title>
<style>
  :root { color-scheme: light dark; }
  body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; max-width: 960px; margin: 2rem auto; padding: 0 1rem; line-height: 1.5; }
  h1 { font-size: 1.4rem; }
  .meta { color: #888; font-size: 0.85rem; word-break: break-all; }
  .cards { display: flex; gap: 0.75rem; margin: 1.25rem 0; flex-wrap: wrap; }
  .card { border: 1px solid #8884; border-radius: 8px; padding: 0.75rem 1rem; min-width: 90px; text-align: center; }
  .card .n { font-size: 1.6rem; font-weight: 700; }
  .card.err .n { color: #e5484d; } .card.warn .n { color: #f5a524; } .card.info .n { color: #3e9bff; }
  .ok { color: #30a46c; font-weight: 700; } .drift { color: #e5484d; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
  th, td { text-align: left; padding: 0.5rem 0.4rem; border-bottom: 1px solid #8883; vertical-align: top; }
  td.icon { width: 1.5rem; text-align: center; }
  .suggest { color: #30a46c; font-size: 0.8rem; margin-top: 0.25rem; }
  code { background: #8882; padding: 0.1em 0.35em; border-radius: 4px; }
  .empty { color: #30a46c; padding: 1rem 0; }
</style>
</head>
<body>
<h1>ConfigTrail</h1>
<div class="meta">repo: ${escapeHtml(repoPath)} &nbsp;·&nbsp; status: ${status}</div>
<div class="cards">
  <div class="card"><div class="n">${s.total}</div><div>total</div></div>
  <div class="card err"><div class="n">${s.errors}</div><div>errors</div></div>
  <div class="card warn"><div class="n">${s.warnings}</div><div>warnings</div></div>
  <div class="card info"><div class="n">${s.infos}</div><div>info</div></div>
</div>
${report.findings.length === 0 ? '<div class="empty">✓ No findings — config is clean.</div>' : `<table><thead><tr><th></th><th>code</th><th>message</th></tr></thead><tbody>${rows}</tbody></table>`}
</body>
</html>`;
}

export function createDashboardServer(defaultPath: string) {
  return createServer((req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const repoPath = resolve(url.searchParams.get('path') ?? defaultPath);
    if (url.pathname === '/api/health') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    if (!existsSync(repoPath)) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end(`repo path not found: ${repoPath}`);
      return;
    }
    let report: Report;
    try {
      report = buildReport(check({ repoPath }));
    } catch (err) {
      res.writeHead(500, { 'content-type': 'text/plain' });
      res.end(`error: ${err instanceof Error ? err.message : String(err)}`);
      return;
    }
    if (url.pathname === '/api/report') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(report, null, 2));
      return;
    }
    if (url.pathname === '/' || url.pathname === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(renderHtml(report, repoPath));
      return;
    }
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
  });
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${resolve(process.argv[1])}`).href;
if (isMain) {
  const args = process.argv.slice(2);
  const portArg = args.find((a) => a.startsWith('--port='));
  const port = portArg ? Number(portArg.split('=')[1]) : Number(process.env.PORT ?? 4173);
  const pathArg = args.find((a) => !a.startsWith('--')) ?? process.cwd();
  const server = createDashboardServer(pathArg);
  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`configtrail-web: port ${port} is already in use. Use --port=<n> or PORT=<n> to pick another port.`);
      process.exit(2);
    }
    console.error(`configtrail-web: server error: ${err.message}`);
    process.exit(2);
  });
  server.listen(port, () => {
    console.log(`configtrail-web: dashboard at http://127.0.0.1:${port}/ (repo: ${resolve(pathArg)})`);
  });
  const shutdown = (signal: string) => {
    console.log(`\nconfigtrail-web: received ${signal}, shutting down`);
    server.close(() => process.exit(0));
    // force-exit if connections linger
    setTimeout(() => process.exit(0), 2000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}
