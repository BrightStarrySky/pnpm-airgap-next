/**
 * Legacy `url.parse()` compatibility shim.
 *
 * Node 18+ marks the legacy `url.parse()` API as deprecated (DEP0169) and
 * prints a warning the first time it is called. Three transitive dependencies
 * of axios — `form-data`, `proxy-from-env` and `follow-redirects` — still call
 * it, so every CLI run that uploads a tarball emits the warning. The warning is
 * noise for an air-gapped operator: it points at code they cannot change and
 * says nothing about the run that is actually failing or succeeding.
 *
 * Instead of suppressing stderr, the parser itself is replaced before any
 * dependency loads: `require('url').parse` becomes a WHATWG `new URL()` based
 * implementation that returns the same field shape the legacy parser returned.
 * No legacy code path runs, so no warning is produced — and every consumer
 * keeps working because the object it receives still has `href / protocol /
 * auth / host / hostname / port / pathname / path / search / query / hash /
 * slashes`.
 *
 * Importing this module is the whole API: `import './utils/url-compat.js'`
 * must be the FIRST import of the CLI entry so the patch lands before
 * follow-redirects is even defined.
 */

import nodeUrl from 'node:url';

interface LegacyParsedUrl {
  href: string;
  protocol: string;
  auth: string | null;
  host: string;
  hostname: string;
  port: string;
  pathname: string;
  path: string;
  search: string;
  query: string;
  hash: string;
  slashes: boolean;
}

type LegacyParse = (input: string) => LegacyParsedUrl | Record<string, never>;

interface MutableUrlModule {
  parse: LegacyParse;
  __legacyParseCompatInstalled?: boolean;
}

const urlModule = nodeUrl as unknown as MutableUrlModule;

if (!urlModule.__legacyParseCompatInstalled) {
  urlModule.parse = function legacyParseCompat(input: string): LegacyParsedUrl | Record<string, never> {
    if (input == null) return {};
    // Already a parsed object (or a non-string): hand it back untouched, the
    // legacy parser did the same for non-string input.
    if (typeof input !== 'string') return input as unknown as LegacyParsedUrl;

    let parsed: URL;
    try {
      parsed = new URL(input);
    } catch {
      return {};
    }

    const hasCredentials = parsed.username !== '' || parsed.password !== '';
    const auth = hasCredentials
      ? parsed.password
        ? `${parsed.username}:${parsed.password}`
        : parsed.username
      : null;

    return {
      href: parsed.href,
      protocol: parsed.protocol,
      auth,
      host: parsed.host,
      hostname: parsed.hostname,
      port: parsed.port || '',
      pathname: parsed.pathname,
      path: parsed.pathname + parsed.search,
      search: parsed.search || '',
      query: parsed.search ? parsed.search.slice(1) : '',
      hash: parsed.hash || '',
      slashes: true,
    };
  };

  urlModule.__legacyParseCompatInstalled = true;
}
