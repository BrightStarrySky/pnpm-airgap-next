import http from 'http';

/**
 * Shared types for pnpm-airgap
 */
declare const Status: {
    readonly SUCCESS: "success";
    readonly ERROR: "error";
    readonly SKIPPED: "skipped";
};
type StatusType = (typeof Status)[keyof typeof Status];
declare const Existence: {
    readonly EXISTS: "exists";
    readonly NOT_EXISTS: "not_exists";
    readonly UNCERTAIN: "uncertain";
};
type ExistenceType = (typeof Existence)[keyof typeof Existence];
interface PackageInfo {
    name: string;
    version: string;
    [key: string]: unknown;
}
interface LockfilePackage {
    name: string;
    version: string;
    tarballUrl: string;
    /**
     * Registry this package's tarball should be fetched from and authenticated
     * against. Set by `scopeRegistries` routing in the lockfile parser; falls
     * back to the global `registryUrl` when absent.
     */
    registryUrl?: string;
    integrity?: string;
    dev?: boolean;
    optional?: boolean;
    fromSnapshots?: boolean;
}
interface ExistenceResult {
    status: ExistenceType;
    certain: boolean;
    error?: string;
}
interface OperationResult {
    status: StatusType;
    package: string;
    name?: string;
    version?: string;
    path?: string;
    size?: number;
    error?: string;
    reason?: string;
    tag?: string;
    attempt?: number;
    note?: string;
    dryRun?: boolean;
    /**
     * True when a 409 conflict was found to be an ORPHAN: a tarball exists on the
     * registry's storage but the version is missing from the package manifest
     * (a raced/partial publish). Cannot be healed over HTTP — needs server-side
     * storage cleanup. Surfaced as an error, never silently skipped.
     */
    orphan?: boolean;
}
interface FetchConfig {
    lockfilePath: string;
    outputDir: string;
    concurrency: number;
    registryUrl: string;
    registryStatePath?: string | null;
    skipOptional: boolean;
    /** Package scopes (@scope) excluded from fetch/publish. Empty = no exclusion. */
    excludeScopes?: string[];
    /** Exact package names excluded from fetch/publish. Empty = no exclusion. */
    excludePackages?: string[];
    /** scope -> registry URL routing, so a scope's tarballs are resolved against its own registry. */
    scopeRegistries?: Record<string, string>;
    debug: boolean;
}
interface PublishConfig {
    packagesDir: string;
    registryUrl: string;
    concurrency: number;
    skipExisting: boolean;
    dryRun: boolean;
    debug: boolean;
    /** Seconds with no upload/response activity before a publish is abandoned (0 = never). */
    timeout?: number;
    /**
     * Where to write the list of successfully published packages (relative to
     * cwd). Independent of the built-in `publish-report.json` summary.
     */
    publishReportPath?: string | null;
}
interface PublishListReport {
    timestamp: string;
    registry: string;
    dryRun: boolean;
    publishedCount: number;
    packages: Array<{
        name: string;
        version: string;
    }>;
}
interface SyncConfig {
    sourceRegistry: string;
    destRegistry: string;
    outputDir: string;
    scope?: string | null;
    packageList?: string | null;
    maxVersions?: number | null;
    sinceDate?: string | null;
    concurrency: number;
    skipExisting: boolean;
    downloadOnly: boolean;
    publishOnly: boolean;
    dryRun: boolean;
    debug: boolean;
}
interface RegistryStateConfig {
    registryUrl: string;
    outputPath: string;
    scope?: string | null;
    concurrency: number;
    debug: boolean;
}
interface RegistryState {
    version: number;
    exportedAt: string;
    registry: string;
    stats: {
        totalPackages: number;
        totalVersions: number;
    };
    packages: Record<string, string[]>;
}
type ProgressCallback = (completed: number, total: number, current?: string) => void;
interface OperationStats {
    total: number;
    success: number;
    skipped: number;
    failed: number;
    errors: OperationResult[];
}

/**
 * Fetch command - download packages from lockfile
 */

