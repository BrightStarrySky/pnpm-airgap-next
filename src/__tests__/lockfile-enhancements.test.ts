import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'fs-extra';
import os from 'os';
import path from 'path';
import { parseLockfile, scopeMatches } from '../core/lockfile.js';

/**
 * The multi-document / exclusion / scope-routing behaviour of the lockfile
 * parser. Each case is pinned against a lockfile that reproduces the shape a
 * real project produces, because the failure being prevented (pnpm 11/12
 * writing two YAML documents into one file) is invisible until a real
 * `pnpm install` produces it.
 */
describe('parseLockfile enhancements', () => {
  let tmpDir: string;

  beforeAll(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'airgap-lockfile-'));
  });

  afterAll(async () => {
    await fs.remove(tmpDir);
  });

  const writeLockfile = async (name: string, content: string): Promise<string> => {
    const file = path.join(tmpDir, name);
    await fs.writeFile(file, content, 'utf8');
    return file;
  };

  // pnpm 11/12: document 1 = pnpm bootstrap toolchain, document 2 = project closure.
  const multiDocumentLockfile = `lockfileVersion: '9.0'

packageManagerDependencies:
  pnpm:
    resolution: {integrity: sha512-pnpm-toolchain}

packages:
  '@pnpm/cli-utils@5.0.0':
    resolution: {integrity: sha512-cli-utils}

snapshots:
  '@pnpm/cli-utils@5.0.0': {}
---
lockfileVersion: '9.0'

settings:
  autoInstallPeers: true

dependencies:
  lodash:
    specifier: ^4.17.21
    version: 4.17.21

packages:
  lodash@4.17.21:
    resolution: {integrity: sha512-lodash}

  '@hearglobal/ui@2.0.0':
    resolution: {integrity: sha512-hear-ui}

  '@myorg/utils@1.2.0':
    resolution: {integrity: sha512-myorg-utils}

  '@other/pkg@3.0.0':
    resolution: {integrity: sha512-other}

snapshots:
  lodash@4.17.21: {}
  '@hearglobal/ui@2.0.0': {}
  '@myorg/utils@1.2.0': {}
  '@other/pkg@3.0.0': {}
`;

  it('merges every document of a multi-document lockfile', async () => {
    const file = await writeLockfile('multi.yaml', multiDocumentLockfile);
    const { packages } = await parseLockfile(file, {
      registryUrl: 'https://registry.npmjs.org',
    });

    // Both documents contribute: the bootstrap toolchain from document 1, the
    // project closure from document 2.
    expect(packages.has('@pnpm/cli-utils@5.0.0')).toBe(true);
    expect(packages.has('lodash@4.17.21')).toBe(true);
    expect(packages.has('@hearglobal/ui@2.0.0')).toBe(true);
    // Keys present in both `packages` and `snapshots` are counted once, and the
    // snapshot pass reports them as neither duplicates nor new packages.
    expect(packages.size).toBe(5);
  });

  it('keeps single-document lockfiles working unchanged', async () => {
    const single = `lockfileVersion: '6.0'

packages:
  lodash@4.17.21:
    resolution: {integrity: sha512-lodash}
`;
    const file = await writeLockfile('single.yaml', single);
    const { packages, lockfileVersion } = await parseLockfile(file, {
      registryUrl: 'https://registry.npmjs.org',
    });

    expect(lockfileVersion).toBe('6.0');
    expect(packages.size).toBe(1);
    expect(packages.get('lodash@4.17.21')?.tarballUrl).toBe(
      'https://registry.npmjs.org/lodash/-/lodash-4.17.21.tgz'
    );
  });

  it('excludes packages by scope and by exact name', async () => {
    const file = await writeLockfile('exclude.yaml', multiDocumentLockfile);
    const { packages, skipped } = await parseLockfile(file, {
      registryUrl: 'https://registry.npmjs.org',
      excludeScopes: ['@hearglobal'],
      excludePackages: ['lodash'],
    });

    expect(packages.has('@hearglobal/ui@2.0.0')).toBe(false);
    expect(packages.has('lodash@4.17.21')).toBe(false);
    // Unrelated scopes and the routed scope survive.
    expect(packages.has('@myorg/utils@1.2.0')).toBe(true);
    expect(packages.has('@other/pkg@3.0.0')).toBe(true);
    // Exclusions are reported separately, not folded into another bucket:
    // lodash hits packages+snapshots, @hearglobal/ui does too.
    expect(skipped.excluded).toBe(4);
  });

  it('routes a scope to its own registry for both tarball URL and auth', async () => {
    const file = await writeLockfile('routes.yaml', multiDocumentLockfile);
    const { packages } = await parseLockfile(file, {
      registryUrl: 'https://registry.npmjs.org',
      scopeRegistries: { '@myorg': 'https://nexus.internal/repository/npm-myorg' },
    });

    const routed = packages.get('@myorg/utils@1.2.0');
    expect(routed?.registryUrl).toBe('https://nexus.internal/repository/npm-myorg');
    expect(routed?.tarballUrl).toBe(
      'https://nexus.internal/repository/npm-myorg/@myorg%2futils/-/utils-1.2.0.tgz'
    );

    const unrouted = packages.get('lodash@4.17.21');
    expect(unrouted?.registryUrl).toBe('https://registry.npmjs.org');
    expect(unrouted?.tarballUrl).toBe('https://registry.npmjs.org/lodash/-/lodash-4.17.21.tgz');
  });

  it('matches a scope without matching a same-prefixed other scope', () => {
    expect(scopeMatches('@myorg/utils', '@myorg')).toBe(true);
    expect(scopeMatches('@myorg', '@myorg')).toBe(true);
    expect(scopeMatches('@myorg-extra/utils', '@myorg')).toBe(false);
    expect(scopeMatches('lodash', '@myorg')).toBe(false);
  });

  it('rejects an unparsable lockfile with a clear error', async () => {
    const file = await writeLockfile('broken.yaml', 'lockfileVersion: [unclosed\n  - : :\n');
    await expect(parseLockfile(file)).rejects.toThrow(/解析 lockfile 失败/);
  });
});
