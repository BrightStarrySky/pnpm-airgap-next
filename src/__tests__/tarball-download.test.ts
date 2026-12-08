/**
 * downloadTarball: 断连 / 正常 / 非 200 / 已存在 四条路径。
 */

import fs from 'fs-extra';
import http from 'http';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { downloadTarball } from '../core/tarball.js';
import { Status } from '../types.js';

let tmpDir: string;
let server: http.Server | null = null;
let baseUrl = '';

function listen(handler: http.RequestListener): Promise<void> {
  return new Promise((resolve) => {
    server = http.createServer(handler);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server!.address() as { port: number };
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
}

async function closeServer(): Promise<void> {
  if (!server) return;
  const s = server;
  server = null;
  await new Promise<void>((resolve) => s.close(() => resolve()));
}

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tarball-download-'));
});

afterEach(async () => {
  await closeServer();
  await fs.remove(tmpDir);
});

describe('downloadTarball', () => {
  test('响应体中途断连：在限定时间内落到 ERROR，且不留残文件', async () => {
    // 声称 1000 字节，只发 100 字节后立刻 RST。修复前这里永远不 settle。
    await listen((_req, res) => {
      res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': 1000 });
      res.write(Buffer.alloc(100, 0x41));
      setTimeout(() => res.socket?.destroy(), 50);
    });

    const out = path.join(tmpDir, 'aborted-1.0.0.tgz');
    const outcome = await Promise.race([
      downloadTarball(`${baseUrl}/aborted-1.0.0.tgz`, out, {}).then(
        (r) => ({ kind: 'result' as const, status: r.status, error: r.error }),
        (e: Error) => ({ kind: 'threw' as const, status: undefined, error: e.message })
      ),
      new Promise<{ kind: 'timeout'; status: undefined; error: undefined }>((resolve) =>
        setTimeout(() => resolve({ kind: 'timeout', status: undefined, error: undefined }), 3_000)
      ),
    ]);

    expect(outcome.kind).not.toBe('timeout');
    expect(outcome.status).toBe(Status.ERROR);
    expect(await fs.pathExists(out)).toBe(false);
  }, 10_000);

  test('正常下载：SUCCESS，size 等于实际字节数', async () => {
    const payload = Buffer.from('0123456789abcdef');
    await listen((_req, res) => {
      res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': payload.length });
      res.end(payload);
    });

    const out = path.join(tmpDir, 'ok-1.0.0.tgz');
    const result = await downloadTarball(`${baseUrl}/ok-1.0.0.tgz`, out, {});

    expect(result.status).toBe(Status.SUCCESS);
    expect(result.size).toBe(payload.length);
    expect((await fs.stat(out)).size).toBe(payload.length);
  }, 10_000);

  test('非 200：ERROR，错误信息带状态码，且不留文件', async () => {
    await listen((_req, res) => {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
    });

    const out = path.join(tmpDir, 'missing-1.0.0.tgz');
    const result = await downloadTarball(`${baseUrl}/missing-1.0.0.tgz`, out, {});

    expect(result.status).toBe(Status.ERROR);
    expect(result.error).toContain('404');
    expect(await fs.pathExists(out)).toBe(false);
  }, 10_000);

  test('已存在：SKIPPED，不发请求', async () => {
    let hits = 0;
    await listen((_req, res) => {
      hits++;
      res.writeHead(200);
      res.end('should not be fetched');
    });

    const out = path.join(tmpDir, 'cached-1.0.0.tgz');
    await fs.writeFile(out, 'already here');
    const result = await downloadTarball(`${baseUrl}/cached-1.0.0.tgz`, out, {});

    expect(result.status).toBe(Status.SKIPPED);
    expect(hits).toBe(0);
  }, 10_000);
});
