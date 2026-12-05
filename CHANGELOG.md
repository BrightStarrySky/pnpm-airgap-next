# Changelog

本项目基于 [`pnpm-airgap`](https://github.com/ReemX/pnpm-airgap) `2.5.0` 内核 fork 增强，版本号遵循语义化版本（SemVer）。

## [2.6.1] - 2026-12-05

### Added
- **源码工程化**：引入上游 `pnpm-airgap@2.5.0` 完整源码树（`src/` 35 个文件、测试套件、`tsconfig` / `tsup` / `vitest` / `eslint` / `prettier` 配置、`pnpm-lock.yaml`），`dist/` 改由 `pnpm build` 产出，不再手工编辑 bundle。
- **CI 与发布流水线**：新增 `.github/workflows/ci.yml`（ubuntu + windows 双平台）、`release.yml`（版本变更检测 + OIDC 可信发布 + 打 tag）、`release-tag.yml`（push `v*` 时按 conventional commit 分组生成 GitHub Release notes）。
- **测试覆盖**：7 个测试文件、192 个用例，覆盖多文档 lockfile 解析、scope 排除与路由、鉴权头解析、HTTP 发布、tarball 读取与 DEP0169 兼容层。

### Changed
- **依赖大版本升级**：pnpm 11 → 12（lockfile 变为多文档）、commander 14 → 15、chalk 5 → 6、js-yaml 4 → 5、ora 9 → 10、axios 1.13 → 1.22、eslint 9 → 10、tsup 8 → 9、vitest 4 → 5、`@types/node` 25 → 26。
- **`typescript` 固定在 `^6`**：TypeScript 7 不再提供 compiler API（无 `createProgram` / `parseJsonConfigFileContent`），tsup 9 无法解析 tsconfig、无法生成 `d.ts`，构建会直接中断。
- **CI 与发布统一在 Node 26**（当前 LTS），`pnpm/action-setup` 升到 v6、`actions/setup-node` 升到 v7、四条 `actions/checkout` 升到 v7。
- `.rivet.md`（工具维护的项目说明）纳入版本控制，`.rivet/*` 会话运行时目录排除在仓库外。

### Fixed
- **`js-yaml` 5 无 default 导出**：`import yaml from 'js-yaml'` 在 v5 的 ESM 入口下解析为 `undefined`，所有 lockfile 解析直接抛错（10 个测试失败）；改为命名空间导入。
- **ESLint 10 新核心规则**：`preserve-caught-error`（3 处重新抛出的错误补 `{ cause }`）与 `no-useless-assignment`（2 处死初值），否则 `pnpm lint` 失败。
- **SHA-256 仓库无法检出**：`actions/checkout@v4` 会在临时目录 `git init` 出 SHA-1 仓库，无法从 SHA-256 远端 fetch（`fatal: mismatched algorithms: client sha1; server sha256`）；升级到 v7（v6.0.3 起修复 checkout init for SHA-256 repositories），并显式以分支名（`github.head_ref || github.ref_name`）检出，避免依赖会被重算的合成 merge ref。
- **`release-tag.yml` 无法加载**：三处跨行 shell 字符串的收尾引号位于行首，提前终止 `run: |` 块标量（`can not read a block mapping entry`）；改写为 `"…"

### Added
- **多文档 lockfile 解析**：`pnpm-lock.yaml` 多文档流（pnpm 11/12）改用 `yaml.loadAll()` 遍历全部文档并合并 `packages` / `snapshots`，按 `name@version` 去重；修复 `expected a single document in the stream, but found more` 报错。
- **Scope 排除与路由**：`fetch` 配置新增 `excludeScopes`、`excludePackages`、`scopeRegistries`，支持按 scope / 包名排除，以及按 scope 分流到不同私有 registry。
- **按包鉴权头**：下载请求按包所属 registry 匹配对应鉴权头，多私有源场景避免 401。
- **交互式鉴权 `--auth-prompt`**：`publish` 与 `registry-state export` 支持 TTY 交互录入用户名 / 密码；密码静默不回显，凭据仅存进程内存；修复用户名回车后被误判「密码不能为空」的 readline 时序问题（开头进入 raw 模式、吞掉尾随换行）。
- **结构化发布清单 `--publish-report <path>`**：`publish` 输出本轮成功上传包清单（`timestamp / registry / dryRun / publishedCount / packages[]`），dry-run 同样生成；控制台逐条打印成功项。
- **类型定义补充**：`FetchConfig` / `PublishConfig` 新增上述可选配置字段。

### Fixed
- 根治 Node `DEP0169` 弃用告警：以 WHATWG `new URL()` 兼容替换 legacy `url.parse()`。

### Changed
- CLI 程序名与二进制名改为 `pnpm-airgap-next`。

### Compatibility
- 原版全部子命令、配置项、鉴权回退链与内置产物（`metadata.json`、`bundle-info.json`、`publish-report.json`）保持不变；新增能力均为可选开关，未使用时行为与 `pnpm-airgap@2.5.0` 一致。

## Baseline: pnpm-airgap 2.5.0
- 上游基线版本，未在上游发布记录中改动。
\n'`。
- **Release notes 缺少 CI 分类**：`ci:` 提交全部落入 "Other"，新增 `⚙️ CI` 分组。
- **`release.yml` 打 tag 前未配置 git 身份**：先写入 `github-actions[bot]` 的 `user.name` / `user.email`。

### Compatibility
- CLI 子命令、配置项、鉴权回退链与内置产物（`metadata.json`、`bundle-info.json`、`publish-report.json`）行为不变；对 `pnpm-airgap@2.5.0` 的向后兼容承诺继续成立。

## [2.6.0] - 2026-12-05

### Added
- **多文档 lockfile 解析**：`pnpm-lock.yaml` 多文档流（pnpm 11/12）改用 `yaml.loadAll()` 遍历全部文档并合并 `packages` / `snapshots`，按 `name@version` 去重；修复 `expected a single document in the stream, but found more` 报错。
- **Scope 排除与路由**：`fetch` 配置新增 `excludeScopes`、`excludePackages`、`scopeRegistries`，支持按 scope / 包名排除，以及按 scope 分流到不同私有 registry。
- **按包鉴权头**：下载请求按包所属 registry 匹配对应鉴权头，多私有源场景避免 401。
- **交互式鉴权 `--auth-prompt`**：`publish` 与 `registry-state export` 支持 TTY 交互录入用户名 / 密码；密码静默不回显，凭据仅存进程内存；修复用户名回车后被误判「密码不能为空」的 readline 时序问题（开头进入 raw 模式、吞掉尾随换行）。
- **结构化发布清单 `--publish-report <path>`**：`publish` 输出本轮成功上传包清单（`timestamp / registry / dryRun / publishedCount / packages[]`），dry-run 同样生成；控制台逐条打印成功项。
- **类型定义补充**：`FetchConfig` / `PublishConfig` 新增上述可选配置字段。

### Fixed
- 根治 Node `DEP0169` 弃用告警：以 WHATWG `new URL()` 兼容替换 legacy `url.parse()`。

### Changed
- CLI 程序名与二进制名改为 `pnpm-airgap-next`。

### Compatibility
- 原版全部子命令、配置项、鉴权回退链与内置产物（`metadata.json`、`bundle-info.json`、`publish-report.json`）保持不变；新增能力均为可选开关，未使用时行为与 `pnpm-airgap@2.5.0` 一致。

## Baseline: pnpm-airgap 2.5.0
- 上游基线版本，未在上游发布记录中改动。
