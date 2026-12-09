# pnpm-airgap-next

English | [简体中文](README.md)

Move a pnpm project's dependency closure between an **online** environment and an **offline / air-gapped** one: download every tarball referenced by `pnpm-lock.yaml`, then publish them to a private registry (Verdaccio / Nexus / Artifactory). Supports incremental sync, force re-publish and publish manifests.

> This package is a fork of [`pnpm-airgap`](https://github.com/ReemX/pnpm-airgap) `2.5.0` with extra capabilities. It is **fully backward compatible** with the original configuration, commands and artifacts — every added capability is an opt-in switch, and behaviour is identical to upstream when no new option is passed.

---

## The problem

- **No tooling for pnpm lockfiles** — most airgap tools only understand npm's `package-lock.json`.
- **Hand-rebuilding the graph does not work** — pnpm's peer dependencies, optional dependencies, workspace aliases and patch suffixes make manual resolution impractical.
- **Offline registries cannot be populated automatically** — there is no standard way to load the exact version closure of a lockfile into an air-gapped registry.

This tool reads the lockfile, downloads every tarball, and publishes the whole closure to the internal registry. It is a single-file CLI; the air-gapped side needs no `npm install`.

## Install

```bash
# global
npm install -g pnpm-airgap-next

# or as a project devDependency (to drive it from package.json scripts)
npm install --save-dev pnpm-airgap-next

# or run without installing
npx pnpm-airgap-next <command>
```

**Requires Node.js `>= 24.15.0`** (see `engines` in `package.json`).

## Five-minute walkthrough: online → air-gapped

**1. Online machine — download the closure**

```bash
pnpm-airgap-next fetch -l ./pnpm-lock.yaml -o ./packages -r https://registry.npmjs.org
```

**2. Transfer**

```bash
tar -czf transfer.tar.gz packages/
# carry transfer.tar.gz (plus the tool, or its install) into the air-gapped network
```

**3. Air-gapped machine — publish to the private registry**

```bash
# start a registry (Verdaccio shown) and log in
verdaccio &
npm login --registry http://localhost:4873

# publish the whole closure
pnpm-airgap-next publish -p ./packages -r http://localhost:4873
```

**4. Install your project**

```bash
echo "registry=http://localhost:4873" > .npmrc
pnpm install
```

## Commands

| Command | Purpose |
| --- | --- |
| `fetch` | Resolve `pnpm-lock.yaml` and download every tarball in the closure |
| `publish` | Publish the tarballs in a directory to an npm-compatible registry |
| `sync` | Mirror packages from one registry to another |
| `registry-state export` | Export the versions a registry already holds (incremental baseline) |
| `registry-state from-lockfile` | Build the expected version list from a lockfile (no registry needed) |
| `prune` | Trim a registry down to the **union** of consumer lockfiles |
| `init` | Write a default configuration file |
| `info` | Summarise a packages directory |

Running with no arguments starts an **interactive wizard**.

### `fetch` — download from a lockfile

```bash
pnpm-airgap-next fetch [options]
```

| Option | Description |
| --- | --- |
| `-c, --config <path>` | Config file path |
| `-l, --lockfile <path>` | Path to `pnpm-lock.yaml` (default `./pnpm-lock.yaml`) |
| `-o, --output <path>` | Output directory (default `./airgap-packages`) |
| `-r, --registry <url>` | Source registry (default `https://registry.npmjs.org`) |
| `--registry-state <path>` | Version list to skip already-present packages (incremental fetch) |
| `--skip-optional` | Skip optional dependencies |
| `--concurrency <number>` | Parallel downloads (default 16) |
| `--debug` | Verbose output |

Bytes are checked against the lockfile's `integrity` while they are written: a mismatch deletes the file and fails that package (counted in `failed`, exit code 1). An existing file is hashed first and only skipped when it still matches, so a half-download left by an interrupted run gets fetched again.

Writes `metadata.json` (package list, each entry carrying `integrity`) and `bundle-info.json` (download stats and failures) into the output directory.

### `publish` — publish to a registry

```bash
pnpm-airgap-next publish [options]
```

| Option | Description |
| --- | --- |
| `-c, --config <path>` | Config file path |
| `-p, --packages <path>` | Packages directory (default `./airgap-packages`) |
| `-r, --registry <url>` | Target registry (default `http://localhost:4873`) |
| `--concurrency <number>` | Parallel publishes (default 8) |
| `--timeout <seconds>` | Abandon a publish only after this many seconds with no bytes moving (0 = never, default 300) |
| `--no-skip-existing` | Re-publish versions that already exist |
| `--dry-run` | Preview only |
| `--auth-prompt` | Prompt interactively for Basic credentials (Nexus `username` + `password`) |
| `--publish-report <path>` | Write the list of successfully published packages to JSON |
| `--debug` | Verbose output |

How it works:

- **Direct HTTP publish**, not one `npm publish` per tarball. Given a `.tgz`, npm unpacks the whole thing into a temp directory **twice** just to read `package.json`; its cost grows with the **file count**, not the size (`@tabler/icons` is a 1.2 MB tarball with 11,446 files). This tool reads the tarball once into memory and picks `package.json` and the README out of the gzip stream — nothing touches the disk.
- **Authentication identical to `npm publish`**: `_authToken` (Bearer), `_auth`, `username` + `_password` (Basic — what a default Verdaccio `htpasswd` setup writes), plus `npm_config_*` env vars and `NPM_TOKEN` / `NODE_AUTH_TOKEN`. Credentials are read from the raw `.npmrc` files (project first) because npm 9+ protects auth keys and `npm config get` errors on them.
- **The existence pre-check authenticates.** Without credentials every probe returned `401` and was recorded as "uncertain", so every re-run re-uploaded the entire closure. A populated registry is now correctly skipped.
- **Same-name versions are serialised.** Verdaccio's manifest update is a non-atomic read-modify-write; publishing two versions of one package concurrently can land a tarball while losing its manifest entry. Versions of one package run sequentially, different packages still run in parallel.
- **A version that already exists is compared, not assumed.** A `409` no longer stops at the version number: the registry's `dist.integrity` for that version is read back and compared with the local bytes. Different means `INTEGRITY CONFLICT` and nothing is uploaded - otherwise an install against the lockfile can never match what the registry is holding.
- **Orphan detection instead of a silent skip.** A `409` is verified against the manifest: really present means an idempotent skip; tarball present but version absent means an **ORPHAN error** with the storage path (only deleting that `.tgz` on the registry host fixes it).
- **Tag policy.** Prereleases get their own dist-tag; a stable version older than the current `latest` gets a version-scoped tag so `latest` is never moved backwards.

### `sync` — registry to registry

```bash
pnpm-airgap-next sync -s https://registry.npmjs.org -d http://localhost:4873 --scope @myorg
```

| Option | Description |
| --- | --- |
| `-c, --config <path>` | Config file path |
| `-s, --source <url>` | Source registry |
| `-d, --dest <url>` | Destination registry |
| `-o, --output <path>` | Download directory (default `./sync-packages`) |
| `--scope <scope>` | Sync only this scope |
| `--package-list <path>` | File with package names, one per line (`#` comments allowed) |
| `--max-versions <number>` | Cap versions per package (newest first) |
| `--since <date>` | Only versions published after this date |
| `--concurrency <number>` | Parallel operations (default 5) |
| `--download-only` | Download without publishing |
| `--publish-only` | Publish previously downloaded tarballs |
| `--no-skip-existing` | Re-publish existing versions |
| `--dry-run` | Preview only |
| `--debug` | Verbose output |

> A full sync from the public npm registry is **blocked on purpose**: pass `--scope` or `--package-list` so nobody accidentally mirrors all of npm.

> When the source registry returns no `time` metadata, `--since` cannot tell old from new: the package is recorded in `sync-report.json` as `timeFilterUnavailable`, a warning is printed, and **every version is synced** (too much is recoverable, a missing version is not). `--max-versions` falls back to semver ordering in that case.

### `registry-state export` / `from-lockfile` — version lists

```bash
# what the private registry actually has
pnpm-airgap-next registry-state export -r http://localhost:4873 -o ./registry-state.json

# what the lockfile says should exist (no registry involved)
pnpm-airgap-next registry-state from-lockfile -l ./pnpm-lock.yaml -o ./expected.json

# merge with an existing list
pnpm-airgap-next registry-state from-lockfile -l ./pnpm-lock.yaml -m ./registry-state.json -o ./merged.json
```

`export` options: `-c/--config`, `-r/--registry`, `-o/--output` (default `./registry-state.json`), `-s/--scope`, `--concurrency` (default 10), `--auth-prompt`, `--debug`.

`from-lockfile` options: `-c/--config`, `-l/--lockfile` (default `pnpm-lock.yaml`), `-o/--output` (default `registry-state.json`), `-m/--merge`, `-r/--registry` (label written into the output, default `from-lockfile`), `--skip-optional`, `--debug`.

### `prune` — trim stale versions

Private registries have no garbage collection. `prune` trims a registry to the **union of your consumer lockfiles**: any version no lockfile references can be removed.

```bash
# preview (dry-run by default, deletes nothing)
pnpm-airgap-next prune -l ./pnpm-lock.yaml -r http://localhost:4873

# multiple consumers: the keep-set is the union of every lockfile
pnpm-airgap-next prune -l repoA/pnpm-lock.yaml -l repoB/pnpm-lock.yaml -r http://localhost:4873

# execute
pnpm-airgap-next prune -l ./pnpm-lock.yaml -r http://localhost:4873 --yes
```

| Option | Description |
| --- | --- |
| `-l, --lockfile <paths...>` | One or more lockfiles (union = keep-set; default `./pnpm-lock.yaml`) |
| `-r, --registry <url>` | Registry URL (**required**) |
| `--prune-orphans` | Also remove whole packages absent from every lockfile |
| `--keep <names...>` | Names protected from orphan removal |
| `--concurrency <number>` | Parallel unpublishes (default 5) |
| `--yes` | Execute removals (default is dry-run) |

Safety: `prune` works at **version granularity, never package granularity** — it only removes stale versions of packages your lockfiles reference. Packages absent from every lockfile are left untouched unless you pass `--prune-orphans`. Removals shell out to `npm unpublish <name>@<version> --registry <url> --force`, so the registry trims its own manifest and tarball. That means the executing machine needs a working `npm`, and `.npmrc` must already be authenticated against that registry.

> Why not "keep the newest N versions"? A transitive dependency can pin an exact *old* version; "newest N" would delete it and break offline `--frozen-lockfile` installs. The lockfile union is exactly what every install needs — no more, no less.

### `init` / `info`

```bash
pnpm-airgap-next init            # write pnpm-airgap.config.json
pnpm-airgap-next init --force    # overwrite an existing file
pnpm-airgap-next info ./packages # tarball count and artifact summary
```

## Configuration

Read from `./pnpm-airgap.config.json` by default (`-c/--config` to override). Full shape with defaults:

```json
{
  "fetch": {
    "lockfilePath": "./pnpm-lock.yaml",
    "outputDir": "./airgap-packages",
    "concurrency": 16,
    "registryUrl": "https://registry.npmjs.org",
    "registryStatePath": null,
    "skipOptional": false,
    "excludeScopes": [],
    "excludePackages": [],
    "scopeRegistries": {},
    "debug": false
  },
  "publish": {
    "packagesDir": "./airgap-packages",
    "registryUrl": "http://localhost:4873",
    "concurrency": 8,
    "skipExisting": true,
    "dryRun": false,
    "publishReportPath": null,
    "timeout": 300,
    "debug": false
  },
  "sync": {
    "sourceRegistry": "",
    "destRegistry": "http://localhost:4873",
    "outputDir": "./sync-packages",
    "scope": null,
    "packageList": null,
    "maxVersions": null,
    "sinceDate": null,
    "concurrency": 5,
    "skipExisting": true,
    "downloadOnly": false,
    "publishOnly": false,
    "dryRun": false,
    "debug": false
  },
  "registryState": {
    "registryUrl": "http://localhost:4873",
    "outputPath": "./registry-state.json",
    "scope": null,
    "concurrency": 10,
    "debug": false
  }
}
```

## Incremental workflow

Versions the private registry already holds should not be downloaded or uploaded again.

```bash
# air-gapped: export what the registry has, carry the file out
pnpm-airgap-next registry-state export -r http://verdaccio:4873 -o state.json

# online: fetch only what the lockfile needs and the registry lacks
pnpm-airgap-next fetch -l pnpm-lock.yaml --registry-state state.json -o ./packages
# e.g. the lockfile needs 500 versions and the registry already has 450 → 50 downloads

# air-gapped: publish the delta only
pnpm-airgap-next publish -p ./packages -r http://verdaccio:4873
```

Trim once afterwards to keep the registry aligned with the lockfile:

```bash
pnpm-airgap-next prune -l pnpm-lock.yaml -r http://verdaccio:4873 --yes
```

## What this fork adds over `pnpm-airgap@2.5.0`

Verified by comparing against upstream `v2.5.0` sources. Every item is an opt-in switch or a pure compatibility improvement:

| Capability | Description | Default |
| --- | --- | --- |
| `fetch.excludeScopes` / `excludePackages` | Drop matching scopes or package names from the closure (e.g. packages built internally) | empty arrays, nothing excluded |
| `fetch.scopeRegistries` | Route a scope to its own registry and download with **that registry's** credentials | `{}`, everything uses `registryUrl` |
| Multi-document lockfiles | pnpm 11/12 write a multi-document `pnpm-lock.yaml` when `packageManager` / `devEngines` is declared; documents are merged during parsing | single-document behaviour unchanged |
| `publish --auth-prompt` / `registry-state export --auth-prompt` | Prompt for Basic credentials; they stay in process memory and never touch disk | long-lived credentials still come from `.npmrc` |
| `publish --publish-report <path>` | Write a structured list of successfully published packages | not written |

## Companion template repository

[`nexus-airgap-template`](https://github.com/BrightStarrySky/nexus-airgap-template) is a **consumer-side template**: it packages the "download tarballs from a public mirror → publish to an internal Nexus npm hosted repo" flow into a cloneable skeleton. It does not vendor the tool; it depends on `pnpm-airgap-next` via `devDependencies`, and every internal address or token is a placeholder.

- `airgap/airgap.config.json` — `fetch` / `publish` / `registryState` sections (placeholder URLs)
- `airgap/sync.sh` / `airgap/sync.bat` — Linux/macOS and Windows entry points equivalent to `pnpm airgap:*`
- `.npmrc.template` — private-registry auth template; copy to `.npmrc` and fill in a real token
- `workspace/pnpm-lock.yaml.example` — placeholder note for the business lockfile

Scenario scripts: `airgap:state` / `airgap:list` (export a registry snapshot), `airgap:dryrun` (preview), `airgap:init` (full load into an empty registry), `airgap:incr` (daily delta), `airgap:incr-snapshot` (delta against a snapshot), `airgap:full` (force re-publish), `airgap:download` / `airgap:publish` (download-only / publish-only).

> Repository: https://github.com/BrightStarrySky/nexus-airgap-template

## Compatibility

| Component | Supported |
| --- | --- |
| Node.js | `>= 24.15.0` |
| pnpm lockfile | v5, v6, v9 (including the multi-document form) |
| Registries | Verdaccio, Nexus, Artifactory, any npm-compatible implementation |
| Platforms | Windows, Linux, macOS |

## Artifacts and reports

| File | Written by | Contents |
| --- | --- | --- |
| `metadata.json` | `fetch` | Lockfile path, registry, package list (each entry carries `integrity`) |
| `bundle-info.json` | `fetch` | Downloaded / skipped / failed counts and failure details |
| `sync-manifest.json` | `sync` | Versions and filenames that were synced |
| `sync-report.json` / `sync-dry-run-report.json` | `sync` | Download and publish summaries |
| `publish-report.json` | `publish` | Publish results, including real registry error text |
| `registry-state.json` | `registry-state` | Version list used as the incremental baseline |

## Troubleshooting

**The pre-check reports "0 exist" on a registry you know is populated.** The pre-check could not authenticate, so every probe returned `401` and was recorded as "uncertain" (treated as "needs publishing"). The run still succeeds — existing packages are skipped at the `409` — but the whole closure is re-uploaded first. Check the credentials:

```bash
# should print 200
curl -s -o /dev/null -w "%{http_code}\n" --user "<user>:<pass>" http://localhost:4873/lodash
```

Then make sure `.npmrc` has an entry for that exact host **including the port**: `//host:port/:_authToken=…`, or `username` + `_password`. Run with `--debug` to see which file the credentials were resolved from.

**Downloads failed.** Inspect `errors` in `bundle-info.json` and confirm the lockfile matches the source registry.

**Publish conflicts.** A `409` is split into "already present (skip)" and "orphan (`ERROR`, delete the stray tarball on the registry host and re-publish)". Orphans cannot be repaired over the HTTP API.

## Programmatic API

Besides the CLI, the package ships a library entry (`dist/index.js`, ESM, with `dist/index.d.ts` typings):

```ts
import { fetchDependencies, publishPackages } from 'pnpm-airgap-next';

const fetched = await fetchDependencies({
  lockfilePath: './pnpm-lock.yaml',
  outputDir: './packages',
  registryUrl: 'https://registry.npmjs.org',
  concurrency: 16,
});
if (!fetched.success) console.error(fetched.errors);

await publishPackages({
  packagesDir: './packages',
  registryUrl: 'http://localhost:4873',
  concurrency: 8,
  skipExisting: true,
});
```

Lower-level building blocks are exported too: `parseLockfile`, `downloadTarball`, `publishPackage`, `unpublishVersion`, `packageExists`, `getAuthHeader`, `DEFAULT_CONFIG`, and all types — see `src/index.ts` for the full list.

## Development

```bash
pnpm install
pnpm typecheck   # tsc --noEmit
pnpm test        # vitest run
pnpm lint        # eslint src --ext .ts
pnpm build       # tsc --noEmit && tsup
```

## License

MIT
