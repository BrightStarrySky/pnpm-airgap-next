/**
 * publish 遇到 409（版本已存在）时必须比对哈希：
 * 「存在」不等于「同一份字节」。
 */

import crypto from 'crypto';
import fs from 'fs-extra';
import http from 'http';
import os from 'os';
import path from 'path';
import * as tar from 'tar';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { publishPackage } from '../core/publisher.js';
import { clearExistenceCache } from '../core/registry.js';
import { clearAuthCache } from '../utils/http.js';
import { Status } from '../types.js';

let tmpDir: string;
let server: http.Server | null = null;
let baseUrl = '';
let remoteIntegrity = '';

/** A minimal publishable .tgz. */
async function makeTarball(): Promise<string> {
  const src = fs.mkdtempSync(path.join(tmpDir, 'src-'));
  fs.mkdirSync(path.join(src, 'package'), { recursive: true });
  fs.writeFileSync(
    path.join(src, 'package', 'package.json'),
    JSON.stringify({ name: 'testpkg', version: '1.0.0' })
  );
  const out = path.join(tmpDir, 'testpkg-1.0.0.tgz');
  await tar.c({ gzip: true, file: out, cwd: src, portable: true }, ['package']);
  return out;
}

function startRegistry(): Promise<void> {
  return new Promise((resolve) => {
    server = http.createServer((req, res) => {
      if (req.method === 'PUT') {
        res.writeHead(409, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: 'this package is already present' }));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(
        JSON.stringify({
          name: 'testpkg',
          'dist-tags': { latest: '1.0.0' },
          versions: {
            '1.0.0': {
              name: 'testpkg',
              version: '1.0.0',
              dist: { tarball: `${baseUrl}/testpkg/-/testpkg-1.0.0.tgz`, integrity: remoteIntegrity },
            },
          },
        })
      );
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server!.address() as { port: number };
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
}

beforeEach(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'publish-integrity-'));
  remoteIntegrity = '';
  clearAuthCache();
  clearExistenceCache();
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

describe('publishPackage 在 409 时比对哈希', () => {
  test('目标 registry 上同版本字节不同：ERROR，不当作成功跳过', async () => {
    // sha512 of something that is definitely not our tarball
    remoteIntegrity = `sha512-${crypto.createHash('sha512').update('another build entirely').digest('base64')}`;
    const tarball = await makeTarball();

    const result = await publishPackage(tarball, baseUrl, { maxRetries: 1 });

    expect(result.status).toBe(Status.ERROR);
    expect(result.error).toContain('INTEGRITY CONFLICT');
  }, 20_000);

  test('目标 registry 上同版本字节一致：SKIPPED（真幂等）', async () => {
    const tarball = await makeTarball();
    remoteIntegrity = `sha512-${crypto.createHash('sha512').update(await fs.readFile(tarball)).digest('base64')}`;

    const result = await publishPackage(tarball, baseUrl, { maxRetries: 1 });

    expect(result.status).toBe(Status.SKIPPED);
  }, 20_000);

  test('目标 registry 没有声明 integrity：无法比对，按原行为 SKIPPED', async () => {
    remoteIntegrity = '';
    const tarball = await makeTarball();

    const result = await publishPackage(tarball, baseUrl, { maxRetries: 1 });

    expect(result.status).toBe(Status.SKIPPED);
  }, 20_000);
});
