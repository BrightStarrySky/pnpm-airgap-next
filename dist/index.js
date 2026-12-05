var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/types.ts
var Status, Existence;
var init_types = __esm({
  "src/types.ts"() {
    "use strict";
    Status = {
      SUCCESS: "success",
      ERROR: "error",
      SKIPPED: "skipped"
    };
    Existence = {
      EXISTS: "exists",
      NOT_EXISTS: "not_exists",
      UNCERTAIN: "uncertain"
    };
  }
});

// src/constants.ts
var TIMEOUTS, CONCURRENCY, CACHE, RETRY, SIZES, DEFAULTS, PRERELEASE_PATTERNS, BLOCKED_REGISTRIES, VERSION_TAG_PREFIX, DEFAULT_CONFIG;
var init_constants = __esm({
  "src/constants.ts"() {
    "use strict";
    TIMEOUTS = {
      BASE: 12e4,
      // 2 minutes - base timeout for publishing
      MAX: 6e5,
      // 10 minutes - maximum timeout cap
      PER_MB: 3e4,
      // 30 seconds per MB for large files
      HTTP_REQUEST: 1e4,
      // 10 seconds for HTTP requests
      HTTP_REQUEST_RETRY: 15e3,
      // 15 seconds for retry attempts
      NPM_CONFIG: 2e3,
      // 2 seconds for npm config commands
      DOWNLOAD: 3e4,
      // 30 seconds for package downloads
      PACKAGE_INFO: 2e3,
      // 2 seconds for extracting package info
      PUBLISH_IDLE: 3e5
      // 5 minutes with no bytes moving before a publish is abandoned
    };
    CONCURRENCY = {
      PUBLISH: 5,
      PUBLISH_LOW: 3,
      PRE_CHECK: 16,
      FETCH: 5,
      VERIFY: 10,
      PACKAGE_INFO: 15
    };
    CACHE = {
      MAX_SIZE: 1e4,
      EVICTION_COUNT: 1e3
    };
    RETRY = {
      MAX_ATTEMPTS: 3,
      PRE_CHECK_ATTEMPTS: 2,
      INITIAL_BACKOFF: 1e3,
      MAX_BACKOFF: 1e4,
      BACKOFF_MULTIPLIER: 2,
      JITTER_MAX: 500
    };
    SIZES = {
      KB: 1024,
      MB: 1024 * 1024,
      BUFFER_1MB: 1024 * 1024,
      BUFFER_10MB: 10 * 1024 * 1024
    };
    DEFAULTS = {
      REGISTRY_URL: "http://localhost:4873",
      NPM_REGISTRY_URL: "https://registry.npmjs.org",
      LOCKFILE_PATH: "./pnpm-lock.yaml",
      PACKAGES_DIR: "./airgap-packages"
    };
    PRERELEASE_PATTERNS = [
      { pattern: "-beta", tag: "beta" },
      { pattern: "-alpha", tag: "alpha" },
      { pattern: "-rc", tag: "rc" },
      { pattern: "-next", tag: "next" },
      { pattern: "-canary", tag: "canary" },
      { pattern: "-dev", tag: "dev" },
      { pattern: "-pre", tag: "pre" },
      { pattern: "-nightly", tag: "nightly" },
      { pattern: "-snapshot", tag: "snapshot" },
      { pattern: "-experimental", tag: "experimental" }
    ];
    BLOCKED_REGISTRIES = [
      "registry.npmjs.org",
      "registry.yarnpkg.com",
      "registry.npmmirror.com",
      "npm.pkg.github.com"
    ];
    VERSION_TAG_PREFIX = "legacy";
    DEFAULT_CONFIG = {
      fetch: {
        lockfilePath: "./pnpm-lock.yaml",
        outputDir: "./airgap-packages",
        concurrency: 16,
        registryUrl: "https://registry.npmjs.org",
        registryStatePath: null,
        skipOptional: false,
        excludeScopes: [],
        excludePackages: [],
        scopeRegistries: {},
        debug: false
      },
      publish: {
        packagesDir: "./airgap-packages",
        registryUrl: "http://localhost:4873",
        concurrency: 8,
        skipExisting: true,
        dryRun: false,
        publishReportPath: null,
        debug: false
      },
      sync: {
        sourceRegistry: "",
        destRegistry: "http://localhost:4873",
        outputDir: "./sync-packages",
        scope: null,
        packageList: null,
        maxVersions: null,
        sinceDate: null,
        concurrency: 5,
        skipExisting: true,
        downloadOnly: false,
        publishOnly: false,
        dryRun: false,
        debug: false
      },
      registryState: {
        registryUrl: "http://localhost:4873",
        outputPath: "./registry-state.json",
        scope: null,
        concurrency: 10,
        debug: false
      }
    };
  }
});

// src/utils/logger.ts
import chalk from "chalk";
function setDebugMode(enabled) {
  debugMode = enabled;
}
function getTimestamp() {
  return (/* @__PURE__ */ new Date()).toISOString().split("T")[1].slice(0, -1);
}
function debug(message, data) {
  if (!debugMode) return;
  const timestamp = getTimestamp();
  if (data !== void 0) {
    console.log(chalk.gray(`[${timestamp}] [DEBUG] ${message}`), data);
  } else {
    console.log(chalk.gray(`[${timestamp}] [DEBUG] ${message}`));
  }
}
var debugMode;
var init_logger = __esm({
  "src/utils/logger.ts"() {
    "use strict";
    debugMode = false;
  }
});

// src/utils/validation.ts
import fs from "fs-extra";
function isValidUrl(urlString) {
  try {
    const url = new URL(urlString);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
function validateRegistryUrl(registryUrl) {
  if (!registryUrl) {
    throw new Error("Registry URL is required");
  }
  if (!isValidUrl(registryUrl)) {
    throw new Error(
      `Invalid registry URL: "${registryUrl}"
URL must start with http:// or https://
Example: http://localhost:4873 or https://registry.npmjs.org`
    );
  }
}
async function validateDirectory(dirPath, description = "Directory") {
  try {
    const stats = await fs.stat(dirPath);
    if (!stats.isDirectory()) {
      throw new Error(`${description} path exists but is not a directory: ${dirPath}`);
    }
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error(`${description} not found: ${dirPath}`, { cause: error });
    }
    throw error;
  }
}
async function validateFile(filePath, description = "File") {
  try {
    const stats = await fs.stat(filePath);
    if (!stats.isFile()) {
      throw new Error(`${description} path exists but is not a file: ${filePath}`);
    }
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error(`${description} not found: ${filePath}`, { cause: error });
    }
    throw error;
  }
}
function isValidVersion(version) {
  if (!version || typeof version !== "string") {
    return false;
  }
  const semverPattern = /^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?(\+[a-zA-Z0-9.-]+)?$/;
  return semverPattern.test(version);
}
var init_validation = __esm({
  "src/utils/validation.ts"() {
    "use strict";
  }
});