interface FetchResult {
    success: boolean;
    total: number;
    downloaded: number;
    skipped: number;
    failed: number;
    errors: OperationResult[];
}
/**
 * Fetch all dependencies from lockfile
 */
declare function fetchDependencies(config?: Partial<FetchConfig>): Promise<FetchResult>;

/**
 * Publish command - publish packages to registry
 */

interface PublishResult {
    success: boolean;
    total: number;
    published: number;
    skipped: number;
    failed: number;
    errors: OperationResult[];
    dryRun: boolean;
}
/**
 * Publish all packages to registry
 */
declare function publishPackages(config?: Partial<PublishConfig>): Promise<PublishResult>;

/**
 * Sync command - mirror packages between registries
 */

interface SyncResult {
    success: boolean;
    packages: number;
    versions: number;
    downloaded: number;
    published: number;
    skipped: number;
    failed: number;
}
/**
 * Sync packages from source registry to destination
 */
declare function syncRegistries(config?: Partial<SyncConfig>): Promise<SyncResult>;

/**
 * Prune - remove registry versions that no consumer lockfile references.
 *
 * The keep-set is the union of all supplied lockfile closures (name@version,
 * including transitive + optional deps, which pnpm lockfiles fully resolve).
 * Anything in the registry NOT in that set is dead weight on a no-uplink
 * airgap registry and is safe to remove.
 *
 * SAFETY: prune operates at VERSION granularity, never package granularity.
 * For a package the lockfiles reference, stale versions are removed. A package
 * the lockfiles do NOT mention at all is left completely untouched (it was
 * published deliberately - e.g. pm2/verdaccio for the update path). Whole-
 * package removal is opt-in via --prune-orphans with an explicit --keep list.
 *
 * Default is DRY-RUN: prints the plan and removes nothing unless dryRun=false.
 */

interface PruneConfig {
    /** One or more pnpm-lock.yaml paths; their union is the keep-set. */
    lockfiles: string[];
    registryUrl: string;
    concurrency: number;
    /** Also remove whole packages absent from every lockfile (default false). */
    pruneOrphans: boolean;
    /** Package names protected from orphan removal (exact match). */
    keep: string[];
    /** Print the plan but remove nothing (default true - safe). */
    dryRun: boolean;
    debug: boolean;
}
interface PruneResult {
    success: boolean;
    stats: OperationStats;
    planned: number;
    orphanPackages: string[];
}
declare function prunePackages(config?: Partial<PruneConfig>): Promise<PruneResult>;

/**
 * Registry State - export and manage registry state for incremental syncing
 */

/**
 * Load and parse registry state from file
 */
declare function loadRegistryState(filePath: string): Promise<RegistryState>;
/**
 * Build efficient lookup structure from registry state
 */
declare function buildVersionLookup(registryState: RegistryState): Map<string, Set<string>>;
/**
 * Filter lockfile packages to only those missing from registry
 */
declare function filterMissingPackages(lockfilePackages: Map<string, LockfilePackage>, versionLookup: Map<string, Set<string>>): {
    missing: Map<string, LockfilePackage>;
    existing: Map<string, LockfilePackage>;
    stats: {
        total: number;
        missing: number;
        existing: number;
    };
};
interface ExportResult {
    success: boolean;
    stats: {
        totalPackages: number;
        totalVersions: number;
    };
    errors?: Array<{
        package: string;
        error: string;
    }>;
}
/**
 * Export complete registry state
 */
declare function exportRegistryState(config?: Partial<RegistryStateConfig>): Promise<ExportResult>;
interface FromLockfileConfig {
    lockfilePath: string;
    outputPath: string;
    /** Existing registry-state to merge with (preserves old versions not in lockfile) */
    mergeWith?: string | null;
    /** Registry URL label for the output (default: 'from-lockfile') */
    registry?: string;
    skipOptional?: boolean;
    debug?: boolean;
}
interface FromLockfileResult {
    success: boolean;
    stats: {
        totalPackages: number;
        totalVersions: number;
    };
    merged: boolean;
}
/**
 * Build a registry-state from a pnpm lockfile.
 *
 * Parses the lockfile to extract all package names and versions,
 * then outputs a registry-state.json. Optionally merges with an
 * existing registry-state to preserve versions not in the lockfile.
 *
 * Use case: on the internet (authority) side after exporting a bundle
 * with packages, to predict the airgap registry state without needing
 * access to a live Verdaccio instance.
 */
