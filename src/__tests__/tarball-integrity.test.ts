/**
 * downloadTarball 的完整性校验：lockfile 里的 integrity 必须真正被比对。
 */

import crypto from 'crypto';
import fs from 'fs-extra';
import http from 'http';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { downloadTarball, parseIntegrity } from '../core/tarball.js';
import { Status } from '../types.js';

const sri = (buf: Buffer): string => `sha512-${crypto.createHash('sha512').update(buf).digest('base64')}`;

let tmpDir: string;
let server: http.Server | null = null;
let baseUrl = '';
let hits = 0;

function listen(payload: Buffer): Promise<void> {
  hits = 0;
  return new Promise((resolve) => {
    server = http.createServer((_req, res) => {
      hits++;
      res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': payload.length });
      res.end(payload);
    });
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
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tarball-integrity-'));
});

afterEach(async () => {
  await closeServer();
  await fs.remove(tmpDir);
});

describe('parseIntegrity', () => {
  test('取出第一个受支持的算法，忽略无法识别的前缀', () => {
    expect(parseIntegrity('sha512-abc+/==')).toEqual({ algorithm: 'sha512', digest: 'abc+/==' });
    expect(parseIntegrity('md5-xxx sha256-yyy')).toEqual({ algorithm: 'sha256', digest: 'yyy' });
    expect(parseIntegrity('sha999-nope')).toBeNull();
    expect(parseIntegrity('')).toBeNull();
    expect(parseIntegrity(null)).toBeNull();
  });
});

describe('downloadTarball 完整性校验', () => {
  test('内容与 integrity 不符：ERROR，且不留下文件', async () => {
    const payload = Buffer.from('payload-the-registry-actually-serves');
    await listen(payload);
    const out = path.join(tmpDir, 'mismatch-1.0.0.tgz');
    const wrong = sri(Buffer.from('something-else-entirely'));

    const result = await downloadTarball(`${baseUrl}/mismatch-1.0.0.tgz`, out, { integrity: wrong });

    expect(result.status).toBe(Status.ERROR);
    expect(result.error).toContain('integrity');
    expect(await fs.pathExists(out)).toBe(false);
  }, 10_000);

  test('内容与 integrity 相符：SUCCESS', async () => {
    const payload = Buffer.from('payload-the-registry-actually-serves');
    await listen(payload);
    const out = path.join(tmpDir, 'match-1.0.0.tgz');

    const result = await downloadTarball(`${baseUrl}/match-1.0.0.tgz`, out, { integrity: sri(payload) });

    expect(result.status).toBe(Status.SUCCESS);
    expect(result.size).toBe(payload.length);
  }, 10_000);

  test('已存在且哈希相符：SKIPPED，不发请求', async () => {
    const payload = Buffer.from('already-on-disk-and-correct');
    await listen(payload);
    const out = path.join(tmpDir, 'cached-ok-1.0.0.tgz');
    await fs.writeFile(out, payload);

    const result = await downloadTarball(`${baseUrl}/cached-ok-1.0.0.tgz`, out, { integrity: sri(payload) });

    expect(result.status).toBe(Status.SKIPPED);
    expect(hits).toBe(0);
  }, 10_000);

  test('已存在但哈希不符：丢弃本地文件并重新下载', async () => {
    const payload = Buffer.from('the-good-bytes');
    await listen(payload);
    const out = path.join(tmpDir, 'cached-bad-1.0.0.tgz');
    await fs.writeFile(out, 'a stale half-download');

    const result = await downloadTarball(`${baseUrl}/cached-bad-1.0.0.tgz`, out, { integrity: sri(payload) });

    expect(result.status).toBe(Status.SUCCESS);
    expect(hits).toBe(1);
    expect((await fs.readFile(out)).toString()).toBe(payload.toString());
  }, 10_000);

  test('没有 integrity：行为不变，直接 SUCCESS', async () => {
    const payload = Buffer.from('no-hash-to-check');
    await listen(payload);
    const out = path.join(tmpDir, 'nohash-1.0.0.tgz');

    const result = await downloadTarball(`${baseUrl}/nohash-1.0.0.tgz`, out, {});

    expect(result.status).toBe(Status.SUCCESS);
  }, 10_000);
});