// src/core/lockfile.ts
import fs2 from "fs-extra";
import * as yaml from "js-yaml";
function parsePackageKey(key) {
  if (!key || typeof key !== "string") {
    return null;
  }
  let cleanKey = key.replace(/^\//, "");
  const skipPatterns = [
    "file:",
    "link:",
    "git+",
    "git:",
    "github:",
    "bitbucket:",
    "gitlab:",
    ".git",
    "workspace:"
  ];
  if (skipPatterns.some((p) => cleanKey.includes(p))) {
    debug(`Skipping non-registry package: ${key}`);
    return null;
  }
  const aliasMatch = cleanKey.match(/^(?:@[^/]+\/)?[^@]+@npm:(.+)$/);
  if (aliasMatch) {
    cleanKey = aliasMatch[1];
    debug(`Resolved alias to: ${cleanKey}`);
  }
  cleanKey = cleanKey.replace(/_[a-zA-Z0-9]+=$/, "");
  const peerDepIndex = cleanKey.indexOf("(");
  if (peerDepIndex > 0) {
    cleanKey = cleanKey.substring(0, peerDepIndex);
  }
  const scopedMatch = cleanKey.match(/^(@[^@/]+\/[^@/]+)[@/](.+)$/);
  if (scopedMatch) {
    const [, name, version] = scopedMatch;
    if (isValidVersion(version)) {
      return { name, version };
    }
  }
  const regularMatch = cleanKey.match(/^([^@/]+)[@/](.+)$/);
  if (regularMatch) {
    const [, name, version] = regularMatch;
    if (isValidVersion(version) && !name.startsWith("@")) {
      return { name, version };
    }
  }
  debug(`Could not parse package key: ${key}`);
  return null;
}
function constructTarballUrl(name, version, registry = DEFAULTS.NPM_REGISTRY_URL) {
  registry = registry.replace(/\/$/, "");
  if (name.startsWith("@")) {
    const encoded = name.replace("/", "%2f");
    const packagePart = name.split("/")[1];
    return `${registry}/${encoded}/-/${packagePart}-${version}.tgz`;
  }
  return `${registry}/${name}/-/${name}-${version}.tgz`;
}
function scopeMatches(name, scope) {
  return name === scope || name.startsWith(`${scope}/`);
}
async function parseLockfile(lockfilePath, options = {}) {
  const {
    registryUrl = DEFAULTS.NPM_REGISTRY_URL,
    skipOptional = false,
    excludeScopes = [],
    excludePackages = [],
    scopeRegistries = {}
  } = options;
  const content = await fs2.readFile(lockfilePath, "utf8");
  let docs;
  try {
    docs = yaml.loadAll(content).filter((doc) => !!doc && typeof doc === "object");
  } catch (error) {
    throw new Error(`\u89E3\u6790 lockfile \u5931\u8D25: ${error.message}`, { cause: error });
  }
  if (docs.length === 0) {
    throw new Error("lockfile \u4E3A\u7A7A\u6216\u65E0\u6CD5\u89E3\u6790");
  }
  const excludedNames = new Set(excludePackages);
  const isExcluded = (name) => excludedNames.has(name) || excludeScopes.some((scope) => scopeMatches(name, scope));
  const registryFor = (name) => {
    for (const [scope, registry] of Object.entries(scopeRegistries || {})) {
      if (scopeMatches(name, scope)) return registry;
    }
    return registryUrl;
  };
  const packages = /* @__PURE__ */ new Map();
  const skipped = { nonRegistry: 0, invalid: 0, duplicate: 0, optional: 0, excluded: 0 };
  const lockfileVersion = String(docs[0].lockfileVersion || "6.0");
  for (const lockfile of docs) {
    const documentVersion = String(lockfile.lockfileVersion || lockfileVersion);
    const majorVersion = parseInt(documentVersion.split(".")[0], 10);
    debug(`Parsing lockfile version ${documentVersion} (major: ${majorVersion})`);
    if (lockfile.packages) {
      for (const [key, value] of Object.entries(lockfile.packages)) {
        if (skipOptional && value?.optional === true) {
          skipped.optional++;
          continue;
        }
        const packageInfo = parsePackageKey(key);
        if (!packageInfo) {
          skipped.nonRegistry++;
          continue;
        }
        const { name, version } = packageInfo;
        if (isExcluded(name)) {
          skipped.excluded++;
          continue;
        }
        const packageId = `${name}@${version}`;
        if (packages.has(packageId)) {
          skipped.duplicate++;
          continue;
        }
        const registry = registryFor(name);
        let tarballUrl;
        let integrity;
        if (value?.resolution?.tarball) {
          tarballUrl = value.resolution.tarball;
          integrity = value.resolution.integrity;
        } else if (value?.resolution?.integrity) {
          tarballUrl = constructTarballUrl(name, version, registry);
          integrity = value.resolution.integrity;
        } else if (value?.integrity) {
          tarballUrl = constructTarballUrl(name, version, registry);
          integrity = value.integrity;
        } else {
          tarballUrl = constructTarballUrl(name, version, registry);
        }
        packages.set(packageId, {
          name,
          version,
          tarballUrl,
          registryUrl: registry,
          integrity,
          dev: value?.dev === true,
          optional: value?.optional === true
        });
      }
    }
    if (majorVersion >= 9 && lockfile.snapshots) {
      for (const [key, value] of Object.entries(lockfile.snapshots)) {
        const packageInfo = parsePackageKey(key);
        if (!packageInfo) continue;
        const { name, version } = packageInfo;
        if (isExcluded(name)) {
          skipped.excluded++;
          continue;
        }
        const packageId = `${name}@${version}`;
        if (packages.has(packageId)) continue;
        const registry = registryFor(name);
        packages.set(packageId, {
          name,
          version,
          tarballUrl: constructTarballUrl(name, version, registry),
          registryUrl: registry,
          integrity: value?.resolution?.integrity,
          dev: value?.dev === true,
          optional: value?.optional === true,
          fromSnapshots: true
        });
      }
    }
  }
  debug(`Parsed ${packages.size} packages from lockfile`);
  debug(
    `Skipped: ${skipped.nonRegistry} non-registry, ${skipped.invalid} invalid, ${skipped.duplicate} duplicate, ${skipped.optional} optional, ${skipped.excluded} excluded`
  );
  return { packages, skipped, lockfileVersion };
}
var init_lockfile = __esm({
  "src/core/lockfile.ts"() {
    "use strict";
    init_constants();
    init_logger();
    init_validation();
  }
});

// src/utils/http.ts
import http from "http";
import https from "https";
import path from "path";
import os from "os";
import { exec } from "child_process";
import { promisify } from "util";
import fs3 from "fs";
import fsPromises from "fs/promises";
function agentFor(url) {
  return new URL(url).protocol === "https:" ? httpsAgent : httpAgent;
}
function request(url, options = {}) {
  const { method = "GET", headers = {}, body, idleTimeout = TIMEOUTS.HTTP_REQUEST } = options;
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const httpModule = parsedUrl.protocol === "https:" ? https : http;
    const finalHeaders = { ...headers };
    if (body !== void 0) finalHeaders["Content-Length"] = Buffer.byteLength(body);
    debug(`HTTP ${method} ${url}`);
    const req = httpModule.request(
      parsedUrl,
      { method, headers: finalHeaders, agent: agentFor(parsedUrl) },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on(
          "end",
          () => resolve({
            statusCode: res.statusCode || 0,
            data: Buffer.concat(chunks).toString("utf8"),
            headers: res.headers
          })
        );
        res.on("error", reject);
      }
    );
    if (idleTimeout > 0) {
      req.setTimeout(idleTimeout, () => {
        req.destroy(new Error(`Request timed out (no activity for ${Math.round(idleTimeout / 1e3)}s)`));
      });
    }
    req.on("error", (error) => {
      debug(`HTTP ${method} error: ${error.message}`);
      reject(error);
    });
    if (body !== void 0) req.end(body);
    else req.end();
  });
}
function httpRequest(url, options = {}, maxRedirects = 5) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const httpModule = parsedUrl.protocol === "https:" ? https : http;
    const requestOptions = {
      timeout: options.timeout || TIMEOUTS.HTTP_REQUEST,
      headers: options.headers || {},
      agent: agentFor(parsedUrl)
    };
    debug(`HTTP GET ${url}`);
    const req = httpModule.get(url, requestOptions, (res) => {
      if ((res.statusCode === 301 || res.statusCode === 302 || res.statusCode === 307 || res.statusCode === 308) && res.headers.location) {
        if (maxRedirects <= 0) {
          reject(new Error("Too many redirects"));
          return;
        }
        const redirectUrl = new URL(res.headers.location, url).toString();
        debug(`Following redirect to ${redirectUrl}`);
        res.resume();
        httpRequest(redirectUrl, options, maxRedirects - 1).then(resolve).catch(reject);
        return;
      }
      const chunks = [];
      res.on("data", (chunk) => {
        chunks.push(chunk);
      });
      res.on("end", () => {
        resolve({
          statusCode: res.statusCode || 0,
          data: Buffer.concat(chunks).toString("utf8"),
          headers: res.headers
        });
      });
    });
    req.on("error", (error) => {
      debug(`HTTP request error: ${error.message}`);
      reject(error);
    });
    req.on("timeout", () => {
      req.destroy();
      reject(new Error("Request timed out"));
    });
  });
}
async function getAuthToken(registryUrl) {
  if (authTokenCache.has(registryUrl)) {
    return authTokenCache.get(registryUrl) || null;
  }
  try {
    const keys = await readRegistryNpmrcKeys(registryUrl);
    const token = keys.get("_authToken") ?? pickUsable(process.env.NPM_TOKEN, process.env.NODE_AUTH_TOKEN);
    authTokenCache.set(registryUrl, token);
    if (!token) debug(`No auth token found for ${registryUrl}`);
    return token;
  } catch (error) {
    debug(`Error getting auth token: ${error.message}`);
    authTokenCache.set(registryUrl, null);
    return null;
  }
}
async function readRegistryNpmrcKeys(registryUrl) {
  const url = new URL(registryUrl);
  const registryHost = `//${url.host}${url.pathname}`.replace(/\/$/, "");
  const authKeys = ["_authToken", "_auth", "username", "_password"];
  const candidates = [path.join(process.cwd(), ".npmrc")];
  const userconfig = npmEnv("userconfig");
  if (isUsable(userconfig)) candidates.push(userconfig);
  candidates.push(path.join(os.homedir(), ".npmrc"));
  candidates.push(npmEnv("globalconfig") ?? path.join(npmPrefix(), "etc", "npmrc"));
  const found = /* @__PURE__ */ new Map();
  const seen = /* @__PURE__ */ new Set();
  for (const file of candidates) {
    if (seen.has(file)) continue;
    seen.add(file);
    if (!fs3.existsSync(file)) continue;
    let content;
    try {
      content = await fsPromises.readFile(file, "utf8");
    } catch {
      continue;
    }
    for (const rawLine of content.split("\n")) {
      const line = rawLine.trim();
      for (const authKey of authKeys) {
        if (found.has(authKey)) continue;
        for (const key of [`${registryHost}/:${authKey}`, `${registryHost}:${authKey}`]) {
          if (!line.startsWith(`${key}=`)) continue;
          let value = line.slice(key.length + 1).trim().replace(/^["']|["']$/g, "");
          const envRef = value.match(/^\$\{?([A-Z0-9_]+)\}?$/);
          if (envRef) value = process.env[envRef[1]] ?? "";
          if (isUsable(value)) {
            debug(`Found ${authKey} for ${registryUrl} in ${file}`);
            found.set(authKey, value);
          }
        }
      }
    }
  }
  for (const authKey of authKeys) {
    if (found.has(authKey)) continue;
    const value = npmEnv(`${registryHost}/:${authKey}`) ?? npmEnv(`${registryHost}:${authKey}`) ?? npmEnv(authKey);
    if (isUsable(value)) {
      debug(`Found ${authKey} for ${registryUrl} in environment`);
      found.set(authKey, value);
    }
  }
  return found;
}
function npmEnv(key) {
  const wanted = `npm_config_${key}`.toLowerCase();
  for (const [name, value] of Object.entries(process.env)) {
    if (name.toLowerCase() === wanted && isUsable(value)) return value;
  }
  return void 0;
}
function npmPrefix() {
  const fromEnv = npmEnv("prefix");
  if (fromEnv) return fromEnv;
  const nodeDir = path.dirname(process.execPath);
  return process.platform === "win32" ? nodeDir : path.dirname(nodeDir);
}
async function getAuthHeader(registryUrl) {
  if (authHeaderCache.has(registryUrl)) {
    return authHeaderCache.get(registryUrl) || null;
  }
  const resolve = async () => {
    const keys = await readRegistryNpmrcKeys(registryUrl);
    const token = keys.get("_authToken");
    if (isUsable(token)) return `Bearer ${token}`;
    const auth = keys.get("_auth");
    if (isUsable(auth)) return `Basic ${auth}`;
    const username = keys.get("username");
    const password = keys.get("_password");
    if (isUsable(username) && isUsable(password)) {
      const decoded = Buffer.from(password, "base64").toString("utf8");
      return `Basic ${Buffer.from(`${username}:${decoded}`, "utf8").toString("base64")}`;
    }
    const envToken = pickUsable(process.env.NPM_TOKEN, process.env.NODE_AUTH_TOKEN);
    if (envToken) return `Bearer ${envToken}`;
    return null;
  };
  try {
    const header = await resolve();
    authHeaderCache.set(registryUrl, header);
    if (!header) debug(`No credentials found for ${registryUrl}`);
    else debug(`Resolved ${header.split(" ")[0]} auth for ${registryUrl}`);
    return header;
  } catch (error) {
    debug(`Error resolving auth header: ${error.message}`);
    authHeaderCache.set(registryUrl, null);
    return null;
  }
}
async function verifyAuth(registryUrl) {
  const authHeader = await getAuthHeader(registryUrl);
  if (authHeader) {
    try {
      const res = await request(`${registryUrl.replace(/\/$/, "")}/-/whoami`, {
        headers: { Authorization: authHeader, Accept: "application/json" }
      });
      if (res.statusCode === 200) {
        const username = JSON.parse(res.data).username;
        if (username) return username;
      }
      debug(`whoami returned HTTP ${res.statusCode}`);
    } catch (error) {
      debug(`whoami request failed: ${error.message}`);
    }
  }
  try {
    const { stdout } = await execAsync(`npm whoami --registry "${registryUrl}"`, {
      timeout: TIMEOUTS.HTTP_REQUEST
    });
    return stdout.trim();
  } catch {
    throw new Error(
      `Not authenticated to registry ${registryUrl}.
Please run: npm login --registry ${registryUrl}`
    );
  }
}
function calculateBackoffDelay(attempt, initialDelay = RETRY.INITIAL_BACKOFF, maxDelay = RETRY.MAX_BACKOFF, multiplier = RETRY.BACKOFF_MULTIPLIER) {
  const baseDelay = Math.min(initialDelay * Math.pow(multiplier, attempt - 1), maxDelay);
  const jitter = Math.floor(Math.random() * RETRY.JITTER_MAX);
  return baseDelay + jitter;
}
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function clearAuthCache() {
  authTokenCache.clear();
  authHeaderCache.clear();
}
var execAsync, authTokenCache, authHeaderCache, httpAgent, httpsAgent, isUsable, pickUsable;
var init_http = __esm({
  "src/utils/http.ts"() {
    "use strict";
    init_constants();
    init_logger();
    execAsync = promisify(exec);
    authTokenCache = /* @__PURE__ */ new Map();
    authHeaderCache = /* @__PURE__ */ new Map();
    httpAgent = new http.Agent({ keepAlive: true, maxSockets: 64, keepAliveMsecs: 1e4 });
    httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 64, keepAliveMsecs: 1e4 });
    isUsable = (v) => !!v && v.trim() !== "" && v.trim() !== "undefined" && v.trim() !== "null";
    pickUsable = (...values) => values.find(isUsable) ?? null;
  }
});

// src/ui/progress.ts
import ora from "ora";
import chalk2 from "chalk";
function formatCounts(state) {
  const parts = [
    chalk2.green(`\u2713 ${state.success}`),
    chalk2.gray(`\u2298 ${state.skipped}`),
    chalk2.red(`\u2717 ${state.failed}`)
  ];
  return `${parts.join(" \u2502 ")} ${chalk2.dim(`(${state.completed}/${state.total})`)}`;
}
function createSpinner(text) {
  return ora(text).start();
}
function printHeader(title, subtitle) {
  console.log();
  console.log(chalk2.bold.blue(`\u{1F4E6} ${title}`));
  if (subtitle) {
    console.log(chalk2.gray(subtitle));
  }
  console.log();
}
function printInfo(label, value) {
  console.log(chalk2.gray(`${label}: `) + chalk2.white(value));
}
function printSummary(stats) {
  console.log();
  console.log(chalk2.bold("Summary"));
  console.log(chalk2.gray("\u2500".repeat(30)));
  for (const [key, value] of Object.entries(stats)) {
    if (value === void 0) continue;
    const label = key.charAt(0).toUpperCase() + key.slice(1);
    let color = chalk2.white;
    if (key === "success" || key === "downloaded" || key === "published") {
      color = chalk2.green;
    } else if (key === "failed" || key === "errors") {
      color = value > 0 ? chalk2.red : chalk2.gray;
    } else if (key === "skipped") {
      color = chalk2.gray;
    }
    console.log(`  ${label}: ${color(value.toString())}`);
  }
}
function printErrors(errors, maxShow = 10) {
  if (errors.length === 0) return;
  console.log();
  console.log(chalk2.red(`Errors (${errors.length}):`));
  errors.slice(0, maxShow).forEach((err) => {
    console.log(chalk2.red(`  \u2022 ${err.package}: ${err.error || "Unknown error"}`));
  });
  if (errors.length > maxShow) {
    console.log(chalk2.gray(`  ... and ${errors.length - maxShow} more`));
  }
}
var ProgressTracker;
var init_progress = __esm({
  "src/ui/progress.ts"() {
    "use strict";
    ProgressTracker = class {
      spinner;
      state;
      label;
      constructor(label, total, initialSkipped = 0) {
        this.label = label;
        this.state = {
          success: 0,
          skipped: initialSkipped,
          failed: 0,
          completed: initialSkipped,
          total
        };
        this.spinner = ora({
          text: this.formatText(),
          prefixText: ""
        }).start();
        if (initialSkipped > 0) {
          this.update();
        }
      }
      formatText() {
        return `${this.label} ${formatCounts(this.state)}`;
      }
      update(delta) {
        if (delta) {
          if (delta.success) {
            this.state.success += delta.success;
            this.state.completed += delta.success;
          }
          if (delta.skipped) {
            this.state.skipped += delta.skipped;
            this.state.completed += delta.skipped;
          }
          if (delta.failed) {
            this.state.failed += delta.failed;
            this.state.completed += delta.failed;
          }
        }
        this.spinner.text = this.formatText();
      }
      success() {
        this.update({ success: 1 });
      }
      skip() {
        this.update({ skipped: 1 });
      }
      fail() {
        this.update({ failed: 1 });
      }
      // For pre-checked items that don't need individual updates
      markPreChecked(count) {
        this.state.completed = count;
        this.state.skipped = count;
        this.update();
      }
      complete(message) {
        this.spinner.succeed(message || this.formatText());
      }
      error(message) {
        this.spinner.fail(message);
      }
      warn(message) {
        this.spinner.warn(message);
      }
      get stats() {
        return { ...this.state };
      }
    };
  }
});