declare function registryStateFromLockfile(config?: Partial<FromLockfileConfig>): Promise<FromLockfileResult>;

/**
 * Lockfile parsing for pnpm-lock.yaml
 * Supports lockfile versions 5.x, 6.x, and 9.x
 */

/**
 * Parse package key from lockfile to extract name and version
 * Handles multiple pnpm lockfile formats
 */
declare function parsePackageKey(key: string): {
    name: string;
    version: string;
} | null;
/**
 * Construct tarball URL for npm registry
 */
declare function constructTarballUrl(name: string, version: string, registry?: string): string;
interface ParseLockfileOptions {
    registryUrl?: string;
    skipOptional?: boolean;
    /** Scopes excluded from the closure (e.g. `['@internal']`). */
    excludeScopes?: string[];
    /** Exact package names excluded from the closure. */
    excludePackages?: string[];
    /** scope -> registry URL routing; a routed scope resolves tarballs against its own registry. */
    scopeRegistries?: Record<string, string>;
}
interface ParseLockfileResult {
    packages: Map<string, LockfilePackage>;
    skipped: {
        nonRegistry: number;
        invalid: number;
        duplicate: number;
        optional: number;
        excluded: number;
    };
    lockfileVersion: string;
}
/**
 * Parse pnpm lockfile and extract package information
 */
declare function parseLockfile(lockfilePath: string, options?: ParseLockfileOptions): Promise<ParseLockfileResult>;

/**
 * Registry operations - checking existence, fetching metadata
 */

interface PackageExistsOptions {
    useCache?: boolean;
    maxRetries?: number;
}
/**
 * Check if package exists in registry with retry logic and tri-state return
 */
declare function packageExists(name: string, version: string, registryUrl: string, options?: PackageExistsOptions): Promise<ExistenceResult>;
/**
 * Check if a registry URL is a public npm registry
 */
declare function isPublicRegistry(registryUrl: string): boolean;
interface PackageMetadata {
    name: string;
    versions: Record<string, {
        dist?: {
            tarball?: string;
        };
    }>;
    'dist-tags'?: Record<string, string>;
    time?: Record<string, string>;
}
/**
 * Get detailed package metadata including all versions
 */
declare function getPackageMetadata(packageName: string, registryUrl: string, options?: {
    authHeader?: string | null;
    abbreviated?: boolean;
}): Promise<PackageMetadata | null>;
/**
 * List all packages from a registry
 */
declare function listAllPackages(registryUrl: string, options?: {
    scope?: string | null;
    authHeader?: string | null;
}): Promise<Map<string, PackageMetadata>>;
/**
 * Clear package existence cache
 */
declare function clearExistenceCache(): void;
/**
 * Get cache statistics
 */
declare function getCacheStats(): {
    existenceCache: {
        size: number;
        maxSize: 10000;
    };
};

/**
 * Tarball operations - downloading and extracting package info
 */

/**
 * Extract package.json from a tarball on disk.
 */
declare function getPackageInfo(tarballPath: string): Promise<PackageInfo>;
/**
 * Extract package.json using system tar command (for bootstrap mode)
 */
declare function getPackageInfoSimple(tarballPath: string): Promise<PackageInfo>;
interface DownloadOptions {
    authHeader?: string | null;
}
/**
 * Download a package tarball
 */
declare function downloadTarball(tarballUrl: string, outputPath: string, options?: DownloadOptions): Promise<OperationResult>;
/**
 * Download a package from lockfile info
 */
declare function downloadPackage(name: string, version: string, tarballUrl: string, outputDir: string, options?: DownloadOptions): Promise<OperationResult>;

/**
 * Publisher - handles publishing packages to npm registries
 */

/**
 * Detect prerelease tag from version string
 */
