/**
 * Smoke test for the built CLI artifact (`dist/cli.cjs`).
 *
 * The version string is baked into the bundle at build time:
 *   - tsup.config.ts:30-31 defines `process.env.npm_package_version` as the
 *     literal read from package.json (tsup.config.ts:4);
 *   - src/cli.ts:25 falls back to the hardcoded string '2.6.0'.
 *
 * So a regression in the build config (a broken `readFileSync`, a dropped
 * `define`, a changed entry) does not fail the build — it silently degrades
 * the shipped CLI to the fallback version. Asserting exit code 0 alone (what
 * CI used to do) cannot catch that; asserting the exact version can.
 *
 * The `npm_package_version` variable is stripped from the child environment so
 * that the baked-in literal is the only possible source of the answer: when
 * this test runs under `pnpm test`, pnpm injects that variable and a
 * non-injected bundle would otherwise read it at runtime and pass for the
 * wrong reason.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const cliEntry = join(repoRoot, 'dist', 'cli.cjs');
const pkg = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf-8')) as { version: string };

/** Inputs whose content is reflected in the bundle; a newer one invalidates it. */
const BUILD_INPUTS = ['package.json', 'tsconfig.json', 'tsup.config.ts', 'src/cli.ts'];
// Optional probe inside a try/catch (debug -> supports-color); everything else must be inlined.
const OPTIONAL_REQUIRES: ReadonlySet<string> = new Set(['supports-color']);

function artifactIsStale(): boolean {
  if (!existsSync(cliEntry)) return true;
  const artifactMtime = statSync(cliEntry).mtimeMs;
  return BUILD_INPUTS.some((file) => statSync(join(repoRoot, file)).mtimeMs > artifactMtime);
}

function build(): void {
  const isWindows = process.platform === 'win32';
  const result = spawnSync(isWindows ? 'pnpm.cmd' : 'pnpm', ['build'], {
    cwd: repoRoot,
    encoding: 'utf-8',
    shell: isWindows,
    timeout: 300_000,
  });
  if (result.status !== 0) {
    throw new Error(
      `pnpm build failed (exit ${result.status ?? 'null'})\n` +
        `--- stdout ---\n${result.stdout ?? ''}\n--- stderr ---\n${result.stderr ?? ''}`
    );
  }
}

function runCli(entry: string) {
  const env = { ...process.env };
  delete env.npm_package_version;
  return spawnSync(process.execPath, [entry, '--version'], {
    cwd: repoRoot,
    encoding: 'utf-8',
    env,
    timeout: 120_000,
  });
}

beforeAll(() => {
  if (artifactIsStale()) build();
}, 300_000);

describe('built CLI (dist/cli.cjs)', () => {
  it('reports the version baked in at build time', () => {
    const result = runCli(cliEntry);
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe(pkg.version);
  });

  it('keeps the shebang banner so the published bin stays executable', () => {
    const firstLine = readFileSync(cliEntry, 'utf-8').split('\n', 1)[0];
    expect(firstLine).toBe('#!/usr/bin/env node');
  });

  it('inlines every dependency: only Node builtins are required at runtime', () => {
    const bundle = readFileSync(cliEntry, 'utf-8');
    const specifiers = [...bundle.matchAll(/\brequire\(\s*['"]([^'"]+)['"]\s*\)/g)].map((match) => match[1]);
    const builtins = new Set(builtinModules);
    const external = [...new Set(specifiers)].filter(
      (specifier) =>
        !specifier.startsWith('node:') &&
        !builtins.has(specifier) &&
        !specifier.startsWith('.') &&
        !OPTIONAL_REQUIRES.has(specifier)
    );
    expect(external).toEqual([]);
  });

  it('still starts when copied outside the repository', () => {
    // Portable startup, not isolation: if the machine's home directory holds a
    // node_modules, Node resolves up the tree from the temp copy as well. The
    // require() inventory above is what proves the bundle needs nothing.
    const dir = mkdtempSync(join(tmpdir(), 'pnpm-airgap-cli-'));
    try {
      const copy = join(dir, 'cli.cjs');
      copyFileSync(cliEntry, copy);
      const result = runCli(copy);
      expect(result.status).toBe(0);
      expect(result.stdout.trim()).toBe(pkg.version);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