// src/utils/cache.ts
var LRUCache;
var init_cache = __esm({
  "src/utils/cache.ts"() {
    "use strict";
    init_logger();
    LRUCache = class {
      maxSize;
      evictionCount;
      cache;
      accessOrder;
      constructor(maxSize, evictionCount = 100) {
        this.maxSize = maxSize;
        this.evictionCount = evictionCount;
        this.cache = /* @__PURE__ */ new Map();
        this.accessOrder = [];
      }
      get(key) {
        if (this.cache.has(key)) {
          this.updateAccessOrder(key);
          return this.cache.get(key);
        }
        return void 0;
      }
      has(key) {
        return this.cache.has(key);
      }
      set(key, value) {
        if (!this.cache.has(key) && this.cache.size >= this.maxSize) {
          this.evict();
        }
        this.cache.set(key, value);
        this.updateAccessOrder(key);
      }
      delete(key) {
        const index = this.accessOrder.indexOf(key);
        if (index > -1) {
          this.accessOrder.splice(index, 1);
        }
        return this.cache.delete(key);
      }
      clear() {
        this.cache.clear();
        this.accessOrder = [];
      }
      get size() {
        return this.cache.size;
      }
      entries() {
        return this.cache.entries();
      }
      updateAccessOrder(key) {
        const index = this.accessOrder.indexOf(key);
        if (index > -1) {
          this.accessOrder.splice(index, 1);
        }
        this.accessOrder.push(key);
      }
      evict() {
        const toRemove = this.accessOrder.splice(0, this.evictionCount);
        for (const key of toRemove) {
          this.cache.delete(key);
        }
        debug(`LRU Cache evicted ${toRemove.length} entries, size now: ${this.cache.size}`);
      }
    };
  }
});

// src/core/registry.ts
import axios2 from "axios";
function encodePackageName(name) {
  return name.startsWith("@") ? `@${encodeURIComponent(name.slice(1))}` : encodeURIComponent(name);
}
async function loadPackument(name, registryUrl, maxRetries) {
  const packageUrl = `${registryUrl.replace(/\/$/, "")}/${encodePackageName(name)}`;
  const authHeader = await getAuthHeader(registryUrl);
  const headers = { Accept: ABBREVIATED_ACCEPT };
  if (authHeader) headers["Authorization"] = authHeader;
  let lastError = "Unknown error";
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const timeout = attempt === 1 ? TIMEOUTS.HTTP_REQUEST : TIMEOUTS.HTTP_REQUEST_RETRY;
      const response = await httpRequest(packageUrl, { headers, timeout });
      if (response.statusCode === 200) {
        try {
          const data = JSON.parse(response.data);
          return {
            status: "found",
            summary: {
              versions: new Set(Object.keys(data.versions ?? {})),
              distTags: data["dist-tags"] ?? {}
            }
          };
        } catch (parseError) {
          return { status: "uncertain", error: `Failed to parse registry response: ${parseError.message}` };
        }
      }
      if (response.statusCode === 404) return { status: "missing" };
      if (response.statusCode === 401 || response.statusCode === 403) {
        return { status: "uncertain", error: `Authentication error (${response.statusCode})` };
      }
      lastError = `HTTP ${response.statusCode}`;
    } catch (error) {
      lastError = error.message;
    }
    debug(`Packument ${name}: ${lastError}, attempt ${attempt}/${maxRetries}`);
    if (attempt < maxRetries) await sleep(calculateBackoffDelay(attempt));
  }
  return { status: "uncertain", error: lastError };
}
function getPackument(name, registryUrl, options = {}) {
  const { fresh = false, maxRetries = RETRY.PRE_CHECK_ATTEMPTS } = options;
  const key = `${registryUrl}::${name}`;
  const cached = !fresh && packumentCache.get(key);
  if (cached) return cached;
  const pending = loadPackument(name, registryUrl, maxRetries);
  packumentCache.set(key, pending);
  pending.then((r) => r.status === "uncertain" && packumentCache.delete(key)).catch(() => packumentCache.delete(key));
  return pending;
}
function notePublished(name, version, tag, registryUrl) {
  const key = `${registryUrl}::${name}`;
  const cached = packumentCache.get(key);
  const update = (prev) => {
    const summary = prev.status === "found" ? { versions: new Set(prev.summary.versions), distTags: { ...prev.summary.distTags } } : { versions: /* @__PURE__ */ new Set(), distTags: {} };
    summary.versions.add(version);
    summary.distTags[tag] = version;
    return { status: "found", summary };
  };
  packumentCache.set(key, cached ? cached.then(update) : Promise.resolve(update({ status: "missing" })));
}
async function packageExists(name, version, registryUrl, options = {}) {
  const { useCache = true, maxRetries = RETRY.PRE_CHECK_ATTEMPTS } = options;
  const result = await getPackument(name, registryUrl, { fresh: !useCache, maxRetries });
  if (result.status === "found") {
    const exists = result.summary.versions.has(version);
    debug(`Package ${name}@${version} ${exists ? "exists" : "does not exist"} (certain)`);
    return { status: exists ? Existence.EXISTS : Existence.NOT_EXISTS, certain: true };
  }
  if (result.status === "missing") {
    return { status: Existence.NOT_EXISTS, certain: true };
  }
  return { status: Existence.UNCERTAIN, certain: false, error: result.error };
}
function isPublicRegistry(registryUrl) {
  try {
    const url = new URL(registryUrl);
    return BLOCKED_REGISTRIES.some(
      (blocked) => url.hostname === blocked || url.hostname.endsWith("." + blocked)
    );
  } catch {
    return false;
  }
}
async function getPackageMetadata(packageName, registryUrl, options = {}) {
  const { authHeader = null, abbreviated = false } = options;
  const encodedName = packageName.startsWith("@") ? `@${encodeURIComponent(packageName.slice(1))}` : encodeURIComponent(packageName);
  const url = `${registryUrl.replace(/\/$/, "")}/${encodedName}`;
  const headers = {
    Accept: abbreviated ? ABBREVIATED_ACCEPT : "application/json"
  };
  if (authHeader) {
    headers["Authorization"] = authHeader;
  }
  try {
    const response = await axios2.get(url, {
      headers,
      httpAgent,
      httpsAgent,
      timeout: TIMEOUTS.HTTP_REQUEST * 2,
      validateStatus: (status) => status === 200
    });
    return response.data;
  } catch (error) {
    debug(`Failed to get metadata for ${packageName}: ${error.message}`);
    return null;
  }
}
async function listAllPackages(registryUrl, options = {}) {
  const { scope = null, authHeader = null } = options;
  const headers = {};
  if (authHeader) {
    headers["Authorization"] = authHeader;
  }
  const packages = /* @__PURE__ */ new Map();
  const endpoints = [
    "/-/all",
    "/-/v1/search?text=*&size=5000",
    "/_all_docs"
  ];
  for (const endpoint of endpoints) {
    try {
      const url = `${registryUrl.replace(/\/$/, "")}${endpoint}`;
      debug(`Trying endpoint: ${url}`);
      const response = await axios2.get(url, {
        headers,
        httpAgent,
        httpsAgent,
        timeout: TIMEOUTS.MAX,
        maxContentLength: 500 * 1024 * 1024,
        validateStatus: (status) => status === 200
      });
      const data = response.data;
      if (typeof data === "object" && !Array.isArray(data)) {
        if (data._updated) {
          delete data._updated;
        }
        for (const [name, meta] of Object.entries(data)) {
          if (scope && !name.startsWith(`${scope}/`)) {
            continue;
          }
          const typedMeta = meta;
          packages.set(name, {
            name,
            versions: typedMeta.versions || typedMeta["dist-tags"] || {},
            "dist-tags": typedMeta["dist-tags"],
            time: typedMeta.time
          });
        }
        debug(`Found ${packages.size} packages from /-/all endpoint`);
        return packages;
      }
      if (data.objects && Array.isArray(data.objects)) {
        for (const obj of data.objects) {
          const name = obj.package?.name;
          if (!name) continue;
          if (scope && !name.startsWith(`${scope}/`)) {
            continue;
          }
          packages.set(name, {
            name,
            versions: {},
            "dist-tags": {}
          });
        }
        debug(`Found ${packages.size} packages from search API`);
        return packages;
      }
    } catch (error) {
      debug(`Endpoint ${endpoint} failed: ${error.message}`);
      continue;
    }
  }
  if (packages.size === 0) {
    throw new Error(
      `Could not list packages from registry ${registryUrl}
The registry may not support package listing, or authentication may be required.
You can try:
  1. Providing an auth token
  2. Using a package list file with --package-list
  3. Specifying scopes to sync with --scope`
    );
  }
  return packages;
}
function clearExistenceCache() {
  packumentCache.clear();
}
function getCacheStats() {
  return {
    existenceCache: {
      size: packumentCache.size,
      maxSize: CACHE.MAX_SIZE
    }
  };
}
var ABBREVIATED_ACCEPT, packumentCache;
var init_registry = __esm({
  "src/core/registry.ts"() {
    "use strict";
    init_types();
    init_constants();
    init_cache();
    init_http();
    init_logger();
    ABBREVIATED_ACCEPT = "application/vnd.npm.install-v1+json; q=1.0, application/json; q=0.8, */*";
    packumentCache = new LRUCache(CACHE.MAX_SIZE, CACHE.EVICTION_COUNT);
  }
});

