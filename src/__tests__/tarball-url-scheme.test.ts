/**
 * buildVersionManifest 写进 manifest 的 dist.tarball 必须沿用 registry 的协议。
 * 之前它无条件把 https 降级成 http —— 对当前纯 http 的内网 Nexus 是 no-op，
 * 但一旦 registry 换成 https（反向代理），下游就会拿到一批拉不到的明文地址。
 */

import { describe, expect, test } from 'vitest';
import { buildVersionManifest } from '../core/publisher.js';
import type { TarballContents } from '../core/tarball.js';

const CONTENTS: TarballContents = {
  manifest: { name: 'testpkg', version: '1.0.0' } as TarballContents['manifest'],
};

function tarballUrlOf(registryUrl: string): string {
  const { manifest } = buildVersionManifest(CONTENTS, Buffer.from('bytes'), registryUrl);
  return (manifest.dist as { tarball: string }).tarball;
}

describe('buildVersionManifest 的 dist.tarball 协议', () => {
  test('https registry → https tarball URL（不降级）', () => {
    expect(tarballUrlOf('https://registry.example.com/')).toBe(
      'https://registry.example.com/testpkg/-/testpkg-1.0.0.tgz'
    );
  });

  test('http registry → http tarball URL（行为不变）', () => {
    expect(tarballUrlOf('http://localhost:4873')).toBe('http://localhost:4873/testpkg/-/testpkg-1.0.0.tgz');
  });

  test('带路径前缀的 registry（Nexus 形态）前缀保留', () => {
    expect(tarballUrlOf('https://nexus.example.com/repository/npm-hosted/')).toBe(
      'https://nexus.example.com/repository/npm-hosted/testpkg/-/testpkg-1.0.0.tgz'
    );
  });
});
