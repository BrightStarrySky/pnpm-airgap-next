# pnpm-airgap-next

把 pnpm 项目的依赖闭包在**在线环境**与**离线 / air-gapped 内网环境**之间搬运：按 `pnpm-lock.yaml` 下载离线包（tgz），再发布到私有 registry（Verdaccio / Nexus 等），并支持增量同步、覆盖重传、发布清单导出。

> 本包是 [`pnpm-airgap`](https://github.com/ReemX/pnpm-airgap) `2.5.0` 的 fork 增强版，**完全向后兼容**原版配置、命令与产物；新增能力均为可选开关，不传新参数时行为与原版一致。

## 安装

```bash
npm install -g pnpm-airgap-next
# 或作为项目依赖
npm install --save-dev pnpm-airgap-next
```

要求 Node.js `>= 18.0.0`。

## 命令一览

```bash
# 按 lockfile 下载依赖 tgz 到本地目录（不发布）
pnpm-airgap-next fetch -l ./pnpm-lock.yaml -o ./packages -r <source-registry>

# 把本地 packages 目录的 tgz 发布到私有 registry
pnpm-airgap-next publish -p ./packages -r <private-registry>

# 导出 registry 现有包版本清单（增量比对基准）
pnpm-airgap-next registry-state export -r <private-registry> -o ./registry-state.json

# 预览将要发布哪些包（dry-run，不实际上传）
pnpm-airgap-next publish -p ./packages -r <private-registry> --dry-run
```

程序名也可通过 `npx` 调用：`npx pnpm-airgap-next <command>`。

## 配套模板仓库

[`nexus-airgap-template`](https://github.com/BrightStarrySky/nexus-airgap-template) 是本工具的**消费方模板仓库**：把「公网镜像下载 tgz → 发布到内网 Nexus npm hosted」的接入流程固化成可直接克隆使用的骨架。它不内置工具源码，仅通过 `devDependencies` 引入 `pnpm-airgap-next`，所有内网地址与 token 均为占位值。

- `airgap/airgap.config.json`：`fetch` / `publish` / `registryState` 三段配置（地址占位）；
- `airgap/sync.sh` / `airgap/sync.bat`：与 `pnpm airgap:*` 等价的 Linux/macOS 与 Windows 入口；
- `.npmrc.template`：私有源鉴权模板，复制为 `.npmrc` 后填入真实 token；
- `workspace/pnpm-lock.yaml.example`：业务锁文件占位说明。

模板内置的场景化命令：`airgap:state` / `airgap:list`（导出私服版本快照）、`airgap:dryrun`（发布预览）、`airgap:init`（空仓全量灌入）、`airgap:incr`（日常增量）、`airgap:incr-snapshot`（对照快照增量）、`airgap:full`（覆盖重传）、`airgap:download` / `airgap:publish`（仅下载 / 仅发布）。

> 仓库地址：https://github.com/BrightStarrySky/nexus-airgap-template

## 相对原版 2.5.0 的增强

### 1. 支持 pnpm 11 / 12 多文档 lockfile

原版 `yaml.load()` 只能解析单文档，遇到多文档流会报 `expected a single document in the stream, but found more`。本版改用 `yaml.loadAll()` 遍历全部文档，合并各段 `packages` / `snapshots`，按 `name@version` 去重；单文档 lockfile 行为不变。

### 2. Scope 路由与包排除

`fetch` 配置新增三个可选项（默认空，不填等价原版）：

| 配置项            | 类型                     | 说明                                                       |
| ----------------- | ------------------------ | ---------------------------------------------------------- |
| `excludeScopes`   | `string[]`               | 按 scope 排除，如 `["@hearglobal"]`；命中包不计入下载/发布 |
| `excludePackages` | `string[]`               | 按包名精确排除                                             |
| `scopeRegistries` | `Record<string, string>` | scope → registry 映射；命中包使用对应源解析 tarball 与鉴权 |

### 3. 按包携带鉴权头

多私有源场景下，下载请求按包所属 registry 匹配对应鉴权头，避免私有源包 401。

### 4. 交互式鉴权 `--auth-prompt`

`publish` 与 `registry-state export` 支持 `--auth-prompt`：在 TTY 终端交互录入用户名 / 密码，密码静默不回显，凭据仅保留在当前进程内存、不落盘；录入结果覆盖 `.npmrc` / 环境变量中的旧凭据。

- 不传该参数：沿用原版鉴权链（`.npmrc` → userconfig → `~/.npmrc` → 环境变量 `NPM_TOKEN` 等）；
- 非 TTY / CI 环境不要使用该参数。

### 5. 结构化发布清单 `--publish-report <path>`

`publish` 支持 `--publish-report <path>`，把本轮**成功上传**的包写成结构化 JSON 清单（dry-run 同样生成）：

```json
{
  "timestamp": "2026-12-05T10:34:18.228Z",
  "registry": "http://registry:4873/",
  "dryRun": false,
  "publishedCount": 2,
  "packages": [
    { "name": "lodash", "version": "4.17.21" },
    { "name": "@scope/utils", "version": "1.2.0" }
  ]
}
```

控制台逐条打印 `✅ published: name@version`。

> 原版内置的 `packages/publish-report.json`（汇总统计 + 失败明细）保留不变，与本清单是两份独立文件。

### 6. 消除 DEP0169 弃用告警

内嵌依赖原本调用已弃用的 legacy `url.parse()`，在 Node 18+ 持续输出 `DEP0169` 告警。本版在模块加载前以 WHATWG `new URL()` 提供对齐 legacy 字段形态的兼容实现，从解析根源消除告警，不改动上层网络逻辑。

## 配置文件

可通过 `-c/--config <path>` 传入 JSON 配置，结构：

```json
{
  "fetch": {
    "lockfilePath": "./pnpm-lock.yaml",
    "outputDir": "./packages",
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
    "packagesDir": "./packages",
    "registryUrl": "http://localhost:4873",
    "concurrency": 8,
    "skipExisting": true,
    "dryRun": false,
    "publishReportPath": null,
    "timeout": 300,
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

## CLI 参数（publish / export 新增项）

| 参数                      | 生效命令                           | 说明                                            |
| ------------------------- | ---------------------------------- | ----------------------------------------------- |
| `--auth-prompt`           | `publish`、`registry-state export` | 交互录入 Basic 鉴权                             |
| `--publish-report <path>` | `publish`                          | 输出成功包结构化清单                            |
| `--dry-run`               | `publish`                          | 预览，不真实提交                                |
| `--no-skip-existing`      | `publish`                          | 强制重传已存在版本（需 registry 允许 redeploy） |
| `--registry-state <path>` | `fetch`                            | 对照已有清单跳过私服已存在包                    |

## 向后兼容说明

- 原版 `fetch` / `publish` / `registry-state export` / `sync` 子命令、并发、重试、完整性校验、dry-run 逻辑保持不变；
- 原有鉴权回退链、内置产物（`metadata.json`、`bundle-info.json`、`publish-report.json`）行为不变；
- 新增配置项与 CLI 参数全部可选；未使用时，行为与 `pnpm-airgap@2.5.0` 一致。

## 许可证

MIT，继承自上游 [pnpm-airgap](https://github.com/ReemX/pnpm-airgap)。
