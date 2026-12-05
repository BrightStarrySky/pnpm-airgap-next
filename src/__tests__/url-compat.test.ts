import { describe, it, expect } from 'vitest';
import nodeUrl from 'node:url';

// Importing the module installs the shim as a side effect — that is its API.
import '../utils/url-compat.js';

/**
 * The DEP0169 shim must be a drop-in for the legacy parser: `form-data`,
 * `proxy-from-env` and `follow-redirects` read the legacy field shape, so a
 * WHATWG-only object would break them silently.
 */
describe('legacy url.parse compatibility shim', () => {
  type LegacyParse = (input: string) => Record<string, unknown>;
  const legacyParse = nodeUrl.parse as unknown as LegacyParse;

  it('exposes the legacy field shape', () => {
    const parsed = legacyParse('http://user:pass@example.com:8080/path?q=1#frag');

    expect(parsed).toMatchObject({
      href: 'http://user:pass@example.com:8080/path?q=1#frag',
      protocol: 'http:',
      auth: 'user:pass',
      host: 'example.com:8080',
      hostname: 'example.com',
      port: '8080',
      pathname: '/path',
      path: '/path?q=1',
      search: '?q=1',
      query: 'q=1',
      hash: '#frag',
      slashes: true,
    });
  });

  it('reports no auth and an empty port for a plain URL', () => {
    const parsed = legacyParse('https://registry.npmjs.org/lodash');

    expect(parsed).toMatchObject({
      auth: null,
      port: '',
      pathname: '/lodash',
      search: '',
      query: '',
      hash: '',
    });
  });

  it('returns an empty object for input it cannot parse instead of throwing', () => {
    expect(legacyParse('/not-an-absolute-url')).toEqual({});
  });

  it('does not go through the deprecated legacy parser', () => {
    // A DEP0169 warning is emitted (asynchronously, on nextTick) the first time
    // the legacy parser runs in a process. Capture warnings across a tick.
    const warnings: Array<Error & { code?: string }> = [];
    const onWarning = (warning: Error & { code?: string }) => warnings.push(warning);
    process.on('warning', onWarning);

    legacyParse('https://example.com/probe');

    return new Promise<void>((resolve) => {
      setImmediate(() => {
        process.removeListener('warning', onWarning);
        expect(warnings.find((warning) => warning.code === 'DEP0169')).toBeUndefined();
        resolve();
      });
    });
  });
});