// src/commands/registry-state.ts
var registry_state_exports = {};
__export(registry_state_exports, {
  REGISTRY_STATE_VERSION: () => REGISTRY_STATE_VERSION,
  buildVersionLookup: () => buildVersionLookup,
  exportRegistryState: () => exportRegistryState,
  filterMissingPackages: () => filterMissingPackages,
  loadRegistryState: () => loadRegistryState,
  registryStateFromLockfile: () => registryStateFromLockfile,
  validateRegistryState: () => validateRegistryState
});
import fs6 from "fs-extra";
import path3 from "path";
import pLimit from "p-limit";
import chalk3 from "chalk";
function validateRegistryState(state) {
  if (!state || typeof state !== "object") {
    throw new Error("Invalid registry state: expected an object");
  }
  const s = state;
  if (s.version !== REGISTRY_STATE_VERSION) {
    throw new Error(`Unsupported registry state version: ${s.version} (expected ${REGISTRY_STATE_VERSION})`);
  }
  if (!s.packages || typeof s.packages !== "object") {
    throw new Error("Invalid registry state: missing packages object");
  }
  for (const [name, versions] of Object.entries(s.packages)) {
    if (!Array.isArray(versions)) {
      throw new Error(`Invalid registry state: package "${name}" versions should be an array`);
    }
  }
}
async function loadRegistryState(filePath) {
  if (!await fs6.pathExists(filePath)) {
    throw new Error(`Registry state file not found: ${filePath}`);
  }
  const content = await fs6.readFile(filePath, "utf8");
  let state;
  try {
    state = JSON.parse(content);
  } catch (e) {
    throw new Error(`Failed to parse registry state file: ${e.message}`, { cause: e });
  }
  validateRegistryState(state);
  return state;
}
function buildVersionLookup(registryState) {
  const lookup = /* @__PURE__ */ new Map();
  for (const [name, versions] of Object.entries(registryState.packages)) {
    lookup.set(name, new Set(versions));
  }
  return lookup;
}
function filterMissingPackages(lockfilePackages, versionLookup) {
  const missing = /* @__PURE__ */ new Map();
  const existing = /* @__PURE__ */ new Map();
  for (const [packageId, info] of lockfilePackages) {
    const versions = versionLookup.get(info.name);
    if (versions && versions.has(info.version)) {
      existing.set(packageId, info);
    } else {
      missing.set(packageId, info);
    }
  }
  return {
    missing,
    existing,
    stats: {
      total: lockfilePackages.size,
      missing: missing.size,
      existing: existing.size
    }
  };
}
async function exportRegistryState(config = {}) {
  const finalConfig = {
    ...DEFAULT_CONFIG.registryState,
    ...config
  };
  const {
    registryUrl,
    outputPath,
    scope,
    concurrency,
    debug: debugEnabled
  } = finalConfig;
  if (debugEnabled) {
    setDebugMode(true);
  }
  if (!isValidUrl(registryUrl)) {
    throw new Error(`Invalid registry URL: ${registryUrl}`);
  }
  printHeader("Registry State Export");
  printInfo("Registry", registryUrl);
  printInfo("Output", outputPath);
  if (scope) {
    printInfo("Scope", scope);
  }
  const authHeader = await getAuthHeader(registryUrl);
  if (authHeader) {
    debug("Found auth token for registry");
  }
  const listSpinner = createSpinner("Fetching package list...");
  let packageList;
  try {
    packageList = await listAllPackages(registryUrl, { scope, authHeader });
    listSpinner.succeed(`Found ${packageList.size} packages`);
  } catch (error) {
    listSpinner.fail("Failed to list packages");
    throw error;
  }
  if (packageList.size === 0) {
    console.log(chalk3.yellow("No packages found"));
    const emptyState = {
      version: REGISTRY_STATE_VERSION,
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      registry: registryUrl,
      stats: { totalPackages: 0, totalVersions: 0 },
      packages: {}
    };
    await fs6.writeJson(outputPath, emptyState, { spaces: 2 });
    return { success: true, stats: emptyState.stats };
  }
  const metaSpinner = createSpinner("Fetching version metadata...");
  const packages = {};
  let totalVersions = 0;
  let processed = 0;
  const errors = [];
  const limit = pLimit(concurrency);
  const packageNames = Array.from(packageList.keys());
  await Promise.all(
    packageNames.map(
      (name) => limit(async () => {
        try {
          const metadata = await getPackageMetadata(name, registryUrl, { authHeader, abbreviated: true });
          if (metadata?.versions) {
            const versions = Object.keys(metadata.versions);
            packages[name] = versions;
            totalVersions += versions.length;
            debug(`${name}: ${versions.length} versions`);
          } else {
            packages[name] = [];
          }
        } catch (error) {
          debug(`Error fetching metadata for ${name}: ${error.message}`);
          errors.push({ package: name, error: error.message });
          packages[name] = [];
        }
        processed++;
        metaSpinner.text = `Fetching version metadata... (${processed}/${packageNames.length}) - ${totalVersions} versions`;
      })
    )
  );
  if (errors.length > 0) {
    metaSpinner.warn(`Fetched with ${errors.length} errors - ${totalVersions} versions`);
  } else {
    metaSpinner.succeed(`Fetched ${totalVersions} versions from ${packageNames.length} packages`);
  }
  const registryState = {
    version: REGISTRY_STATE_VERSION,
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    registry: registryUrl,
    stats: {
      totalPackages: Object.keys(packages).length,
      totalVersions
    },
    packages
  };
  await fs6.ensureDir(path3.dirname(outputPath));
  await fs6.writeJson(outputPath, registryState, { spaces: 2 });
  console.log(chalk3.green(`
\u2713 Registry state exported to: ${outputPath}`));
  console.log(chalk3.gray(`  ${registryState.stats.totalPackages} packages, ${registryState.stats.totalVersions} versions`));
  return {
    success: errors.length === 0,
    stats: registryState.stats,
    errors: errors.length > 0 ? errors : void 0
  };
}
async function registryStateFromLockfile(config = {}) {
  const {
    lockfilePath = "pnpm-lock.yaml",
    outputPath = "registry-state.json",
    mergeWith,
    registry = "from-lockfile",
    skipOptional = false,
    debug: debugEnabled = false
  } = config;
  if (debugEnabled) {
    setDebugMode(true);
  }
  printHeader("Registry State from Lockfile");
  printInfo("Lockfile", lockfilePath);
  printInfo("Output", outputPath);
  if (mergeWith) {
    printInfo("Merge with", mergeWith);
  }
  const spinner = createSpinner("Parsing lockfile...");
  await validateFile(lockfilePath);
  const lockfileResult = await parseLockfile(lockfilePath, { skipOptional });
  spinner.succeed(`Parsed ${lockfileResult.packages.size} packages from lockfile (v${lockfileResult.lockfileVersion})`);
  const packages = {};
  for (const [, pkg] of lockfileResult.packages) {
    if (!packages[pkg.name]) {
      packages[pkg.name] = [];
    }
    if (!packages[pkg.name].includes(pkg.version)) {
      packages[pkg.name].push(pkg.version);
    }
  }
  let merged = false;
  if (mergeWith && await fs6.pathExists(mergeWith)) {
    const mergeSpinner = createSpinner("Merging with existing registry state...");
    try {
      const existingState = await loadRegistryState(mergeWith);
      for (const [name, versions] of Object.entries(existingState.packages)) {
        if (!packages[name]) {
          packages[name] = [...versions];
        } else {
          for (const version of versions) {
            if (!packages[name].includes(version)) {
              packages[name].push(version);
            }
          }
        }
      }
      merged = true;
      mergeSpinner.succeed("Merged with existing registry state");
    } catch (error) {
      mergeSpinner.warn(`Could not merge: ${error.message}`);
    }
  }
  for (const name of Object.keys(packages)) {
    packages[name].sort();
  }
  const totalPackages = Object.keys(packages).length;
  const totalVersions = Object.values(packages).reduce((sum, v) => sum + v.length, 0);
  const registryState = {
    version: REGISTRY_STATE_VERSION,
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    registry,
    stats: { totalPackages, totalVersions },
    packages
  };
  await fs6.ensureDir(path3.dirname(outputPath));
  await fs6.writeJson(outputPath, registryState, { spaces: 2 });
  console.log(chalk3.green(`
\u2713 Registry state created from lockfile: ${outputPath}`));
  console.log(chalk3.gray(`  ${totalPackages} packages, ${totalVersions} versions${merged ? " (merged)" : ""}`));
  return {
    success: true,
    stats: { totalPackages, totalVersions },
    merged
  };
}
var REGISTRY_STATE_VERSION;
var init_registry_state = __esm({
  "src/commands/registry-state.ts"() {
    "use strict";
    init_constants();
    init_registry();
    init_lockfile();
    init_http();
    init_logger();
    init_validation();
    init_progress();
    REGISTRY_STATE_VERSION = 1;
  }
});

// src/commands/fetch.ts
init_types();
init_constants();
init_lockfile();
import fs7 from "fs-extra";
import path4 from "path";
import pLimit2 from "p-limit";
import chalk4 from "chalk";

// src/core/tarball.ts
init_types();
init_constants();
init_logger();
init_http();
import fs5 from "fs-extra";
import path2 from "path";
import axios from "axios";
import zlib from "zlib";
import { exec as exec2 } from "child_process";
import { promisify as promisify2 } from "util";

// src/utils/files.ts
init_constants();
import fs4 from "fs-extra";
async function getFileSizeString(filePath) {
  try {
    const stats = await fs4.stat(filePath);
    const bytes = stats.size;
    const sizes = ["B", "KB", "MB", "GB"];
    if (bytes === 0) return "0 B";
    const i = Math.floor(Math.log(bytes) / Math.log(SIZES.KB));
    return `${(bytes / Math.pow(SIZES.KB, i)).toFixed(1)} ${sizes[i]}`;
  } catch {
    return "unknown size";
  }
}
async function calculateTimeout(filePath) {
  try {
    const stats = await fs4.stat(filePath);
    const fileSizeMB = stats.size / SIZES.MB;
    const timeout = TIMEOUTS.BASE + Math.floor(fileSizeMB * TIMEOUTS.PER_MB);
    return Math.min(timeout, TIMEOUTS.MAX);
  } catch {
    return TIMEOUTS.BASE;
  }
}
function generateFilename(name, version) {
  return `${name.replace("/", "-").replace("@", "")}-${version}.tgz`;
}

