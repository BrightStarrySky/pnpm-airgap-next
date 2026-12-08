/**
 * sync 在源 registry 不返回 `time` 时的行为：
 * 既不能静默忽略 --since，也不能把 --max-versions 变成「按对象键序取前 N 个」。
 */

import fs from 'fs-extra';
import http from 'http';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { syncRegistries } from '../commands/sync.js';

let tmpDir: string;
let server: http.Server | null = null;
let baseUrl = '';

const PAYLOAD = Buffer.from('fake tarball bytes');

/** A registry that serves versions 1.0.0 and 2.0.0 with NO `time` map. */
function startRegistryWithTime(withTime: boolean): Promise<void> {
  return new Promise((resolve) => {
    server = http.createServer((req, res) => {
      const url = req.url ?? '';
      if (url.endsWith('.tgz')) {
        res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': PAYLOAD.length });
        res.end(PAYLOAD);
        return;
      }
      const body: Record<string, unknown> = {
        name: 'testpkg',
        'dist-tags': { latest: '2.0.0' },
        versions: {
          '1.0.0': { name: 'testpkg', version: '1.0.0', dist: { tarball: `${baseUrl}/testpkg/-/testpkg-1.0.0.tgz` } },
          '2.0.0': { name: 'testpkg', version: '2.0.0', dist: { tarball: `${baseUrl}/testpkg/-/testpkg-2.0.0.tgz` } },
        },
      };
      if (withTime) {
        body.time = { '1.0.0': '2020-01-01T00:00:00.000Z', '2.0.0': '2026-06-01T00:00:00.000Z' };
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server!.address() as { port: number };
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
}

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-time-'));
});

afterEach(async () => {
  if (server) {
    const s = server;
    server = null;
    await new Promise<void>((r) => s.close(() => r()));
  }
  await fs.remove(tmpDir);
});

describe('sync 在缺少 time 元数据时', () => {
  test('--since 无法过滤：全部同步，并在报告里点明（不静默）', async () => {
    await startRegistryWithTime(false);
    const outputDir = path.join(tmpDir, 'out');

    await syncRegistries({
      sourceRegistry: baseUrl,
      outputDir,
      packageList: 'testpkg',
      sinceDate: '2026-01-01',
      downloadOnly: true,
      concurrency: 1,
    });

    const report = await fs.readJson(path.join(outputDir, 'sync-report.json'));
    expect(report.timeFilterUnavailable).toContain('testpkg');
    // 无法判断新旧时保守地全部下载
    expect(await fs.pathExists(path.join(outputDir, 'testpkg-1.0.0.tgz'))).toBe(true);
    expect(await fs.pathExists(path.join(outputDir, 'testpkg-2.0.0.tgz'))).toBe(true);
  }, 30_000);

  test('--max-versions 缺 time 时按版本号取最新，而不是按对象键序', async () => {
    await startRegistryWithTime(false);
    const outputDir = path.join(tmpDir, 'out');

    await syncRegistries({
      sourceRegistry: baseUrl,
      outputDir,
      packageList: 'testpkg',
      maxVersions: 1,
      downloadOnly: true,
      concurrency: 1,
    });

    expect(await fs.pathExists(path.join(outputDir, 'testpkg-2.0.0.tgz'))).toBe(true);
    expect(await fs.pathExists(path.join(outputDir, 'testpkg-1.0.0.tgz'))).toBe(false);
  }, 30_000);

  test('有 time 时行为不变：--since 正常过滤', async () => {
    await startRegistryWithTime(true);
    const outputDir = path.join(tmpDir, 'out');

    await syncRegistries({
      sourceRegistry: baseUrl,
      outputDir,
      packageList: 'testpkg',
      sinceDate: '2026-01-01',
      downloadOnly: true,
      concurrency: 1,
    });

    expect(await fs.pathExists(path.join(outputDir, 'testpkg-2.0.0.tgz'))).toBe(true);
    expect(await fs.pathExists(path.join(outputDir, 'testpkg-1.0.0.tgz'))).toBe(false);
  }, 30_000);
});
