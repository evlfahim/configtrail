import { describe, it, expect, afterEach } from 'vitest';
import { createDashboardServer } from './server.js';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import type { Server } from 'node:http';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = join(here, '..', '..', '..', 'fixtures', 'sample-repo');

let server: Server | undefined;
afterEach(() => { server?.close(); server = undefined; });

async function get(port: number, path: string) {
  const res = await fetch(`http://127.0.0.1:${port}${path}`);
  return { status: res.status, text: await res.text(), headers: res.headers };
}

describe('dashboard server', () => {
  it('serves HTML dashboard and JSON report', async () => {
    server = createDashboardServer(fixture);
    await new Promise<void>((r) => server!.listen(0, r));
    const port = (server.address() as any).port;
    const html = await get(port, '/');
    expect(html.status).toBe(200);
    expect(html.text).toContain('ConfigTrail');
    expect(html.text).toContain('total');
    const json = await get(port, '/api/report');
    const report = JSON.parse(json.text);
    expect(report.summary).toBeDefined();
    expect(Array.isArray(report.findings)).toBe(true);
    const health = await get(port, '/api/health');
    expect(JSON.parse(health.text).ok).toBe(true);
  });
  it('returns 404 for missing repo path', async () => {
    server = createDashboardServer('/nonexistent-xyz-123');
    await new Promise<void>((r) => server!.listen(0, r));
    const port = (server.address() as any).port;
    const res = await get(port, '/');
    expect(res.status).toBe(404);
  });
});

describe('server lifecycle', () => {
  it('emits EADDRINUSE error when port is taken', async () => {
    server = createDashboardServer(fixture);
    await new Promise<void>((r) => server!.listen(0, r));
    const port = (server.address() as any).port;
    const second = createDashboardServer(fixture);
    const err = await new Promise<NodeJS.ErrnoException>((r) => {
      second.once('error', r);
      second.listen(port);
    });
    expect(err.code).toBe('EADDRINUSE');
    second.close();
  });
});