declare function detectPrereleaseTag(version: string): string | null;
/**
 * Generate version tag for legacy/older versions
 */
declare function generateVersionTag(version: string): string;
interface PublishOptions {
    packageInfo?: PackageInfo | null;
    maxRetries?: number;
    dryRun?: boolean;
    /** Socket inactivity timeout in ms (0 = none). */
    timeout?: number;
}
/**
 * Publish a single package tarball to a registry.
 *
 * Talks to the registry directly with the same PUT document `npm publish`
 * sends, instead of shelling out to npm. npm unpacks every tarball into a temp
 * dir (twice) before uploading, so its cost grows with the file count: a 1.2 MB
 * tarball with 11k icons took minutes on Windows and hit the old kill timer.
 * Here the tarball is read once into memory and nothing touches the disk.
 */
declare function publishPackage(tarballPath: string, registryUrl: string, options?: PublishOptions): Promise<OperationResult>;

/**
 * Unpublisher - removes individual package versions from an npm registry
 *
 * Mirrors publisher.ts but in reverse: shells out to `npm unpublish` so the
 * registry (Verdaccio) performs the manifest trim + tarball delete itself,
 * rather than editing storage on disk. Works whether the tool runs on the
 * registry host or remotely over HTTP.
 */

interface UnpublishOptions {
    maxRetries?: number;
    dryRun?: boolean;
}
/**
 * Unpublish a single package version from a registry.
 *
 * Uses `npm unpublish <name>@<version> --force` so partial (single-version)
 * unpublish is allowed even when other versions remain.
 */
declare function unpublishVersion(name: string, version: string, registryUrl: string, options?: UnpublishOptions): Promise<OperationResult>;

/**
 * Logging utilities with debug mode support
 */
declare function setDebugMode(enabled: boolean): void;
declare function debug(message: string, data?: unknown): void;

/**
 * LRU Cache implementation for efficient memory management
 */
declare class LRUCache<K, V> {
    private maxSize;
    private evictionCount;
    private cache;
    private accessOrder;
    constructor(maxSize: number, evictionCount?: number);
    get(key: K): V | undefined;
    has(key: K): boolean;
    set(key: K, value: V): void;
    delete(key: K): boolean;
    clear(): void;
    get size(): number;
    entries(): IterableIterator<[K, V]>;
    private updateAccessOrder;
    private evict;
}

/**
 * HTTP utilities for registry communication
 */

interface HttpResponse {
    statusCode: number;
    data: string;
    headers: http.IncomingHttpHeaders;
}
/**
 * Make HTTP/HTTPS request with redirect support
 */
declare function httpRequest(url: string, options?: {
    timeout?: number;
    headers?: Record<string, string>;
}, maxRedirects?: number): Promise<HttpResponse>;
/**
 * Get authentication token for a registry.
 *
 * Resolves the token so that read-only checks (existence pre-check, manifest
 * read-back) authenticate identically to `npm publish`. The previous
 * implementation only scanned the default `userconfig` file, so a token in a
 * project-level `.npmrc` was invisible — on an auth-gated registry every probe
 * then 401'd and was treated as "uncertain", silently disabling skip-existing
 * (so re-runs re-published everything and re-triggered the same-package race).
 *
 * Tokens MUST be read from the raw `.npmrc` files: modern npm (9+) *protects*
 * auth keys, so `npm config get "//host/:_authToken"` errors instead of
 * returning the value. We therefore scan candidate `.npmrc` files directly, in
 * npm precedence order (project first), and fall back to env vars:
 *   1. `./.npmrc` (project — where devs keep the registry token)
 *   2. `$npm_config_userconfig`, then `~/.npmrc`
 *   3. `$npm_config_globalconfig`, else npm's default `<prefix>/etc/npmrc`
 *   4. `npm_config_*` env vars (`npm_config__auth`, ...)
 *   5. `NPM_TOKEN` / `NODE_AUTH_TOKEN` (CI-style)
 *
 * Returns the bearer token only. Registries configured with *basic* auth
 * (`username` + `_password`, or `_auth`) have no bearer token — use
 * {@link getAuthHeader}, which covers every scheme npm supports.
 */
