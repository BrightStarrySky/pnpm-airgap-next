# Changelog

本项目基于 [`pnpm-airgap`](https://github.com/ReemX/pnpm-airgap) `2.5.0` 内核 fork 增强，版本号遵循语义化版本（SemVer）。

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
