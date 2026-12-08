/**
 * fetch 层：lockfile 里的 integrity 必须一路传到下载层并被真正比对。
 * 这一层验证的是接线（fetch.ts -> downloadPackage -> downloadTarball），
 * 下载层自身的行为由 tarball-integrity.test.ts 覆盖。
 */

import crypto from 'crypto';
import fs from 'fs-extra';
import http from 'http';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { fetchDependencies } from '../commands/fetch.js';

const PAYLOAD = Buffer.from('the exact bytes this fake registry serves');
const GOOD = `sha512-${crypto.createHash('sha512').update(PAYLOAD).digest('base64')}`;
const BAD = `sha512-${crypto.createHash('sha512').update('different bytes').digest('base64')}`;

let tmpDir: string;
let server: http.Server | null = null;
let baseUrl = '';

function startRegistry(): Promise<void> {
  return new Promise((resolve) => {
    server = http.createServer((req, res) => {
      if (req.url?.endsWith('.tgz')) {
        res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': PAYLOAD.length });
        res.end(PAYLOAD);
        return;
      }
      res.writeHead(404);
      res.end('not found');
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server!.address() as { port: number };
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
}

function writeLockfile(integrity: string): string {
  const lockfilePath = path.join(tmpDir, 'pnpm-lock.yaml');
  fs.writeFileSync(
    lockfilePath,
    [
      "lockfileVersion: '9.0'",
      '',
      'importers:',
      '  .:',
      '    dependencies:',
      '      testpkg:',
      '        specifier: 1.0.0',
      '        version: 1.0.0',
      '',
      'packages:',
      '',
      '  testpkg@1.0.0:',
      `    resolution: {integrity: ${integrity}}`,
      '',
      'snapshots:',
      '',
      '  testpkg@1.0.0: {}',
      '',
    ].join('\n')
  );
  return lockfilePath;
}

beforeEach(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fetch-integrity-'));
  await startRegistry();
});

afterEach(async () => {
  if (server) {
    const s = server;
    server = null;
    await new Promise<void>((r) => s.close(() => r()));
  }
  await fs.remove(tmpDir);
});

describe('fetchDependencies 使用 lockfile 的 integrity', () => {
  test('哈希相符：下载成功', async () => {
    const lockfilePath = writeLockfile(GOOD);
    const outputDir = path.join(tmpDir, 'packages');

    const result = await fetchDependencies({
      lockfilePath,
      outputDir,
      registryUrl: baseUrl,
      concurrency: 1,
    });

    expect(result.success).toBe(true);
    expect(result.downloaded).toBe(1);
    expect(await fs.pathExists(path.join(outputDir, 'testpkg-1.0.0.tgz'))).toBe(true);
  }, 20_000);

  test('哈希不符：该包记为失败，且不留下文件', async () => {    const lockfilePath = writeLockfile(BAD);
    const outputDir = path.join(tmpDir, 'packages');

    const result = await fetchDependencies({
      lockfilePath,
      outputDir,
      registryUrl: baseUrl,
      concurrency: 1,
    });

    expect(result.success).toBe(false);
    expect(result.failed).toBe(1);
    expect(result.errors[0].error).toContain('integrity');
    expect(await fs.pathExists(path.join(outputDir, 'testpkg-1.0.0.tgz'))).toBe(false);
  }, 20_000);

  test('metadata.json 记录每个包的 integrity（供后续核对）', async () => {
    const lockfilePath = writeLockfile(GOOD);
    const outputDir = path.join(tmpDir, 'packages');

    await fetchDependencies({ lockfilePath, outputDir, registryUrl: baseUrl, concurrency: 1 });

    const metadata = await fs.readJson(path.join(outputDir, 'metadata.json'));
    expect(metadata.packages).toHaveLength(1);
    expect(metadata.packages[0]).toMatchObject({ name: 'testpkg', version: '1.0.0', integrity: GOOD });
  }, 20_000);
});