declare function getAuthToken(registryUrl: string): Promise<string | null>;
/**
 * Resolve the full `Authorization` header value for a registry, covering every
 * auth scheme npm supports — not just bearer tokens.
 *
 * This exists because read-only probes MUST authenticate identically to
 * `npm publish`. A basic-auth registry (Verdaccio's default `htpasswd` setup
 * uses `username` + `_password`) has no `_authToken` at all, so a bearer-only
 * resolver sends no header, every probe 401s, and the existence pre-check
 * degrades to "uncertain" — silently disabling skip-existing and re-publishing
 * the whole closure on every run.
 *
 * Precedence matches npm: `_authToken` (bearer), then `_auth`, then
 * `username` + `_password` (both basic), then the unscoped `NPM_TOKEN` /
 * `NODE_AUTH_TOKEN` env vars.
 *
 * @returns e.g. `Bearer abc123` or `Basic dXNlcjpwYXNz`, or null if the
 *   registry has no configured credentials.
 */
declare function getAuthHeader(registryUrl: string): Promise<string | null>;
/**
 * Verify authentication to registry.
 *
 * Asks the registry directly (`GET /-/whoami`) with the same credentials the
 * publishes will use, instead of spawning `npm whoami`. Falls back to the npm
 * CLI only if the registry has no whoami endpoint.
 */
declare function verifyAuth(registryUrl: string): Promise<string>;
/**
 * Clear auth token cache
 */
declare function clearAuthCache(): void;

/**
 * Validation utilities
 */
/**
 * Check if a string is a valid URL with http(s) protocol
 */
declare function isValidUrl(urlString: string): boolean;
/**
 * Validate registry URL and throw helpful error if invalid
 */
declare function validateRegistryUrl(registryUrl: string): void;
/**
 * Validate that a path exists and is a directory
 */
declare function validateDirectory(dirPath: string, description?: string): Promise<void>;
/**
 * Validate that a file exists
 */
declare function validateFile(filePath: string, description?: string): Promise<void>;
/**
 * Check if a version string is valid semver
 */
declare function isValidVersion(version: string): boolean;

/**
 * File system utilities
 */
/**
 * Get file size in human-readable format
 */
declare function getFileSizeString(filePath: string): Promise<string>;
/**
 * Calculate dynamic timeout based on file size
 */
declare function calculateTimeout(filePath: string): Promise<number>;
/**
 * Generate a safe filename from package name and version
 */
declare function generateFilename(name: string, version: string): string;

/**
 * Centralized configuration constants
 */
