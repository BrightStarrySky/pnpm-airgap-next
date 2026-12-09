# pnpm-airgap-next

[English](README.en.md) | 简体中文

把 pnpm 项目的依赖闭包在**在线环境**与**离线 / air-gapped 内网环境**之间搬运：按 `pnpm-lock.yaml` 下载离线包（tgz），再发布到私有 registry（Verdaccio / Nexus / Artifactory 等），支持增量同步、覆盖重传与发布清单导出。

> 本包是 [`pnpm-airgap`](https://github.com/ReemX/pnpm-airgap) `2.5.0` 的 fork 增强版，**完全向后兼容**原版配置、命令与产物；新增能力均为可选开关，不传新参数时行为与原版一致。

---

## 它解决什么问题

- **pnpm 锁文件没有现成工具**：多数 airgap 工具只处理 npm 的 `package-lock.json`，读不懂 `pnpm-lock.yaml`。
- **依赖图手工还原不现实**：pnpm 的 peer 依赖、可选依赖、workspace 别名与 patch 后缀让手工推导几乎不可行。
- **内网 registry 无法自动填充**：把「锁文件对应的完整版本闭包」灌进离线私服，没有标准做法。

本工具读锁文件 → 下载全部 tgz → 一次性发布到内网 registry，全程单文件 CLI，内网侧不需要 `npm install`。

## 安装

```bash
# 全局安装
npm install -g pnpm-airgap-next

# 或作为项目开发依赖（配合 package.json scripts 使用）
npm install --save-dev pnpm-airgap-next

# 不安装，直接调用
npx pnpm-airgap-next <command>
```

**环境要求：Node.js `>= 24.15.0`**（见 `package.json` 的 `engines`）。

## 五分钟上手：在线 → 内网

**1. 在线机器：按锁文件下载依赖**

```bash
pnpm-airgap-next fetch -l ./pnpm-lock.yaml -o ./packages -r https://registry.npmjs.org
```

**2. 打包传输**

```bash
tar -czf transfer.tar.gz packages/
# 把 transfer.tar.gz 与工具本身（或内网已安装的 pnpm-airgap-next）带进内网
```

**3. 内网机器：发布到私有 registry**

```bash
# 启动 registry（以 Verdaccio 为例）并登录
verdaccio &
npm login --registry http://localhost:4873

# 发布整个闭包
pnpm-airgap-next publish -p ./packages -r http://localhost:4873
```

**4. 业务项目安装**

```bash
echo "registry=http://localhost:4873" > .npmrc
pnpm install
```

## 命令一览

| 命令 | 作用 |
| --- | --- |
| `fetch` | 读 `pnpm-lock.yaml`，把闭包内全部 tgz 下载到本地目录 |
| `publish` | 把目录里的 tgz 发布到 npm 兼容 registry |
| `sync` | 从一个 registry 直接同步到另一个 registry |
| `registry-state export` | 导出 registry 现有包版本清单（增量比对基准） |
| `registry-state from-lockfile` | 由锁文件生成版本清单（无需连私服即可预览增量） |
| `prune` | 按消费方锁文件的**并集**裁剪 registry 中的陈旧版本 |
| `init` | 生成默认配置文件 |
| `info` | 查看一个 packages 目录的产物统计 |

不带任何参数运行会进入**交互式向导**（`pnpm-airgap-next`）。

### `fetch` — 按锁文件下载

```bash
pnpm-airgap-next fetch [options]
```

| 选项 | 说明 |
| --- | --- |
| `-c, --config <path>` | 配置文件路径 |
| `-l, --lockfile <path>` | `pnpm-lock.yaml` 路径（默认 `./pnpm-lock.yaml`） |
| `-o, --output <path>` | 输出目录（默认 `./airgap-packages`） |
| `-r, --registry <url>` | 源 registry（默认 `https://registry.npmjs.org`） |
| `--registry-state <path>` | 版本清单文件，命中即跳过（增量下载） |
| `--skip-optional` | 跳过 optional 依赖 |
| `--concurrency <number>` | 并发下载数（默认 16） |
| `--debug` | 输出调试日志 |

下载时按 lockfile 里的 `integrity` 校验字节：哈希不符的包会被删除并记为失败（计入 `failed`，退出码 1）。磁盘上已存在的文件也先校验，只有哈希一致才跳过——中断留下的半截文件会被重新下载。

下载完成后在输出目录写入 `metadata.json`（包清单，每条含 `integrity`）与 `bundle-info.json`（下载统计与失败列表）。

### `publish` — 发布到 registry

```bash
pnpm-airgap-next publish [options]
```

| 选项 | 说明 |
| --- | --- |
| `-c, --config <path>` | 配置文件路径 |
| `-p, --packages <path>` | packages 目录（默认 `./airgap-packages`） |
| `-r, --registry <url>` | 目标 registry（默认 `http://localhost:4873`） |
| `--concurrency <number>` | 并发发布数（默认 8） |
| `--timeout <seconds>` | 无字节传输超过该秒数才放弃（0 = 不限，默认 300） |
| `--no-skip-existing` | 已存在版本也重新发布（覆盖重传） |
| `--dry-run` | 只预览，不提交 |
| `--auth-prompt` | 交互式录入 Basic 鉴权（Nexus `username` + `password`） |
| `--publish-report <path>` | 把成功发布的包清单写成 JSON |
| `--debug` | 输出调试日志 |

实现要点：

- **直接 HTTP 发布**，不逐个调用 `npm publish`。给 npm 一个 tgz，它会为了读 `package.json` 把整个包解到临时目录**两次**，成本随**文件数**而不是体积增长（`@tabler/icons` 是 1.2 MB / 11,446 个文件）；本工具把 tgz 一次读进内存、从 gzip 流里挑出 `package.json` 与 README，全程不落盘。
- **鉴权与 `npm publish` 一致**：`_authToken`（Bearer）、`_auth`、`username` + `_password`（Basic，Verdaccio 默认 `htpasswd` 就是这种），以及 `npm_config_*` 环境变量与 `NPM_TOKEN` / `NODE_AUTH_TOKEN`。凭据直接读原始 `.npmrc`（项目级优先），因为 npm 9+ 会保护 auth 键，`npm config get` 拿不到值。
- **存在性预检会带鉴权**：鉴权失败曾导致预检全部 `401` → 被判为"不确定" → 每次重跑都重传整个闭包。现在已配置好的 registry 会正确跳过。
- **同名包串行发布**：Verdaccio 的 manifest 更新是非原子的读改写，同名包的两个版本并发发布会丢 manifest 条目（留下 tarball 而版本不存在）。同包版本串行，不同包仍然并行。
- **版本已存在时比对哈希**：`409` 不再只看版本号——会回读目标 registry 上该版本的 `dist.integrity` 与本地字节比对，不一致时返回 `INTEGRITY CONFLICT` 且不上传。否则内网按 lockfile 安装会拿不到哈希对得上的那一份。
- **孤儿检测**：`409` 不再一律当成功跳过——会回读 manifest 区分"已存在"与"tarball 在、版本不在"的孤儿，后者报 `ERROR` 并给出存储路径（只能在内网 registry 主机上删掉那个 tgz 才能修复）。
- **标签策略**：预发布版本自动使用独立 dist-tag；比现有 `latest` 更旧的正式版使用带版本号的 tag，避免把 `latest` 往回拨。

### `sync` — registry 之间同步

```bash
pnpm-airgap-next sync -s https://registry.npmjs.org -d http://localhost:4873 --scope @myorg
```

| 选项 | 说明 |
| --- | --- |
| `-c, --config <path>` | 配置文件路径 |
| `-s, --source <url>` | 源 registry |
| `-d, --dest <url>` | 目标 registry |
| `-o, --output <path>` | 下载目录（默认 `./sync-packages`） |
| `--scope <scope>` | 只同步该 scope |
| `--package-list <path>` | 包名清单文件（每行一个，`#` 开头为注释） |
| `--max-versions <number>` | 每个包最多同步多少个版本（按时间倒序） |
| `--since <date>` | 只同步该日期之后发布的版本 |
| `--concurrency <number>` | 并发数（默认 5） |
| `--download-only` | 只下载不发布 |
| `--publish-only` | 只发布已下载的 tgz |
| `--no-skip-existing` | 目标已存在也重传 |
| `--dry-run` | 预览 |
| `--debug` | 调试日志 |

> 从公共 npm 源全量同步被**主动阻止**：必须给 `--scope` 或 `--package-list`，避免误拉整个公网。

> 源 registry 不返回 `time` 元数据时，`--since` 无法判断新旧：该包会被记入 `sync-report.json` 的 `timeFilterUnavailable`、打印一次警告，并**保守同步全部版本**。`--max-versions` 在该情况下退化为按 semver 取最新。

### `registry-state export` / `from-lockfile` — 版本清单

```bash
# 从私服导出实际已有版本
pnpm-airgap-next registry-state export -r http://localhost:4873 -o ./registry-state.json

# 由锁文件生成“应当存在”的版本清单（不连私服）
pnpm-airgap-next registry-state from-lockfile -l ./pnpm-lock.yaml -o ./expected.json

# 与已有清单合并
pnpm-airgap-next registry-state from-lockfile -l ./pnpm-lock.yaml -m ./registry-state.json -o ./merged.json
```

`export` 的选项：`-c/--config`、`-r/--registry`、`-o/--output`（默认 `./registry-state.json`）、`-s/--scope`、`--concurrency`（默认 10）、`--auth-prompt`、`--debug`。

`from-lockfile` 的选项：`-c/--config`、`-l/--lockfile`（默认 `pnpm-lock.yaml`）、`-o/--output`（默认 `registry-state.json`）、`-m/--merge`（与已有清单合并）、`-r/--registry`（写入输出的 registry 标签，默认 `from-lockfile`）、`--skip-optional`、`--debug`。

### `prune` — 裁剪陈旧版本

私服没有垃圾回收，发布过的版本会永久留存。`prune` 把 registry 裁剪到**消费方锁文件的并集**：任何未被锁文件引用的版本都可以安全删除。

```bash
# 预览（默认 dry-run，不删任何东西）
pnpm-airgap-next prune -l ./pnpm-lock.yaml -r http://localhost:4873

# 多个消费方：keep-set 是全部锁文件的并集
pnpm-airgap-next prune -l repoA/pnpm-lock.yaml -l repoB/pnpm-lock.yaml -r http://localhost:4873

# 真正执行
pnpm-airgap-next prune -l ./pnpm-lock.yaml -r http://localhost:4873 --yes
```

| 选项 | 说明 |
| --- | --- |
| `-l, --lockfile <paths...>` | 一个或多个锁文件（并集 = 保留集；默认 `./pnpm-lock.yaml`） |
| `-r, --registry <url>` | registry 地址（**必填**） |
| `--prune-orphans` | 同时删除任何锁文件都没引用的整包 |
| `--keep <names...>` | 保护名单，`--prune-orphans` 时跳过 |
| `--concurrency <number>` | 并发下线数（默认 5） |
| `--yes` | 执行删除（默认 dry-run） |

安全性：`prune` 只做**版本粒度**的删除，永远不动锁文件引用到的包的其它版本；未被任何锁文件引用的包默认**完全不动**，除非显式加 `--prune-orphans`。删除通过 shell 调用 `npm unpublish <name>@<version> --registry <url> --force` 完成，由 registry 自己清理 manifest 与 tarball；因此执行机器需要有可用的 `npm`，且 `.npmrc` 已对该 registry 完成认证。

> 为什么不是「保留最新 N 个版本」？因为传递依赖可能精确锁定某个较旧版本，"保留最新 N 个"会把它删掉，让离线 `--frozen-lockfile` 安装失败。锁文件并集恰好等于所有安装真正需要的东西。

### `init` / `info`

```bash
pnpm-airgap-next init            # 生成 pnpm-airgap.config.json
pnpm-airgap-next init --force    # 覆盖已有配置
pnpm-airgap-next info ./packages # 查看 tgz 数量与各类产物统计
```

## 配置文件

默认读取 `./pnpm-airgap.config.json`（可用 `-c/--config` 指定）。完整结构与默认值：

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

## 增量同步工作流

私服里已有的版本不必重复下载，也不该重复上传。

```bash
# 内网：导出私服当前版本快照，带回在线机器
pnpm-airgap-next registry-state export -r http://verdaccio:4873 -o state.json

# 在线：只下载锁文件需要、但私服还没有的包
pnpm-airgap-next fetch -l pnpm-lock.yaml --registry-state state.json -o ./packages
# 例：锁文件需要 500 个版本，私服已有 450 个 → 只下载 50 个

# 内网：只发布新增部分
pnpm-airgap-next publish -p ./packages -r http://verdaccio:4873
```

发布结束再裁剪一次，保持 registry 与锁文件对齐：

```bash
pnpm-airgap-next prune -l pnpm-lock.yaml -r http://verdaccio:4873 --yes
```

## 相对上游 `pnpm-airgap@2.5.0` 的额外能力

以下为逐项比对上游 `v2.5.0` 源码后确认、且**全部为可选开关或纯兼容性增强**的差异：

| 能力 | 说明 | 默认行为 |
| --- | --- | --- |
| `fetch.excludeScopes` / `excludePackages` | 把指定 scope 或包名从闭包中排除（例如内网自建包） | 空数组，不排除 |
| `fetch.scopeRegistries` | 按 scope 路由到不同 registry，并**分别使用该 registry 的凭据**下载 | `{}`，全部走 `registryUrl` |
| 多文档锁文件 | pnpm 11/12 在声明 `packageManager` / `devEngines` 时会写多文档 `pnpm-lock.yaml`，本包逐文档合并解析 | 单文档行为不变 |
| `publish --auth-prompt` / `registry-state export --auth-prompt` | 交互式录入 Basic 鉴权，凭据只留在进程内存，不落盘 | 长期凭据仍从 `.npmrc` 读 |
| `publish --publish-report <path>` | 输出成功发布包的结构化清单 | 不输出 |

## 配套模板仓库

[`nexus-airgap-template`](https://github.com/BrightStarrySky/nexus-airgap-template) 是本工具的**消费方模板仓库**：把「公网镜像下载 tgz → 发布到内网 Nexus npm hosted」的接入流程固化成可直接克隆使用的骨架。它不内置工具源码，仅通过 `devDependencies` 引入 `pnpm-airgap-next`，所有内网地址与 token 均为占位值。

- `airgap/airgap.config.json`：`fetch` / `publish` / `registryState` 三段配置（地址占位）；
- `airgap/sync.sh` / `airgap/sync.bat`：与 `pnpm airgap:*` 等价的 Linux/macOS 与 Windows 入口；
- `.npmrc.template`：私有源鉴权模板，复制为 `.npmrc` 后填入真实 token；
- `workspace/pnpm-lock.yaml.example`：业务锁文件占位说明。

模板内置的场景化命令：`airgap:state` / `airgap:list`（导出私服版本快照）、`airgap:dryrun`（发布预览）、`airgap:init`（空仓全量灌入）、`airgap:incr`（日常增量）、`airgap:incr-snapshot`（对照快照增量）、`airgap:full`（覆盖重传）、`airgap:download` / `airgap:publish`（仅下载 / 仅发布）。

> 仓库地址：https://github.com/BrightStarrySky/nexus-airgap-template

## 兼容性

| 组件 | 支持范围 |
| --- | --- |
| Node.js | `>= 24.15.0` |
| pnpm 锁文件 | v5、v6、v9（含多文档形式） |
| registry | Verdaccio、Nexus、Artifactory 及任何 npm 兼容实现 |
| 平台 | Windows、Linux、macOS |

## 产物与报告

| 文件 | 生成者 | 内容 |
| --- | --- | --- |
| `metadata.json` | `fetch` | 锁文件路径、registry、包清单（每条含 `integrity`） |
| `bundle-info.json` | `fetch` | 下载成功/跳过/失败统计与失败明细 |
| `sync-manifest.json` | `sync` | 同步的版本与文件名清单 |
| `sync-report.json` / `sync-dry-run-report.json` | `sync` | 下载与发布结果汇总 |
| `publish-report.json` | `publish` | 发布结果（含真实错误文本） |
| `registry-state.json` | `registry-state` | 版本清单（增量比对基准） |

## 排障

**预检显示「0 exist」，但私服里明明有包。** 预检没通过鉴权，每次探测拿到 `401` 被记为"不确定"（按"需要发布"处理）。运行仍会成功（每个已存在的包在 `409` 处被跳过），但会把整个闭包重新上传一遍才确认。检查凭据：

```bash
# 应返回 200
curl -s -o /dev/null -w "%{http_code}\n" --user "<user>:<pass>" http://localhost:4873/lodash
```

再确认 `.npmrc` 里有该 host（含端口）的条目：`//host:port/:_authToken=…` 或 `username` + `_password`。加 `--debug` 可以看到凭据是从哪个文件解析出来的。

**下载失败。** 看 `bundle-info.json` 的 `errors` 字段，并确认锁文件与源 registry 一致。

**发布冲突。** `409` 会被区分成「已存在（跳过）」与「孤儿（`ERROR`，需要在内网 registry 主机上删掉残留 tgz 后重发）」。孤儿无法通过 HTTP API 修复。

## 程序化 API

除 CLI 外，包还提供库入口（`dist/index.js`，ESM，含 `dist/index.d.ts` 类型声明）：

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

同时导出底层构件：`parseLockfile`、`downloadTarball`、`publishPackage`、`unpublishVersion`、`packageExists`、`getAuthHeader`、`DEFAULT_CONFIG` 以及全部类型，完整清单见 `src/index.ts`。

## 开发

```bash
pnpm install
pnpm typecheck   # tsc --noEmit
pnpm test        # vitest run
pnpm lint        # eslint src --ext .ts
pnpm build       # tsc --noEmit && tsup
```

## 许可证

MIT