// src/core/tarball.ts
var execAsync2 = promisify2(exec2);
var MAX_MANIFEST_BYTES = SIZES.BUFFER_1MB;
var MAX_README_BYTES = 4 * SIZES.MB;
function readTarball(data, options = {}) {
  const wantReadme = options.readme ?? true;
  return new Promise((resolve, reject) => {
    const gunzip = zlib.createGunzip();
    let pending = Buffer.alloc(0);
    let remaining = 0;
    let padding = 0;
    let collect = null;
    let collectKind = null;
    let collectName = "";
    let longName = null;
    let paxPath = null;
    let readingMeta = null;
    let metaChunks = [];
    let manifest = null;
    let fallbackManifest = null;
    let readme = null;
    let done = false;
    const finish = (error) => {
      if (done) return;
      done = true;
      gunzip.removeAllListeners("data");
      gunzip.destroy();
      if (error) return reject(error);
      const pkg = manifest ?? fallbackManifest;
      if (!pkg || !pkg.name || !pkg.version) {
        return reject(new Error("Invalid package.json - missing name or version"));
      }
      resolve({
        manifest: pkg,
        ...readme && { readme: readme.text, readmeFilename: readme.name }
      });
    };
    const endEntry = () => {
      if (readingMeta) {
        const text = Buffer.concat(metaChunks).toString("utf8");
        if (readingMeta === "L") longName = text.replace(/\0+$/, "");
        else {
          const m = text.match(/(?:^|\n)\d+ path=([^\n]*)\n/);
          if (m) paxPath = m[1];
        }
        readingMeta = null;
        metaChunks = [];
        return;
      }
      if (collect && collectKind) {
        const body = Buffer.concat(collect).toString("utf8");
        try {
          if (collectKind === "readme") readme = { name: collectName, text: body };
          else {
            const parsed = JSON.parse(body);
            if (collectKind === "manifest") manifest = parsed;
            else fallbackManifest ??= parsed;
          }
        } catch (error) {
          debug(`Failed to parse ${collectName}: ${error.message}`);
        }
      }
      collect = null;
      collectKind = null;
      if (manifest && (readme || !wantReadme)) finish();
    };
    const parseOctal = (buf) => {
      if (buf[0] & 128) {
        let n = 0;
        for (let i = 1; i < buf.length; i++) n = n * 256 + buf[i];
        return n;
      }
      const str = buf.toString("ascii").replace(/\0.*$/, "").trim();
      return str ? parseInt(str, 8) : 0;
    };
    const onHeader = (header) => {
      if (header.every((b) => b === 0)) {
        finish();
        return false;
      }
      const type = String.fromCharCode(header[156] || 48);
      const size = parseOctal(header.subarray(124, 136));
      const nameField = header.subarray(0, 100).toString("utf8").replace(/\0.*$/s, "");
      const isUstar = header.subarray(257, 262).toString("ascii") === "ustar";
      const prefix = isUstar ? header.subarray(345, 500).toString("utf8").replace(/\0.*$/s, "") : "";
      remaining = size;
      padding = (512 - size % 512) % 512;
      if (type === "L" || type === "x") {
        readingMeta = type;
        metaChunks = [];
        return true;
      }
      if (type === "g") return true;
      const entryPath = paxPath ?? longName ?? (prefix ? `${prefix}/${nameField}` : nameField);
      paxPath = null;
      longName = null;
      if (type !== "0" && type !== "\0" && type !== "7") return true;
      const parts = entryPath.replace(/^\.\//, "").split("/");
      if (parts.length === 2) {
        const base = parts[1];
        if (base === "package.json" && size <= MAX_MANIFEST_BYTES) {
          collectKind = parts[0] === "package" ? "manifest" : "fallbackManifest";
        } else if (wantReadme && /^readme(\.|$)/i.test(base) && size <= MAX_README_BYTES && !readme) {
          collectKind = "readme";
        }
      } else if (parts.length === 1 && parts[0] === "package.json" && size <= MAX_MANIFEST_BYTES) {
        collectKind = "manifest";
      }
      if (collectKind) {
        collect = [];
        collectName = parts[parts.length - 1];
      }
      return true;
    };
    gunzip.on("data", (chunk) => {
      pending = pending.length ? Buffer.concat([pending, chunk]) : chunk;
      let offset = 0;
      while (!done) {
        if (remaining > 0) {
          const take = Math.min(remaining, pending.length - offset);
          if (take === 0) break;
          const slice = pending.subarray(offset, offset + take);
          if (readingMeta) metaChunks.push(Buffer.from(slice));
          else if (collect) collect.push(Buffer.from(slice));
          offset += take;
          remaining -= take;
          if (remaining === 0) {
            endEntry();
          }
          continue;
        }
        if (padding > 0) {
          const skip = Math.min(padding, pending.length - offset);
          if (skip === 0) break;
          offset += skip;
          padding -= skip;
          continue;
        }
        if (pending.length - offset < 512) break;
        const header = pending.subarray(offset, offset + 512);
        offset += 512;
        if (!onHeader(header)) break;
        if (remaining === 0) endEntry();
      }
      pending = offset >= pending.length ? Buffer.alloc(0) : pending.subarray(offset);
    });
    gunzip.on("end", () => finish());
    gunzip.on("error", (error) => finish(new Error(`Corrupt tarball: ${error.message}`)));
    gunzip.end(data);
  });
}
async function getPackageInfo(tarballPath) {
  const { manifest } = await readTarball(await fs5.readFile(tarballPath), { readme: false });
  return manifest;
}
async function getPackageInfoSimple(tarballPath) {
  const commands = [
    `tar -xzf "${tarballPath}" -O package/package.json`,
    `tar -xzf "${tarballPath}" -O "*/package.json"`,
    `tar -xzf "${tarballPath}" -O package.json`
  ];
  for (const command of commands) {
    try {
      const { stdout } = await execAsync2(command, {
        timeout: TIMEOUTS.PACKAGE_INFO,
        maxBuffer: SIZES.BUFFER_1MB
      });
      if (stdout.trim()) {
        const packageJson = JSON.parse(stdout);
        if (packageJson.name && packageJson.version) {
          return packageJson;
        }
      }
    } catch {
      continue;
    }
  }
  throw new Error(`Could not extract package.json from ${path2.basename(tarballPath)}`);
}
async function downloadTarball(tarballUrl, outputPath, options = {}) {
  const { authHeader = null } = options;
  const packageId = path2.basename(outputPath, ".tgz");
  if (await fs5.pathExists(outputPath)) {
    return {
      status: Status.SKIPPED,
      package: packageId,
      reason: "Already downloaded",
      path: outputPath
    };
  }
  try {
    const headers = {};
    if (authHeader) {
      headers["Authorization"] = authHeader;
    }
    const response = await axios({
      method: "GET",
      url: tarballUrl,
      headers,
      responseType: "stream",
      httpAgent,
      httpsAgent,
      timeout: TIMEOUTS.DOWNLOAD * 2,
      validateStatus: (status) => status === 200
    });
    await fs5.ensureDir(path2.dirname(outputPath));
    const writer = fs5.createWriteStream(outputPath);
    response.data.pipe(writer);
    return new Promise((resolve, reject) => {
      writer.on("finish", () => {
        resolve({
          status: Status.SUCCESS,
          package: packageId,
          path: outputPath,
          size: writer.bytesWritten
        });
      });
      writer.on("error", async (error) => {
        await fs5.unlink(outputPath).catch(() => {
        });
        reject(error);
      });
    });
  } catch (error) {
    await fs5.unlink(outputPath).catch(() => {
    });
    return {
      status: Status.ERROR,
      package: packageId,
      error: error.response ? `HTTP ${error.response.status}` : error.message
    };
  }
}
async function downloadPackage(name, version, tarballUrl, outputDir, options = {}) {
  const filename = generateFilename(name, version);
  const outputPath = path2.join(outputDir, filename);
  const result = await downloadTarball(tarballUrl, outputPath, options);
  return {
    ...result,
    name,
    version
  };
}

// src/commands/fetch.ts
init_logger();
init_http();
init_validation();
init_progress();
async function fetchDependencies(config = {}) {
  const finalConfig = {
    ...DEFAULT_CONFIG.fetch,
    ...config
  };
  const {
    lockfilePath,
    outputDir,
    concurrency,
    registryUrl,
    registryStatePath,
    skipOptional,
    excludeScopes = [],
    excludePackages = [],
    scopeRegistries = {},
    debug: debugEnabled
  } = finalConfig;
  if (debugEnabled) {
    setDebugMode(true);
  }
  await validateFile(lockfilePath, "Lockfile");
  validateRegistryUrl(registryUrl);
  await fs7.ensureDir(outputDir);
  printHeader("Fetch Dependencies");
  printInfo("Lockfile", lockfilePath);
  printInfo("Output", outputDir);
  printInfo("Registry", registryUrl);
  if (skipOptional) {
    printInfo("Options", "Skipping optional dependencies");
  }
  const parseSpinner = createSpinner("Parsing lockfile...");
  const { packages } = await parseLockfile(lockfilePath, {
    registryUrl,
    skipOptional,
    excludeScopes,
    excludePackages,
    scopeRegistries
  });
  parseSpinner.succeed(`Found ${chalk4.bold(packages.size)} packages in lockfile`);
  let packagesToFetch = packages;
  let preExistingInRegistry = 0;
  if (registryStatePath) {
    const stateSpinner = createSpinner("Loading registry state...");
    try {
      const { loadRegistryState: loadRegistryState2, buildVersionLookup: buildVersionLookup2, filterMissingPackages: filterMissingPackages2 } = await Promise.resolve().then(() => (init_registry_state(), registry_state_exports));
      const registryState = await loadRegistryState2(registryStatePath);
      const versionLookup = buildVersionLookup2(registryState);
      const { missing, stats } = filterMissingPackages2(packages, versionLookup);
      packagesToFetch = missing;
      preExistingInRegistry = stats.existing;
      stateSpinner.succeed(`Registry state: ${stats.existing} exist, ${stats.missing} to fetch`);
    } catch (error) {
      stateSpinner.fail(`Failed to load registry state: ${error.message}`);
      throw error;
    }
  }
  if (packagesToFetch.size === 0) {
    console.log(chalk4.green("\n\u2713 All packages already exist!"));
    return {
      success: true,
      total: packages.size,
      downloaded: 0,
      skipped: preExistingInRegistry,
      failed: 0,
      errors: []
    };
  }
  const checkSpinner = createSpinner("Checking existing files...");
  let preExistingFiles = 0;
  const packagesArray = Array.from(packagesToFetch.values());
  const existingFiles = new Set(await fs7.readdir(outputDir));
  for (const pkg of packagesArray) {
    if (existingFiles.has(generateFilename(pkg.name, pkg.version))) {
      preExistingFiles++;
    }
  }
  if (preExistingFiles > 0) {
    checkSpinner.succeed(`Found ${preExistingFiles} packages already downloaded`);
  } else {
    checkSpinner.succeed("No existing packages found");
  }
  const metadata = {
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    lockfilePath: path4.resolve(lockfilePath),
    registryUrl,
    packageCount: packagesToFetch.size,
    packages: Array.from(packagesToFetch.values()).map((p) => ({
      name: p.name,
      version: p.version,
      dev: p.dev,
      optional: p.optional
    }))
  };
  await fs7.writeJson(path4.join(outputDir, "metadata.json"), metadata, { spaces: 2 });
  const limit = pLimit2(concurrency);
  const progress = new ProgressTracker("Downloading", packagesArray.length, preExistingFiles);
  const errors = [];
  let downloaded = 0;
  let skipped = preExistingFiles;
  const downloadPromises = packagesArray.map(
    (pkg) => limit(async () => {
      const packageAuth = await getAuthHeader(pkg.registryUrl || registryUrl);
      const result = await downloadPackage(pkg.name, pkg.version, pkg.tarballUrl, outputDir, {
        authHeader: packageAuth
      });
      if (result.status === Status.SUCCESS) {
        downloaded++;
        progress.success();
      } else if (result.status === Status.SKIPPED) {
        if (result.reason !== "Already downloaded") {
          skipped++;
          progress.skip();
        }
      } else {
        errors.push(result);
        progress.fail();
      }
      return result;
    })
  );
  await Promise.all(downloadPromises);
  progress.complete();
  const bundleInfo = {
    created: (/* @__PURE__ */ new Date()).toISOString(),
    lockfilePath: path4.resolve(lockfilePath),
    registryUrl,
    totalPackages: packagesToFetch.size,
    successfulDownloads: downloaded,
    skippedDownloads: skipped,
    failedDownloads: errors.length,
    errors: errors.map((e) => ({
      package: e.package,
      error: e.error
    }))
  };
  await fs7.writeJson(path4.join(outputDir, "bundle-info.json"), bundleInfo, { spaces: 2 });
  printSummary({
    total: packages.size,
    downloaded,
    skipped: preExistingInRegistry + skipped,
    failed: errors.length
  });
  printErrors(errors);
  if (errors.length === 0) {
    console.log(chalk4.green(`
\u2713 All packages downloaded to ${path4.resolve(outputDir)}`));
  }
  return {
    success: errors.length === 0,
    total: packages.size,
    downloaded,
    skipped: preExistingInRegistry + skipped,
    failed: errors.length,
    errors
  };
}

// src/commands/publish.ts
init_types();
init_constants();
init_registry();
import fs9 from "fs-extra";
import path6 from "path";
import pLimit3 from "p-limit";
import chalk5 from "chalk";

// src/core/publisher.ts
init_types();
init_constants();
init_http();
init_logger();
import crypto from "crypto";
import fs8 from "fs/promises";
import path5 from "path";
init_registry();
function detectPrereleaseTag(version) {
  const semverMatch = version.match(/^\d+\.\d+\.\d+-([a-zA-Z]+)/);
  if (semverMatch) {
    const identifier = semverMatch[1].toLowerCase();
    for (const { pattern, tag } of PRERELEASE_PATTERNS) {
      const patternName = pattern.replace("-", "");
      if (identifier === patternName) {
        return tag;
      }
    }
    return identifier;
  }
  const numericPrerelease = /^\d+\.\d+\.\d+-\d+$/;
  if (numericPrerelease.test(version)) {
    return "prerelease";
  }
  for (const { pattern, tag } of PRERELEASE_PATTERNS) {
    if (version.includes(pattern)) {
      return tag;
    }
  }
  return null;
}
function generateVersionTag(version) {
  return `${VERSION_TAG_PREFIX}-${version.replace(/\./g, "-")}`;
}
function compareVersions(a, b) {
  const parse = (v) => {
    const [core, pre] = v.replace(/^v/, "").split("+")[0].split(/-(.*)/s);
    return { nums: core.split(".").map((n) => parseInt(n, 10) || 0), pre: pre ? pre.split(".") : [] };
  };
  const x = parse(a);
  const y = parse(b);
  for (let i = 0; i < 3; i++) {
    if ((x.nums[i] ?? 0) !== (y.nums[i] ?? 0)) return (x.nums[i] ?? 0) < (y.nums[i] ?? 0) ? -1 : 1;
  }
  if (!x.pre.length || !y.pre.length) return x.pre.length === y.pre.length ? 0 : x.pre.length ? -1 : 1;
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i++) {
    const p = x.pre[i];
    const q = y.pre[i];
    if (p === void 0) return -1;
    if (q === void 0) return 1;
    if (p === q) continue;
    const pn = /^\d+$/.test(p);
    const qn = /^\d+$/.test(q);
    if (pn && qn) return parseInt(p, 10) < parseInt(q, 10) ? -1 : 1;
    if (pn !== qn) return pn ? -1 : 1;
    return p < q ? -1 : 1;
  }
  return 0;
}
function buildVersionManifest(contents, data, registryUrl) {
  const manifest = { ...contents.manifest };
  const name = String(manifest.name);
  const version = String(manifest.version).trim().replace(/^[=v]+/, "");
  manifest.version = version;
  if (typeof manifest.bin === "string") {
    manifest.bin = { [name.replace(/^@[^/]+\//, "")]: manifest.bin };
  }
  if (manifest.bin && typeof manifest.bin === "object") {
    const bin = {};
    for (const [k, v] of Object.entries(manifest.bin)) {
      bin[path5.posix.basename(k)] = path5.posix.normalize(path5.posix.join("/", String(v))).slice(1);
    }
    manifest.bin = bin;
  }
  if (manifest.bundledDependencies !== void 0 && manifest.bundleDependencies === void 0) {
    manifest.bundleDependencies = manifest.bundledDependencies;
    delete manifest.bundledDependencies;
  }
  if (contents.readme !== void 0 && manifest.readme === void 0) {
    manifest.readme = contents.readme;
    manifest.readmeFilename = contents.readmeFilename;
  }
  const tarballName = `${name}-${version}.tgz`;
  manifest._id = `${name}@${version}`;
  manifest._nodeVersion = process.versions.node;
  manifest.dist = {
    ...manifest.dist,
    integrity: `sha512-${crypto.createHash("sha512").update(data).digest("base64")}`,
    shasum: crypto.createHash("sha1").update(data).digest("hex"),
    tarball: new URL(`${name}/-/${tarballName}`, registryUrl.replace(/\/?$/, "/")).href.replace(/^https:\/\//, "http://")
  };
  return { manifest, tarballName };
}
var RETRYABLE_STATUS = /* @__PURE__ */ new Set([408, 429, 500, 502, 503, 504]);
function registryError(statusCode, body) {
  let detail = body.trim().slice(0, 500);
  try {
    const parsed = JSON.parse(body);
    detail = parsed.error || parsed.reason || parsed.message || detail;
  } catch {
  }
  return `HTTP ${statusCode}${detail ? `: ${detail}` : ""}`;
}
async function publishPackage(tarballPath, registryUrl, options = {}) {
  const {
    packageInfo = null,
    maxRetries = RETRY.MAX_ATTEMPTS,
    dryRun = false,
    timeout = TIMEOUTS.PUBLISH_IDLE
  } = options;
  let packageIdentifier = packageInfo ? `${packageInfo.name}@${packageInfo.version}` : path5.basename(tarballPath, ".tgz");
  let name = packageInfo?.name;
  let version = packageInfo?.version;
  try {
    const data = await fs8.readFile(tarballPath);
    const contents = await readTarball(data);
    name = contents.manifest.name;
    version = contents.manifest.version;
    packageIdentifier = `${name}@${version}`;
    if (contents.manifest.private) {
      return {
        status: Status.ERROR,
        package: packageIdentifier,
        name,
        version,
        error: 'Package is marked "private": true'
      };
    }
    let tag = detectPrereleaseTag(version) || "latest";
    let note;
    if (tag === "latest" && !dryRun) {
      const current = await getPackument(name, registryUrl);
      const latest = current.status === "found" ? current.summary.distTags.latest : void 0;
      if (latest && compareVersions(latest, version) > 0) {
        tag = generateVersionTag(version);
        note = `Published with tag ${tag} (older than latest ${latest})`;
      }
    }
    if (dryRun) {
      return { status: Status.SUCCESS, package: packageIdentifier, name, version, dryRun: true, tag };
    }
    const { manifest, tarballName } = buildVersionManifest(contents, data, registryUrl);
    const body = JSON.stringify({
      _id: name,
      name,
      description: contents.manifest.description,
      "dist-tags": { [tag]: manifest.version },
      versions: { [manifest.version]: manifest },
      access: null,
      _attachments: {
        [tarballName]: {
          content_type: "application/octet-stream",
          data: data.toString("base64"),
          length: data.length
        }
      }
    });
    const headers = {
      "Content-Type": "application/json",
      Accept: "application/json",
      "npm-command": "publish"
    };
    const authHeader = await getAuthHeader(registryUrl);
    if (authHeader) headers["Authorization"] = authHeader;
    const url = `${registryUrl.replace(/\/$/, "")}/${encodePackageName(name)}`;
    let lastError = "Unknown error";
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      let statusCode = 0;
      let responseBody = "";
      try {
        const res = await request(url, { method: "PUT", headers, body, idleTimeout: timeout });
        statusCode = res.statusCode;
        responseBody = res.data;
      } catch (error) {
        lastError = error.message;
        if (attempt < maxRetries) {
          const backoff = calculateBackoffDelay(attempt);
          debug(`Retry ${attempt}/${maxRetries} for ${packageIdentifier} in ${backoff}ms: ${lastError}`);
          await sleep(backoff);
          continue;
        }
        break;
      }
      if (statusCode >= 200 && statusCode < 300) {
        notePublished(name, version, tag, registryUrl);
        return {
          status: Status.SUCCESS,
          package: packageIdentifier,
          name,
          version,
          attempt,
          size: data.length,
          tag,
          ...note && { note }
        };
      }
      if (statusCode === 409) {
        const existence = await packageExists(name, version, registryUrl, { useCache: false });
        if (existence.status === Existence.NOT_EXISTS) {
          return {
            status: Status.ERROR,
            package: packageIdentifier,
            name,
            version,
            orphan: true,
            error: `ORPHAN: tarball present on registry storage but ${name}@${version} is missing from the manifest (raced/partial publish). Cannot be fixed over HTTP \u2014 delete the orphan tarball for this version from the registry host's storage (storage/${name}/), then republish.`
          };
        }
        if (existence.status === Existence.UNCERTAIN) {
          return {
            status: Status.ERROR,
            package: packageIdentifier,
            name,
            version,
            error: `Conflict (409) but existence is uncertain: ${existence.error || "unknown"}`
          };
        }
        if (attempt > 1) {
          return { status: Status.SUCCESS, package: packageIdentifier, name, version, attempt, size: data.length, tag };
        }
        return { status: Status.SKIPPED, package: packageIdentifier, name, version, reason: "Already published" };
      }
      lastError = registryError(statusCode, responseBody);
      if (RETRYABLE_STATUS.has(statusCode) && attempt < maxRetries) {
        const backoff = statusCode === 429 ? 3e4 * attempt : calculateBackoffDelay(attempt);
        debug(`Retry ${attempt}/${maxRetries} for ${packageIdentifier} in ${backoff}ms: ${lastError}`);
        await sleep(backoff);
        continue;
      }
      break;
    }
    return {
      status: Status.ERROR,
      package: packageIdentifier,
      name,
      version,
      error: lastError,
      attempt: maxRetries
    };
  } catch (error) {
    return {
      status: Status.ERROR,
      package: packageIdentifier,
      name,
      version,
      error: error.message
    };
  }
}

// src/commands/publish.ts
init_http();
init_logger();
init_validation();
init_progress();
function isBlockedRegistry(registryUrl) {
  try {
    const url = new URL(registryUrl);
    return BLOCKED_REGISTRIES.some(
      (blocked) => url.hostname === blocked || url.hostname.endsWith("." + blocked)
    );
  } catch {
    return false;
  }
}
async function publishPackages(config = {}) {
  const finalConfig = {
    ...DEFAULT_CONFIG.publish,
    ...config
  };
  const {
    packagesDir,
    registryUrl,
    concurrency,
    skipExisting,
    dryRun,
    timeout,
    publishReportPath,
    debug: debugEnabled
  } = finalConfig;
  if (debugEnabled) {
    setDebugMode(true);
  }
  validateRegistryUrl(registryUrl);
  await validateDirectory(packagesDir, "Packages directory");
  if (isBlockedRegistry(registryUrl)) {
    throw new Error(
      `BLOCKED: Cannot publish to public registry "${registryUrl}"!
This tool is designed for private/local registries only.
Publishing to public registries like npmjs.org could:
  - Expose internal packages publicly
  - Cause naming conflicts with existing packages
  - Violate npm terms of service

Use a local registry like Verdaccio instead.`
    );
  }
  printHeader("Publish Packages", dryRun ? chalk5.yellow("DRY RUN MODE") : void 0);
  printInfo("Packages", packagesDir);
  printInfo("Registry", registryUrl);
  console.log("");
  const authSpinner = createSpinner("Verifying authentication...");
  try {
    const username = await verifyAuth(registryUrl);
    authSpinner.succeed(`Authenticated as ${chalk5.bold(username)}`);
  } catch (error) {
    if (dryRun) {
      authSpinner.warn("Could not verify authentication (dry run mode)");
    } else {
      authSpinner.fail("Authentication failed");
      throw error;
    }
  }
  const files = await fs9.readdir(packagesDir);
  const tarballs = files.filter((f) => f.endsWith(".tgz")).map((f) => path6.join(packagesDir, f));
  if (tarballs.length === 0) {
    console.log(chalk5.yellow("No package tarballs found"));
    return { success: true, total: 0, published: 0, skipped: 0, failed: 0, errors: [], dryRun };
  }
  console.log(chalk5.gray(`Found ${tarballs.length} packages to process
`));
  const infoSpinner = createSpinner("Extracting package information...");
  const packageInfoCache = /* @__PURE__ */ new Map();
  let infoExtracted = 0;
  let infoErrors = 0;
  const infoLimit = pLimit3(CONCURRENCY.PACKAGE_INFO);
  await Promise.all(
    tarballs.map(
      (tarball) => infoLimit(async () => {
        try {
          const info = await getPackageInfo(tarball);
          const packageId = `${info.name}@${info.version}`;
          packageInfoCache.set(tarball, { info: { name: info.name, version: info.version }, packageId });
          infoExtracted++;
        } catch {
          infoErrors++;
        }
        infoSpinner.text = `Extracting package information... (${infoExtracted + infoErrors}/${tarballs.length})`;
      })
    )
  );
  infoSpinner.succeed(`Extracted info from ${infoExtracted} packages${infoErrors > 0 ? chalk5.yellow(` (${infoErrors} failed)`) : ""}`);
  const preCheckedPackages = /* @__PURE__ */ new Map();
  let preSkippedCount = 0;
  if (skipExisting && !dryRun) {
    const checkSpinner = createSpinner("Pre-checking existing packages...");
    const checkLimit = pLimit3(CONCURRENCY.PRE_CHECK);
    await Promise.all(
      tarballs.map(
        (tarball) => checkLimit(async () => {
          const cached = packageInfoCache.get(tarball);
          if (!cached) return;
          const result = await packageExists(cached.info.name, cached.info.version, registryUrl);
          if (result.status === Existence.EXISTS && result.certain) {
            preCheckedPackages.set(cached.packageId, { exists: true, certain: true });
            preSkippedCount++;
          } else if (result.status === Existence.NOT_EXISTS && result.certain) {
            preCheckedPackages.set(cached.packageId, { exists: false, certain: true });
          } else {
            preCheckedPackages.set(cached.packageId, { exists: false, certain: false });
          }
        })
      )
    );
    const toPublish = tarballs.length - preSkippedCount;
    checkSpinner.succeed(`Pre-check: ${preSkippedCount} exist, ${toPublish} to publish`);
    if (preSkippedCount === tarballs.length) {
      console.log(chalk5.yellow("\nAll packages already exist - nothing to publish"));
      return { success: true, total: tarballs.length, published: 0, skipped: preSkippedCount, failed: 0, errors: [], dryRun };
    }
  }
  const groups = /* @__PURE__ */ new Map();
  for (const tarball of tarballs) {
    const cached = packageInfoCache.get(tarball);
    const name = cached?.info.name ?? path6.basename(tarball, ".tgz");
    const list = groups.get(name);
    if (list) list.push(tarball);
    else groups.set(name, [tarball]);
  }
  for (const list of groups.values()) {
    list.sort(
      (a, b) => compareVersions(packageInfoCache.get(a)?.info.version ?? "0.0.0", packageInfoCache.get(b)?.info.version ?? "0.0.0")
    );
  }
  const orderedGroups = await Promise.all(
    Array.from(groups.values()).map(async (list) => {
      const sizes = await Promise.all(list.map((t) => fs9.stat(t).then((st) => st.size, () => 0)));
      return { list, bytes: sizes.reduce((a, b) => a + b, 0) };
    })
  );
  orderedGroups.sort((a, b) => b.bytes - a.bytes);
  const limit = pLimit3(concurrency);
  const progress = new ProgressTracker("Publishing", tarballs.length, preSkippedCount);
  const errors = [];
  const publishedList = [];
  let published = 0;
  let skipped = preSkippedCount;
  await Promise.all(
    orderedGroups.map(
      ({ list: groupTarballs }) => limit(async () => {
        for (const tarball of groupTarballs) {
          const cached = packageInfoCache.get(tarball);
          const packageId = cached?.packageId || path6.basename(tarball, ".tgz");
          if (skipExisting && cached) {
            const preCheck = preCheckedPackages.get(packageId);
            if (preCheck?.exists && preCheck?.certain) {
              continue;
            }
          }
          const result = await publishPackage(tarball, registryUrl, {
            packageInfo: cached?.info,
            dryRun,
            ...timeout !== void 0 && { timeout: timeout * 1e3 }
          });
          if (result.status === Status.SUCCESS) {
            published++;
            progress.success();
            const publishedName = result.name || cached?.info.name;
            const publishedVersion = result.version || cached?.info.version;
            if (publishedName && publishedVersion) {
              publishedList.push({ name: publishedName, version: publishedVersion });
              console.log(chalk5.green(`\u2705 published: ${publishedName}@${publishedVersion}`));
            }
          } else if (result.status === Status.SKIPPED) {
            skipped++;
            progress.skip();
          } else {
            errors.push(result);
            progress.fail();
          }
        }
      })
    )
  );
  progress.complete();
  let realErrors = errors;
  if (errors.length > 0 && !dryRun) {
    const verifySpinner = createSpinner("Verifying failed packages...");
    const verifyLimit = pLimit3(CONCURRENCY.VERIFY);
    let falseNegatives = 0;
    const verifiedErrors = [];
    await Promise.all(
      errors.map(
        (error) => verifyLimit(async () => {
          if (error.error?.includes("404") && error.name && error.version) {
            const result = await packageExists(error.name, error.version, registryUrl, { useCache: false });
            if (result.status === Existence.EXISTS) {
              falseNegatives++;
              published++;
              publishedList.push({ name: error.name, version: error.version });
              console.log(chalk5.green(`\u2705 published: ${error.name}@${error.version}\uFF08404 \u590D\u6838\u5DF2\u5B58\u5728\uFF09`));
              return;
            }
          }
          verifiedErrors.push(error);
        })
      )
    );
    realErrors = verifiedErrors;
    if (falseNegatives > 0) {
      verifySpinner.succeed(`Verification: ${falseNegatives} false negatives corrected`);
    } else {
      verifySpinner.succeed("Verification complete");
    }
  }
  const orphanErrors = realErrors.filter((e) => e.orphan);
  const report = {
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    registry: registryUrl,
    dryRun,
    total: tarballs.length,
    published,
    skipped,
    failed: realErrors.length,
    orphans: orphanErrors.length,
    errors: realErrors.map((e) => ({
      package: e.package,
      error: e.error,
      ...e.orphan ? { orphan: true } : {}
    }))
  };
  if (orphanErrors.length > 0) {
    console.log(
      chalk5.red(
        `
\u26A0 ${orphanErrors.length} ORPHAN(s): tarball on registry storage but version missing from manifest.
  These cannot be fixed by re-publishing \u2014 the orphan tarball must be deleted from the
  registry host's storage, then re-published. Affected:`
      )
    );
    for (const e of orphanErrors) console.log(chalk5.red(`    \u2022 ${e.package}`));
  }
  await fs9.writeJson(
    path6.join(packagesDir, dryRun ? "dry-run-report.json" : "publish-report.json"),
    report,
    { spaces: 2 }
  );
  if (publishReportPath) {
    const reportAbsolute = path6.resolve(process.cwd(), publishReportPath);
    await fs9.ensureDir(path6.dirname(reportAbsolute));
    const publishedReport = {
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      registry: registryUrl,
      dryRun,
      publishedCount: published,
      packages: publishedList
    };
    await fs9.writeJson(reportAbsolute, publishedReport, { spaces: 2 });
    console.log(chalk5.gray(`\u{1F4C4} Published package list saved to: ${publishReportPath}`));
  }
  printSummary({
    total: tarballs.length,
    [dryRun ? "wouldPublish" : "published"]: published,
    skipped,
    failed: realErrors.length
  });
  printErrors(realErrors);
  const resultMessage = dryRun ? `Dry run complete` : realErrors.length === 0 ? `All packages published successfully!` : `Completed with ${realErrors.length} errors`;
  console.log(realErrors.length === 0 ? chalk5.green(`
\u2713 ${resultMessage}`) : chalk5.yellow(`
\u26A0 ${resultMessage}`));
  return {
    success: realErrors.length === 0,
    total: tarballs.length,
    published,
    skipped,
    failed: realErrors.length,
    errors: realErrors,
    dryRun
  };
}

// src/commands/sync.ts
init_types();
init_constants();
init_registry();
import fs10 from "fs-extra";
import path7 from "path";
import pLimit4 from "p-limit";
import chalk6 from "chalk";
init_http();
init_logger();
init_validation();
init_progress();
async function syncRegistries(config = {}) {
  const finalConfig = {
    ...DEFAULT_CONFIG.sync,
    ...config
  };
  const {
    sourceRegistry,
    destRegistry,
    outputDir,
    scope,
    packageList,
    maxVersions,
    sinceDate,
    concurrency,
    skipExisting,
    downloadOnly,
    publishOnly,
    dryRun,
    debug: debugEnabled
  } = finalConfig;
  if (debugEnabled) {
    setDebugMode(true);
  }
  validateRegistryUrl(sourceRegistry);
  if (!downloadOnly) {
    validateRegistryUrl(destRegistry);
  }
  if (isPublicRegistry(sourceRegistry) && !scope && !packageList) {
    console.log(chalk6.red("\n\u{1F6AB} BLOCKED: Syncing from public npm registry without filters"));
    console.log(chalk6.yellow("\nThe public npm registry contains millions of packages."));
    console.log(chalk6.white("\nUse one of these options:"));
    console.log(chalk6.gray("  --scope @mycompany        Only sync packages in a scope"));
    console.log(chalk6.gray("  --package-list file.txt   Sync packages listed in a file"));
    throw new Error("Full sync from public npm registry is blocked for safety");
  }
  printHeader("Registry Sync", dryRun ? chalk6.yellow("DRY RUN MODE") : void 0);
  printInfo("Source", sourceRegistry);
  if (!downloadOnly) {
    printInfo("Destination", destRegistry);
  }
  printInfo("Output", outputDir);
  if (scope) printInfo("Scope", scope);
  if (maxVersions) printInfo("Max versions", maxVersions.toString());
  if (sinceDate) printInfo("Since", sinceDate);
  await fs10.ensureDir(outputDir);
  const sourceAuthHeader = await getAuthHeader(sourceRegistry);
  if (sourceAuthHeader) debug("Found credentials for source registry");
  const packagesToSync = /* @__PURE__ */ new Map();
  if (publishOnly) {
    const spinner = createSpinner("Scanning for existing tarballs...");
    const files = await fs10.readdir(outputDir);
    const tarballs2 = files.filter((f) => f.endsWith(".tgz"));
    for (const tarball of tarballs2) {
      try {
        const tarballPath = path7.join(outputDir, tarball);
        const info = await getPackageInfo(tarballPath);
        if (!packagesToSync.has(info.name)) {
          packagesToSync.set(info.name, { name: info.name, tarballs: [] });
        }
        packagesToSync.get(info.name).tarballs.push({
          version: info.version,
          path: tarballPath,
          name: info.name
        });
      } catch (e) {
        debug(`Could not read ${tarball}: ${e.message}`);
      }
    }
    spinner.succeed(`Found ${tarballs2.length} tarballs for ${packagesToSync.size} packages`);
  } else if (packageList) {
    const spinner = createSpinner("Reading package list...");
    let packageNames;
    if (await fs10.pathExists(packageList)) {
      const content = await fs10.readFile(packageList, "utf8");
      packageNames = content.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
    } else {
      packageNames = packageList.split(",").map((p) => p.trim());
    }
    for (const name of packageNames) {
      packagesToSync.set(name, { name });
    }
    spinner.succeed(`Loaded ${packagesToSync.size} packages from list`);
  } else {
    const spinner = createSpinner("Fetching package list from source...");
    try {
      const list = await listAllPackages(sourceRegistry, { scope, authHeader: sourceAuthHeader });
      for (const [name] of list) {
        packagesToSync.set(name, { name });
      }
      spinner.succeed(`Found ${packagesToSync.size} packages`);
    } catch (error) {
      spinner.fail("Failed to list packages");
      throw error;
    }
  }
  if (packagesToSync.size === 0) {
    console.log(chalk6.yellow("No packages to sync"));
    return { success: true, packages: 0, versions: 0, downloaded: 0, published: 0, skipped: 0, failed: 0 };
  }
  const downloadResults = { downloaded: 0, skipped: 0, failed: 0, errors: [] };
  const tarballs = [];
  if (!publishOnly) {
    const metaSpinner = createSpinner("Fetching metadata and downloading...");
    const limit = pLimit4(concurrency);
    let processed = 0;
    await Promise.all(
      Array.from(packagesToSync.entries()).map(
        ([name]) => limit(async () => {
          try {
            const metadata = await getPackageMetadata(name, sourceRegistry, { authHeader: sourceAuthHeader });
            if (!metadata?.versions) {
              processed++;
              return;
            }
            let versions = Object.keys(metadata.versions);
            if (sinceDate && metadata.time) {
              const sinceTime = new Date(sinceDate).getTime();
              versions = versions.filter((v) => {
                const vTime = metadata.time?.[v];
                return vTime && new Date(vTime).getTime() >= sinceTime;
              });
            }
            if (maxVersions && versions.length > maxVersions) {
              if (metadata.time) {
                versions.sort((a, b) => {
                  const timeA = new Date(metadata.time?.[a] || 0).getTime();
                  const timeB = new Date(metadata.time?.[b] || 0).getTime();
                  return timeB - timeA;
                });
              }
              versions = versions.slice(0, maxVersions);
            }
            for (const version of versions) {
              const versionData = metadata.versions[version];
              if (!versionData?.dist?.tarball) continue;
              const filename = generateFilename(name, version);
              const outputPath = path7.join(outputDir, filename);
              if (dryRun) {
                tarballs.push({ path: outputPath, name, version, dryRun: true });
                downloadResults.downloaded++;
                continue;
              }
              const result = await downloadTarball(versionData.dist.tarball, outputPath, { authHeader: sourceAuthHeader });
              if (result.status === Status.SUCCESS) {
                downloadResults.downloaded++;
                tarballs.push({ path: outputPath, name, version });
              } else if (result.status === Status.SKIPPED) {
                downloadResults.skipped++;
                tarballs.push({ path: outputPath, name, version });
              } else {
                downloadResults.failed++;
                downloadResults.errors.push({ ...result, name, version });
              }
            }
            processed++;
            metaSpinner.text = `Processing... (${processed}/${packagesToSync.size}) - Downloaded: ${downloadResults.downloaded}`;
          } catch (error) {
            debug(`Error processing ${name}: ${error.message}`);
            processed++;
          }
        })
      )
    );
    metaSpinner.succeed(`Download: \u2713 ${downloadResults.downloaded} | \u2298 ${downloadResults.skipped} | \u2717 ${downloadResults.failed}`);
  } else {
    for (const [, pkg] of packagesToSync) {
      if (pkg.tarballs) {
        tarballs.push(...pkg.tarballs);
      }
    }
  }
  const manifest = {
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    source: sourceRegistry,
    destination: destRegistry,
    scope,
    totalPackages: packagesToSync.size,
    totalVersions: tarballs.length,
    downloaded: downloadResults.downloaded,
    skipped: downloadResults.skipped,
    failed: downloadResults.failed,
    tarballs: tarballs.map((t) => ({ name: t.name, version: t.version, file: path7.basename(t.path) }))
  };
  await fs10.writeJson(path7.join(outputDir, "sync-manifest.json"), manifest, { spaces: 2 });
  const publishResults = { published: 0, skipped: 0, failed: 0, errors: [] };
  if (!downloadOnly && tarballs.length > 0 && !dryRun) {
    const authSpinner = createSpinner("Verifying destination auth...");
    try {
      const username = await verifyAuth(destRegistry);
      authSpinner.succeed(`Authenticated as ${chalk6.bold(username)}`);
    } catch (error) {
      authSpinner.fail("Authentication failed");
      throw error;
    }
    const existsInDest = /* @__PURE__ */ new Set();
    if (skipExisting) {
      const checkLimit = pLimit4(CONCURRENCY.PRE_CHECK);
      await Promise.all(
        tarballs.map(
          (t) => checkLimit(async () => {
            const result = await packageExists(t.name, t.version, destRegistry);
            if (result.status === Existence.EXISTS && result.certain) {
              existsInDest.add(`${t.name}@${t.version}`);
            }
          })
        )
      );
      publishResults.skipped = existsInDest.size;
    }
    const progress = new ProgressTracker("Publishing", tarballs.length, existsInDest.size);
    const publishLimit = pLimit4(Math.min(concurrency, CONCURRENCY.PUBLISH));
    await Promise.all(
      tarballs.map(
        (t) => publishLimit(async () => {
          const packageId = `${t.name}@${t.version}`;
          if (skipExisting && existsInDest.has(packageId)) {
            return;
          }
          try {
            const result = await publishPackage(t.path, destRegistry, { maxRetries: 2 });
            if (result.status === Status.SUCCESS) {
              publishResults.published++;
              progress.success();
            } else if (result.status === Status.SKIPPED) {
              publishResults.skipped++;
              progress.skip();
            } else {
              publishResults.failed++;
              publishResults.errors.push({ ...result, name: t.name, version: t.version });
              progress.fail();
            }
          } catch (error) {
            publishResults.failed++;
            publishResults.errors.push({
              status: Status.ERROR,
              package: packageId,
              name: t.name,
              version: t.version,
              error: error.message
            });
            progress.fail();
          }
        })
      )
    );
    progress.complete();
  } else if (dryRun) {
    console.log(chalk6.yellow(`
Dry run: Would publish ${tarballs.length} versions to ${destRegistry}`));
    publishResults.published = tarballs.length;
  }
  const report = {
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    source: sourceRegistry,
    destination: destRegistry,
    dryRun,
    scope,
    packages: packagesToSync.size,
    versions: tarballs.length,
    download: downloadResults,
    publish: publishResults
  };
  await fs10.writeJson(
    path7.join(outputDir, dryRun ? "sync-dry-run-report.json" : "sync-report.json"),
    report,
    { spaces: 2 }
  );
  printSummary({
    packages: packagesToSync.size,
    versions: tarballs.length,
    downloaded: downloadResults.downloaded,
    published: publishResults.published,
    skipped: downloadResults.skipped + publishResults.skipped,
    failed: downloadResults.failed + publishResults.failed
  });
  const allErrors = [...downloadResults.errors, ...publishResults.errors];
  printErrors(allErrors);
  const success = downloadResults.failed === 0 && publishResults.failed === 0;
  console.log(success ? chalk6.green("\n\u2713 Sync completed successfully") : chalk6.yellow(`
\u26A0 Sync completed with errors`));
  return {
    success,
    packages: packagesToSync.size,
    versions: tarballs.length,
    downloaded: downloadResults.downloaded,
    published: publishResults.published,
    skipped: downloadResults.skipped + publishResults.skipped,
    failed: downloadResults.failed + publishResults.failed
  };
}

// src/commands/prune.ts
init_types();
init_constants();
init_registry();
init_lockfile();
import pLimit5 from "p-limit";
import chalk7 from "chalk";

// src/core/unpublisher.ts
init_types();
init_constants();
init_http();
init_logger();
import { exec as exec3 } from "child_process";
import { promisify as promisify3 } from "util";
var execAsync3 = promisify3(exec3);
async function unpublishVersion(name, version, registryUrl, options = {}) {
  const { maxRetries = RETRY.MAX_ATTEMPTS, dryRun = false } = options;
  const packageIdentifier = `${name}@${version}`;
  if (dryRun) {
    return { status: Status.SUCCESS, package: packageIdentifier, name, version, dryRun: true };
  }
  const spec = `"${name}@${version}"`;
  let lastError = null;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await execAsync3(`npm unpublish ${spec} --registry ${registryUrl} --force`, {
        timeout: TIMEOUTS.BASE
      });
      return { status: Status.SUCCESS, package: packageIdentifier, name, version, attempt };
    } catch (unpublishError) {
      lastError = unpublishError;
      const errorMessage = lastError.message || "";
      if (errorMessage.includes("404") || errorMessage.includes("not found") || errorMessage.includes("Not Found") || errorMessage.includes("cannot be found")) {
        return {
          status: Status.SKIPPED,
          package: packageIdentifier,
          name,
          version,
          reason: "Already absent (404)"
        };
      }
      if (errorMessage.includes("401") || errorMessage.includes("403") || errorMessage.includes("EUNAUTHORIZED")) {
        return {
          status: Status.ERROR,
          package: packageIdentifier,
          name,
          version,
          error: `Not authorized to unpublish (run: npm login --registry ${registryUrl})`
        };
      }
      const retryableErrors = [
        "timeout",
        "ETIMEDOUT",
        "ECONNRESET",
        "ENOTFOUND",
        "ECONNREFUSED",
        "socket hang up",
        "network timeout",
        "EAI_AGAIN",
        "429",
        "too many requests"
      ];
      const isRetryable = retryableErrors.some((e) => errorMessage.toLowerCase().includes(e.toLowerCase()));
      if (isRetryable && attempt < maxRetries) {
        const backoffTime = calculateBackoffDelay(attempt);
        debug(`Retry ${attempt}/${maxRetries} unpublishing ${packageIdentifier} in ${backoffTime}ms`);
        await sleep(backoffTime);
        continue;
      }
      break;
    }
  }
  return {
    status: Status.ERROR,
    package: packageIdentifier,
    name,
    version,
    error: lastError?.message?.split("\n")[0] || "Unknown error",
    attempt: maxRetries
  };
}

// src/commands/prune.ts
init_http();
init_logger();
init_validation();
init_progress();
var DEFAULTS2 = {
  lockfiles: ["pnpm-lock.yaml"],
  registryUrl: "http://localhost:4873",
  concurrency: CONCURRENCY.PUBLISH,
  pruneOrphans: false,
  keep: [],
  dryRun: true,
  debug: false
};
async function buildKeepSet(lockfiles) {
  const keep = /* @__PURE__ */ new Map();
  for (const lf of lockfiles) {
    await validateFile(lf);
    const { packages } = await parseLockfile(lf, { skipOptional: false });
    for (const [, pkg] of packages) {
      if (!keep.has(pkg.name)) keep.set(pkg.name, /* @__PURE__ */ new Set());
      keep.get(pkg.name).add(pkg.version);
    }
  }
  return keep;
}
async function fetchRegistryVersions(registryUrl, authHeader, concurrency) {
  const packageList = await listAllPackages(registryUrl, { authHeader });
  const result = /* @__PURE__ */ new Map();
  const limit = pLimit5(concurrency);
  await Promise.all(
    Array.from(packageList.keys()).map(
      (name) => limit(async () => {
        const metadata = await getPackageMetadata(name, registryUrl, { authHeader, abbreviated: true });
        result.set(name, metadata?.versions ? Object.keys(metadata.versions) : []);
      })
    )
  );
  return result;
}
async function prunePackages(config = {}) {
  const finalConfig = { ...DEFAULTS2, ...config };
  const { lockfiles, registryUrl, concurrency, pruneOrphans, keep, dryRun, debug: debugEnabled } = finalConfig;
  if (debugEnabled) setDebugMode(true);
  if (!isValidUrl(registryUrl)) {
    throw new Error(`Invalid registry URL: ${registryUrl}`);
  }
  printHeader("Registry Prune");
  printInfo("Registry", registryUrl);
  printInfo("Lockfiles", lockfiles.join(", "));
  printInfo("Mode", dryRun ? chalk7.yellow("DRY-RUN (no deletions)") : chalk7.red("EXECUTE (will unpublish)"));
  if (pruneOrphans) printInfo("Orphans", `remove whole packages not in any lockfile (keep: ${keep.join(", ") || "none"})`);
  const keepSpinner = createSpinner("Parsing lockfiles...");
  const keepSet = await buildKeepSet(lockfiles);
  const keepVersionTotal = Array.from(keepSet.values()).reduce((s, v) => s + v.size, 0);
  keepSpinner.succeed(`Keep-set: ${keepSet.size} packages, ${keepVersionTotal} versions`);
  const regSpinner = createSpinner("Reading registry state...");
  const authHeader = await getAuthHeader(registryUrl);
  const registry = await fetchRegistryVersions(registryUrl, authHeader, concurrency);
  const regVersionTotal = Array.from(registry.values()).reduce((s, v) => s + v.length, 0);
  regSpinner.succeed(`Registry: ${registry.size} packages, ${regVersionTotal} versions`);
  const toRemove = [];
  const orphanPackages = [];
  const keepOrphan = new Set(keep);
  for (const [name, versions] of registry) {
    const kept = keepSet.get(name);
    if (!kept) {
      if (pruneOrphans && !keepOrphan.has(name)) {
        orphanPackages.push(name);
        for (const v of versions) toRemove.push({ name, version: v });
      }
      continue;
    }
    for (const v of versions) {
      if (!kept.has(v)) toRemove.push({ name, version: v });
    }
  }
  const staleVersionRemovals = toRemove.length - orphanPackages.reduce((s, n) => s + (registry.get(n)?.length || 0), 0);
  console.log();
  console.log(chalk7.bold("Prune plan:"));
  console.log(`  Stale versions of kept packages: ${chalk7.cyan(staleVersionRemovals)}`);
  if (pruneOrphans) {
    console.log(`  Orphan packages (whole): ${chalk7.cyan(orphanPackages.length)}`);
  }
  console.log(`  Total versions to remove: ${chalk7.bold(toRemove.length)}`);
  if (debugEnabled && toRemove.length > 0) {
    for (const r of toRemove.slice(0, 50)) debug(`  - ${r.name}@${r.version}`);
    if (toRemove.length > 50) debug(`  ... and ${toRemove.length - 50} more`);
  }
  const stats = { total: toRemove.length, success: 0, skipped: 0, failed: 0, errors: [] };
  if (toRemove.length === 0) {
    console.log(chalk7.green("\n\u2713 Registry already matches the lockfile union - nothing to prune."));
    return { success: true, stats, planned: 0, orphanPackages };
  }
  if (dryRun) {
    console.log(chalk7.yellow(`
DRY-RUN: ${toRemove.length} versions would be removed. Re-run with --yes to execute.`));
    return { success: true, stats, planned: toRemove.length, orphanPackages };
  }
  const spinner = createSpinner(`Unpublishing ${toRemove.length} versions...`);
  const limit = pLimit5(concurrency);
  let processed = 0;
  await Promise.all(
    toRemove.map(
      (r) => limit(async () => {
        const res = await unpublishVersion(r.name, r.version, registryUrl);
        if (res.status === Status.SUCCESS) stats.success++;
        else if (res.status === Status.SKIPPED) stats.skipped++;
        else {
          stats.failed++;
          stats.errors.push(res);
        }
        processed++;
        spinner.text = `Unpublishing... (${processed}/${toRemove.length})  ok:${stats.success} skip:${stats.skipped} fail:${stats.failed}`;
      })
    )
  );
  if (stats.failed > 0) spinner.warn(`Pruned with ${stats.failed} failures`);
  else spinner.succeed(`Pruned ${stats.success} versions (${stats.skipped} already absent)`);
  if (stats.errors.length > 0) {
    console.log(chalk7.red("\nFailures:"));
    for (const e of stats.errors.slice(0, 20)) console.log(chalk7.red(`  ${e.package}: ${e.error}`));
    if (stats.errors.length > 20) console.log(chalk7.gray(`  ... and ${stats.errors.length - 20} more`));
  }
  return { success: stats.failed === 0, stats, planned: toRemove.length, orphanPackages };
}

// src/index.ts
init_registry_state();
init_lockfile();
init_registry();
init_logger();
init_cache();
init_http();
init_validation();
init_types();
init_constants();
export {
  BLOCKED_REGISTRIES,
  CACHE,
  CONCURRENCY,
  DEFAULTS,
  DEFAULT_CONFIG,
  Existence,
  LRUCache,
  PRERELEASE_PATTERNS,
  RETRY,
  SIZES,
  Status,
  TIMEOUTS,
  VERSION_TAG_PREFIX,
  buildVersionLookup,
  calculateTimeout,
  clearAuthCache,
  clearExistenceCache,
  constructTarballUrl,
  debug,
  detectPrereleaseTag,
  downloadPackage,
  downloadTarball,
  exportRegistryState,
  fetchDependencies,
  filterMissingPackages,
  generateFilename,
  generateVersionTag,
  getAuthHeader,
  getAuthToken,
  getCacheStats,
  getFileSizeString,
  getPackageInfo,
  getPackageInfoSimple,
  getPackageMetadata,
  httpRequest,
  isPublicRegistry,
  isValidUrl,
  isValidVersion,
  listAllPackages,
  loadRegistryState,
  packageExists,
  parseLockfile,
  parsePackageKey,
  prunePackages,
  publishPackage,
  publishPackages,
  registryStateFromLockfile,
  setDebugMode,
  syncRegistries,
  unpublishVersion,
  validateDirectory,
  validateFile,
  validateRegistryUrl,
  verifyAuth
};
//# sourceMappingURL=index.js.map