declare const TIMEOUTS: {
    readonly BASE: 120000;
    readonly MAX: 600000;
    readonly PER_MB: 30000;
    readonly HTTP_REQUEST: 10000;
    readonly HTTP_REQUEST_RETRY: 15000;
    readonly NPM_CONFIG: 2000;
    readonly DOWNLOAD: 30000;
    readonly PACKAGE_INFO: 2000;
    readonly PUBLISH_IDLE: 300000;
};
declare const CONCURRENCY: {
    readonly PUBLISH: 5;
    readonly PUBLISH_LOW: 3;
    readonly PRE_CHECK: 16;
    readonly FETCH: 5;
    readonly VERIFY: 10;
    readonly PACKAGE_INFO: 15;
};
declare const CACHE: {
    readonly MAX_SIZE: 10000;
    readonly EVICTION_COUNT: 1000;
};
declare const RETRY: {
    readonly MAX_ATTEMPTS: 3;
    readonly PRE_CHECK_ATTEMPTS: 2;
    readonly INITIAL_BACKOFF: 1000;
    readonly MAX_BACKOFF: 10000;
    readonly BACKOFF_MULTIPLIER: 2;
    readonly JITTER_MAX: 500;
};
declare const SIZES: {
    readonly KB: 1024;
    readonly MB: number;
    readonly BUFFER_1MB: number;
    readonly BUFFER_10MB: number;
};
declare const DEFAULTS: {
    readonly REGISTRY_URL: "http://localhost:4873";
    readonly NPM_REGISTRY_URL: "https://registry.npmjs.org";
    readonly LOCKFILE_PATH: "./pnpm-lock.yaml";
    readonly PACKAGES_DIR: "./airgap-packages";
};
declare const PRERELEASE_PATTERNS: readonly [{
    readonly pattern: "-beta";
    readonly tag: "beta";
}, {
    readonly pattern: "-alpha";
    readonly tag: "alpha";
}, {
    readonly pattern: "-rc";
    readonly tag: "rc";
}, {
    readonly pattern: "-next";
    readonly tag: "next";
}, {
    readonly pattern: "-canary";
    readonly tag: "canary";
}, {
    readonly pattern: "-dev";
    readonly tag: "dev";
}, {
    readonly pattern: "-pre";
    readonly tag: "pre";
}, {
    readonly pattern: "-nightly";
    readonly tag: "nightly";
}, {
    readonly pattern: "-snapshot";
    readonly tag: "snapshot";
}, {
    readonly pattern: "-experimental";
    readonly tag: "experimental";
}];
declare const BLOCKED_REGISTRIES: readonly ["registry.npmjs.org", "registry.yarnpkg.com", "registry.npmmirror.com", "npm.pkg.github.com"];
declare const VERSION_TAG_PREFIX = "legacy";
declare const DEFAULT_CONFIG: {
    fetch: {
        lockfilePath: string;
        outputDir: string;
        concurrency: number;
        registryUrl: string;
        registryStatePath: string | null;
        skipOptional: boolean;
        excludeScopes: string[];
        excludePackages: string[];
        scopeRegistries: Record<string, string>;
        debug: boolean;
    };
    publish: {
        packagesDir: string;
        registryUrl: string;
        concurrency: number;
        skipExisting: boolean;
        dryRun: boolean;
        publishReportPath: string | null;
        debug: boolean;
    };
    sync: {
        sourceRegistry: string;
        destRegistry: string;
        outputDir: string;
        scope: string | null;
        packageList: string | null;
        maxVersions: number | null;
        sinceDate: string | null;
        concurrency: number;
        skipExisting: boolean;
        downloadOnly: boolean;
        publishOnly: boolean;
        dryRun: boolean;
        debug: boolean;
    };
    registryState: {
        registryUrl: string;
        outputPath: string;
        scope: string | null;
        concurrency: number;
        debug: boolean;
    };
};

export { BLOCKED_REGISTRIES, CACHE, CONCURRENCY, DEFAULTS, DEFAULT_CONFIG, type DownloadOptions, Existence, type ExistenceResult, type ExistenceType, type ExportResult, type FetchConfig, type FetchResult, type FromLockfileConfig, type FromLockfileResult, LRUCache, type LockfilePackage, type OperationResult, type OperationStats, PRERELEASE_PATTERNS, type PackageExistsOptions, type PackageInfo, type PackageMetadata, type ParseLockfileOptions, type ParseLockfileResult, type ProgressCallback, type PruneConfig, type PruneResult, type PublishConfig, type PublishListReport, type PublishOptions, type PublishResult, RETRY, type RegistryState, type RegistryStateConfig, SIZES, Status, type StatusType, type SyncConfig, type SyncResult, TIMEOUTS, type UnpublishOptions, VERSION_TAG_PREFIX, buildVersionLookup, calculateTimeout, clearAuthCache, clearExistenceCache, constructTarballUrl, debug, detectPrereleaseTag, downloadPackage, downloadTarball, exportRegistryState, fetchDependencies, filterMissingPackages, generateFilename, generateVersionTag, getAuthHeader, getAuthToken, getCacheStats, getFileSizeString, getPackageInfo, getPackageInfoSimple, getPackageMetadata, httpRequest, isPublicRegistry, isValidUrl, isValidVersion, listAllPackages, loadRegistryState, packageExists, parseLockfile, parsePackageKey, prunePackages, publishPackage, publishPackages, registryStateFromLockfile, setDebugMode, syncRegistries, unpublishVersion, validateDirectory, validateFile, validateRegistryUrl, verifyAuth };
