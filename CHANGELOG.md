# Changelog

本项目基于 [`pnpm-airgap`](https://github.com/ReemX/pnpm-airgap) `2.5.0` 内核 fork 增强，版本号遵循语义化版本（SemVer）。

## [2.6.8] - 2026-12-11

维护版本：关闭 ESM 库产物的 sourcemap，缩小 npm 包体积。CLI 行为、参数与产物文件名均不变。

### Changed

- **`tsup.config.ts` 的 ESM library build 从 `sourcemap: true` 改为 `false`**，与早已关闭 sourcemap 的 CLI（CJS）产物保持一致。发布包不再包含 `dist/index.js.map`（该文件在 `2.6.7` 中为 223,407 B）：包内文件数 8 → 7，解包体积 1,617,336 B → 1,393,896 B（-223,440 B，-13.8%），tarball 体积 336,304 B → 279,685 B（-56,619 B，-16.8%）。
- 代价（有意接受）：下游在自有环境里调试本库抛出的错误时，堆栈停在转译后的 `dist/index.js`，不再自动映射回 `src`。源码随仓库公开，需要时仍可自行映射。

### Compatibility

- CLI 子命令、参数、配置项与产物文件名（`dist/cli.cjs` / `dist/index.js` / `dist/index.d.ts`）不变；运行时依赖无变化。
- 类型检查仍在 `pnpm build` 的 `tsc --noEmit` 阶段完成，类型声明产物 `dist/index.d.ts` 不受影响。
- 本版以 `latest` 发布，`npm i pnpm-airgap-next` 从 `2.6.7` 前移到 `2.6.8`。

## [2.6.7] - 2026-12-09

维护版本：扩充 npm 搜索关键词，并让 Release 正文自动生成中英双语版本。CLI 行为、参数与产物文件名均不变。

### Changed

- **npm 关键词从 11 个扩到 25 个**，按「pnpm 工具链 / 离线安装 / registry / 产物机制 / 使用场景」分组。新增 `pnpm-lockfile`、`pnpm-offline`、`lockfile`、`offline-install`、`offline-packages`、`airgap-install`、`npm-registry`、`private-registry`、`registry-mirror`、`artifactory`、`tarball`、`intranet`、`sneakernet`、`ci-cd` 等长尾词；原有 11 个全部保留。`registry` 在扩展过程中一度被复合词（`npm-registry` / `private-registry` / `registry-mirror`）挤掉，已补回——它是 README 中出现频率最高的词（73 次）。
- **Release 正文改为自动生成中英双语**：新增 `.github/scripts/release-notes.sh`，中文段落取自本文件对应版本的章节，英文段落取自 tag 区间内按 conventional-commit 类型分桶的提交列表，两块「中文在前、英文在后」排列，不交叉书写。`release.yml` 与 `release-tag.yml` 共用该脚本，替代原先 GitHub 原生的 `generate_release_notes`（只列 merged PR、只有英文）。
- `release.yml` 的 publish job checkout 增加 `fetch-depth: 0`：脚本需要 `git describe` 定位上一个 tag、`git log` 遍历区间提交，浅克隆拿不到这两样。

### Compatibility

- CLI 子命令、参数、配置项与产物文件名不变；运行时依赖无变化。
- 本版以 `latest` 发布，`npm i pnpm-airgap-next` 从 `2.6.6` 前移到 `2.6.7`。
- Release 正文生成失败不阻断发布：`CHANGELOG.md` 缺少对应版本章节时降级为纯英文块。

## [2.6.6] - 2026-12-09

维护版本：升级交互依赖、对齐 Node 版本声明与构建目标，并给 CLI 产物补上冒烟测试。CLI 子命令、参数与产物文件名不变。

### Added

- **CLI 产物冒烟测试**：`src/__tests__/cli-smoke.test.ts` 对 `dist/cli.cjs` 断言四件事——`--version` 精确等于 `package.json` 的 version、产物首行是 `#!/usr/bin/env node`、bundle 内除 Node 内置与已登记的可选探测（`supports-color`）外没有外部 `require`、复制到临时目录仍可启动。版本号是构建时由 `tsup` 的 `define` 注入的（`src/cli.ts` 有 `'2.6.0'` 兜底），配置一旦回归产物仍能启动、只是版本静默降级，此前只看退出码的 CI 断言抓不到。
- CI 在 `pnpm vitest run` 之前先执行 `pnpm build`，冒烟测试直接复用构建产物，不必在矩阵的两个平台上各构建一次。

### Changed

- **`@inquirer/prompts` 升级到 `9.0.0`**（原 `^8.8.1`）。交互式提示的行为随之改进：方向键跳过 `disabled` 选项、Checkbox 在没有任何可选项时抛验证错误、Input 清空预填默认值后回车提交空值、`required` 校验修复。调用点无需改动。
- **构建配置显式化**：`tsup` 的两处构建都加上 `platform: 'node'`，CLI 打包加上 `cjsInterop: true`（ESM-only 依赖打进 CJS 包时保留 default 导出，`inquirer` 9 依赖这一点）。
- **构建目标 `node18` → `node24`**，与 `engines` 对齐。当前源码没有用到超出 ES2022 的语法，实测产物与 `node18` 构建逐字节相同（sha256 一致）；改动的作用是防止将来引入的新语法被静默降级到不再声明支持的运行时。
- `tsup.config.ts` 与 `vitest.config.ts` 纳入 `tsconfig.json` 的类型检查范围（`rootDir` 相应调整为 `"."`），编辑器不再对构建配置文件报 `TS2591`，`tsc --noEmit` 也会检查它们。
- `.rivet.md` 不再纳入版本控制（`.gitignore` 早已覆盖，但忽略规则对已跟踪路径无效）。

### Compatibility

- CLI 子命令、参数、配置项与产物文件名不变；运行时依赖仅 `@inquirer/prompts` 一个 major 升级。
- **Node 最低版本从 `24.0.0` 提高到 `24.15.0`**，由 `@inquirer/prompts@9` 的 `engines`（`^22.22.2 || ^24.15.0 || >=26.0.0`）决定。在 Node 24.0–24.14 上安装会出现 engine 警告（默认不阻断安装）。
- 本版以 `latest` 发布，`npm i pnpm-airgap-next` 从 `2.6.5` 前移到 `2.6.6`。

## [2.6.5] - 2026-12-08

正式版补丁，把下载链路的完整性保证补齐。CLI 子命令、参数与产物文件名不变。

### Fixed

- **下载中途断连不再挂死**：`downloadTarball` 原先用 `pipe` 接写流，只监听写流的 `finish` / `error`；响应流自身出错时 Node 只做 `unpipe`、不转发错误，Promise 永不 settle，`fetch` / `sync` 会卡死且无任何报错。改用 `stream/promises` 的 `pipeline`，任一侧出错即销毁两侧并 reject，残留文件由既有的 `catch` 清理。
- **下载按 lockfile 的 integrity 校验**：`parseLockfile` 一直解析 `resolution.integrity`，但 `fetch` / `sync` 从未把它传给下载层。现在边下载边计算哈希，不符则删除文件并返回 `Status.ERROR`；磁盘上已存在的文件也先校验，只有哈希一致才跳过——进程被 kill 留下的半截文件不再永久驻留。
- **`publish` 在版本已存在时比对哈希**：`409` 原先只判版本号。私服上同版本但字节不同（历史遗留、覆盖重发）会被当成幂等跳过，内网按 lockfile 安装时报 `EINTEGRITY`。现在读取目标 registry 的 `dist.integrity` 与本地字节比对，不同则报 `INTEGRITY CONFLICT` 且不上传。
- **`sync` 缺少 `time` 元数据时不再静默**：`--since` 原先直接跳过过滤（同步整个历史版本集），`--max-versions` 不排序就截取（取对象键序前 N 个）。现在记录到 `timeFilterUnavailable`、打印一次警告并写进 `sync-report.json`；`--since` 保守保留全部版本，`--max-versions` 退化为按 semver 取最新。
- **`dist.tarball` 保留 registry 的协议**：删除了把 `https` 强制改写为 `http` 的一行。对 http registry 是 no-op，对 https registry 会产出客户端拉不到的明文地址。

### Changed

- `metadata.json` 的每个包条目新增 `integrity` 字段（lockfile 无哈希时为 `null`），便于离线包目录跨网络搬运后核对。
- `fetch` 启动时打印「多少个包在 lockfile 里没有哈希、无法校验」。
- `dist/` 不再纳入版本控制（`.gitignore` 加 `dist/`），仓库中的构建产物只由 `pnpm build`、`prepublishOnly` 与 CI 生成。
- README 重写为 8 个命令的完整文档，并新增英文版 `README.en.md`。

### Compatibility

- CLI 子命令、参数、配置项与产物文件名不变。
- **行为变更一**：下载内容与 lockfile 的 integrity 不符时，该包计入 `failed`、进程退出码 1（此前会静默算作成功）。
- **行为变更二**：源 registry 若重打包过 tarball（字节变了但仍声称同一版本），`fetch` 现在会拦下；`publish` 遇到私服上已有不同字节的同版本会报错，而不是跳过。
- 本版以 `latest` 发布，`npm i pnpm-airgap-next` 从 `2.6.4` 前移到 `2.6.5`。

## [2.6.4] - 2026-12-08

正式版补丁，在 `2.7.0-beta.1` 之后发布；那个预发布仅用于验证预发布链路，不作为正式版基线。CLI 行为不变。

### Changed

- **README 表述收敛**：删除「相对原版 2.5.0 的增强」整节，许可证行不再叙述上游继承关系。功能本身未变，新增的参数与配置项仍记录在「CLI 参数」与「配置文件」两节。

### Compatibility

- CLI 子命令、配置项、鉴权回退链与产物行为与 2.6.3 一致；运行时依赖无变化。
- 本版以 `latest` 发布，`npm i pnpm-airgap-next` 从 `2.6.3` 前移到 `2.6.4`；`beta` dist-tag 仍指向 `2.7.0-beta.1`。

## [2.7.0-beta.1] - 2026-12-08

预发布版本，用于验证「预发布不改动 `latest`」的发布链路。CLI 行为与 2.6.3 一致，内容为发布流水线的三项调整。

### Added

- **预发布版本发布支持**：`release.yml` 的 `check` 步骤按版本号是否带 `-` 判定预发布，并据此推导 dist-tag（`alpha` / `beta` / `rc`，其它标识回退 `next`）。`Publish` 步骤仅在预发布时传 `--tag`，正式版保持不传，从而保留 npm 自带的 `latest` 保护（预发布、以及「低于已发布版本」两种情况都会被 npm 拒绝）。`Create GitHub Release` 的 `prerelease` / `make_latest` 由同一判断驱动；`release-tag.yml` 手动重建正文时按 tag 名推导同样一对值。

### Changed

- **版本存在性判断改为精确版本**：`check` 步骤原本比对 `npm view <pkg> version`（即 `latest` 指向的版本），发布过预发布后会永远判定「版本已变更」并重复尝试发布；改为查询 `npm view <pkg>@<version>`。
- **发布后校验轮询间隔 30s → 20s**，总预算仍为 6 分钟（18 次）。
- **release notes 分桶支持带 scope 的提交前缀**：`ci(release):` 这类提交此前会落进 `📦 Other`，现在按 type 归一化后正确归入 `⚙️ CI`。

### Compatibility

- CLI 子命令、配置项、鉴权回退链与产物行为与 2.6.3 一致；运行时依赖无变化。
- 本版本以 `beta` dist-tag 发布，`latest` 仍指向 `2.6.3`；GitHub Release 标记为 pre-release，不接管 latest 徽章。

## [2.6.3] - 2026-12-08

本版本不改变 CLI 行为，补上发布流水线的一道校验：发布动作报成功但 registry 还读不到该版本时，不再继续打 tag 和建 Release。

### Added

- **发布后校验**：`release.yml` 在 `Publish` 与 `Tag the release` 之间新增 `Verify the version reached the registry`。首次立即探测，之后每 30 秒一次、共 12 次（约 6 分钟），轮询 `https://registry.npmjs.org/<name>/<version>`；超时则打 `::error` 并失败，**阻断打 tag 与建 Release**，避免 tag 指向一个真正读不到的版本。等待预算的依据是 2.6.2 的实测：版本在 `07:00:52Z` 才可读，而此前数分钟的读请求仍返回 `404`——属 registry 读侧滞后，不是发布失败。

### Changed

- **打 tag 幂等**：远端已存在同名 tag 时打印提示并跳过，不再让 `git tag` 以 "already exists" 失败。此前重跑会在最后一步变红，尽管发布本身成功。

### Compatibility

- 仅 CI 变化：CLI 子命令、配置项、鉴权回退链与产物行为不变，运行时依赖无变化。
- 发布耗时：发布正常时首次探测即通过，无额外等待；仅在 registry 读滞后时最多等待 6 分钟。

## [2.6.2] - 2026-12-08

本版本不改变 CLI 行为，只调整发布流水线：npm 发布从长期 token 改为 OIDC 可信发布，GitHub Release 的创建并入同一次发布运行，并给发布失败补上可远程诊断的自报错。

### Changed

- **npm 发布改为 OIDC 可信发布**：`.github/workflows/release.yml` 的 `publish` job 重新声明 `id-token: write`，`Publish` 步骤不再注入 `NODE_AUTH_TOKEN`，改由 npm CLI 用 GitHub Actions 签发的短期 OIDC 令牌向 registry 换取发布凭据；仓库不再需要保存长期 npm token，发布自动附带 provenance 证明。
- **发布前置校验**：`release.yml` 新增 `Check npm CLI supports trusted publishing` 步骤，在安装依赖前校验 npm ≥ 11.5.1（可信发布的下限），低于下限立即失败并给出可读原因，避免落到 `ENEEDAUTH` / 404 这类难诊断的报错。
- **GitHub Release 并入发布运行**：`release.yml` 在打 tag 之后直接调用 `softprops/action-gh-release@v2` 创建 Release。用 `GITHUB_TOKEN` 推的 tag 不会触发 `release-tag.yml`（GitHub 会抑制由该 token 引发的事件），2.6.1 因此有 tag 和 npm 包却没有对应的 Release。
- **移除两处无效的 `GITHUB_TOKEN` env**：`release.yml` 与 `release-tag.yml` 都曾给 `action-gh-release` 传 `env: GITHUB_TOKEN`，但该 action 的 `token` 输入默认取 `${{ github.token }}` 且优先于同名环境变量，这两处从未生效。授权由 job / workflow 级 `permissions: contents: write` 提供，删除不改变行为。

### Added

- **发布失败自报错**：`release.yml` 的 `Publish` 步骤把 npm 输出 `tee` 到 `$RUNNER_TEMP/publish.log`，失败时由一个仅在失败时执行的步骤，把 `npm error` / `oidc` / `token exchange` 三类行合并成**单条** `::error` annotation。原因是 step log 需要仓库 admin 权限才能读，此前失败对外只剩一句 `Process completed with exit code 1`。annotations 可通过公开的 check-runs API 读取，不需要 token。写入 annotation 前会过滤 `Bearer` / `_authToken` / `npm_<长串>` 形态的字符串，防止凭证进 annotation。
- **发布日志级别提到 `silly`**：`npm publish` 加 `--loglevel=silly`。npm CLI 的 `lib/utils/oidc.js` 在每条 OIDC 失败路径上只写 silly/verbose 日志然后 `return undefined`，随后静默回落到 `.npmrc` 里的空 token，最终只表现为 PUT 的 404——不提高日志级别就拿不到 `token exchange` 的拒绝原因。
- **README 补充配套模板仓库说明**：新增 `nexus-airgap-template` 小节，说明用途与仓库链接。

### Docs

- **`.gitignore` 补充忽略规则**。

### Compatibility

- CLI 子命令、配置项、鉴权回退链与产物行为不变；运行时依赖无变化，本次只动 CI 与文档。
- 发布渠道变化：npm 侧需要为该包配置 GitHub Actions 可信发布（仓库名、工作流文件名 `release.yml`、允许 `npm publish`），此后不再依赖 `NPM_TOKEN` secret。配置缺失或与仓库不匹配时，registry 的 `POST /-/npm/v1/oidc/token/exchange/package/<pkg>` 返回 `OIDC token exchange error - package not found`，最终表现为 `npm error code E404`（npm 把鉴权失败报成 404 而非 401）。

## [2.6.1] - 2026-12-05

本版本不改变功能行为，内容是把 2.6.0 的实现方式从「手改 dist 产物」转为「源码工程 + 自动化流水线」，并跟随上游生态升级依赖。

### Added

- **源码工程化**：引入上游 `pnpm-airgap@2.5.0` 的完整源码树 —— `src/` 35 个 TypeScript 文件（`cli.ts`、`constants.ts`、`index.ts`、`types.ts`，以及 `commands/` 6、`core/` 6、`ui/` 3、`utils/` 7）、测试夹具与 7 个测试文件；`dist/{cli.cjs,index.js,index.d.ts}` 改由 `pnpm build` 产出，不再手工编辑 bundle。
- **构建与质量工具链**：新增 `tsconfig.json`、`tsup.config.ts`、`vitest.config.ts`、`eslint.config.js`、`.prettierrc`、`.npmignore`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`。
- **CI 流水线** `.github/workflows/ci.yml`：ubuntu + windows 双平台矩阵，依次执行 `pnpm install --frozen-lockfile` → `typecheck` → `lint` → `vitest run` → `build` → `node dist/cli.cjs --version`。
- **发布流水线** `.github/workflows/release.yml`：比对 `package.json` 与 npm 上的版本，仅在版本变化时通过 OIDC 可信发布（`id-token: write`）执行 `npm publish`，随后打 `v<version>` tag 并推送。
- **Release notes 流水线** `.github/workflows/release-tag.yml`：push `v*` tag 时按 conventional commit 前缀分组生成结构化 release notes，并通过 `softprops/action-gh-release@v2` 创建 GitHub Release。
- **测试套件**：7 个测试文件、192 个用例，覆盖多文档 lockfile 解析、scope 排除与路由、鉴权头解析、HTTP 发布、tarball 读取、DEP0169 兼容层与集成场景。
- **新增 npm scripts**：`build`（`tsc --noEmit && tsup`）、`dev`、`test:watch`、`lint`、`lint:fix`、`format`、`typecheck`。

### Changed

- **运行时依赖全面升级**：

  | 依赖 | 2.6.0 | 2.6.1 |
  | --- | --- | --- |
  | `@inquirer/prompts` | ^8.1.0 | ^8.8.1 |
  | `axios` | ^1.13.2 | ^1.22.0 |
  | `chalk` | ^5.6.2 | ^6.0.1 |
  | `commander` | ^14.0.2 | ^15.1.0 |
  | `fs-extra` | ^11.3.3 | ^11.4.1 |
  | `js-yaml` | ^4.1.1 | ^5.5.0 |
  | `ora` | ^9.0.0 | ^10.0.0 |
  | `p-limit` | ^7.2.0 | ^7.3.3 |

- **新增 devDependencies**：`@eslint/js ^10.0.1`、`@types/fs-extra ^11.0.4`、`@types/js-yaml ^4.0.9`、`@types/node ^26.6.11`、`eslint ^10.16.0`、`prettier ^3.10.2`、`tar ^8.1.2`、`tsup ^9.0.0`、`typescript ^6.0.3`、`typescript-eslint ^8.74.0`、`vitest ^5.1.2`。
- **`typescript` 固定在 `^6`**：TypeScript 7 不再提供 compiler API（无 `createProgram` / `parseJsonConfigFileContent`），tsup 9 无法解析 tsconfig、无法生成 `d.ts`，`pnpm build` 会直接中断且 `dist/cli.cjs` 已被 clean 删除。
- **`engines.node` 从 `>=18.0.0` 提升到 `>=24.0.0`**，并新增 `packageManager: pnpm@12.26.0`（lockfile 随之为 pnpm 12 的多文档格式）。
- **`prepublishOnly` 从 `node dist/cli.cjs --version` 改为 `pnpm build`**，保证发布前产物来自当前源码。
- **CI 与发布统一在 Node 26**（当前 LTS）：`pnpm/action-setup` v4 → v6、`actions/setup-node` v4 → v7、四条 `actions/checkout` v4 → v7。
- **仓库忽略规则**：新增 `.rivet/*`（会话运行时目录）、`airgap-packages/`、`coverage/`、`.env`、`.npm`、`.yarn`、`yarn.lock`、`publish-report.json`、`.claude`、`pnpm-airgap.config.json`、`registry-state.json`；`dist/` 继续入库（`bin` 指向 `dist/cli.cjs`），仅忽略 `dist/*.map`。
- **`.rivet.md`（工具维护的项目说明）纳入版本控制**。

### Fixed

- **`js-yaml` 5 无 default 导出**：`import yaml from 'js-yaml'` 在 v5 的 ESM 入口下解析为 `undefined`，所有 lockfile 解析直接抛错（10 个测试失败）；改为命名空间导入（`import * as yaml`）。
- **ESLint 10 新核心规则**：`preserve-caught-error`（`utils/validation.ts` 2 处、`commands/registry-state.ts`、`core/lockfile.ts` 重新抛出的错误补 `{ cause }`）与 `no-useless-assignment`（`commands/sync.ts`、`ui/interactive.ts` 各 1 处死初值），否则 `pnpm lint` 退出码非 0。
- **SHA-256 仓库无法检出**：`actions/checkout@v4` 会在临时目录 `git init` 出 SHA-1 仓库，无法从 SHA-256 远端 fetch（`fatal: mismatched algorithms: client sha1; server sha256`；按 commit 取时表现为 `couldn't find remote ref`）。升级到 v7（v6.0.3 起修复 checkout init for SHA-256 repositories），并显式以分支名 `github.head_ref || github.ref_name` 检出，避免依赖会被重算的合成 merge ref。
- **`release-tag.yml` 无法被加载**：三处跨行 shell 字符串的收尾引号位于行首，提前终止 `run: |` 块标量（`can not read a block mapping entry; a multiline key may not be an implicit key`）；改写为引号后拼接换行符的形式，产出文本不变。
- **Release notes 缺少 CI 分类**：`case` 只认 `feat/fix/docs/refactor/perf/test/chore`，所有 `ci:` 提交落入 "Other"；新增 `⚙️ CI` 分组。
- **`release.yml` 打 tag 前未配置 git 身份**：runner 无 `user.name` / `user.email` 时 `git tag` 失败；改为先写入 `github-actions[bot]` 的身份。
- **`VERSION` 常量**：`ui/interactive.ts` 的 banner 版本号跟随构建注入的 `package.json` 版本，本次随 `2.6.1` 显示。

### Compatibility

- CLI 子命令、配置项、鉴权回退链与内置产物（`metadata.json`、`bundle-info.json`、`publish-report.json`）行为不变；对 `pnpm-airgap@2.5.0` 的向后兼容承诺继续成立。
- 唯一的环境面变化：`engines.node` 下限从 18 提升到 24，Node 18/20/22 不再受支持。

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
