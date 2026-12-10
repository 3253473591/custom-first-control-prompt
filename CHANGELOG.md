# Changelog

## [0.13.0] - 2026-12-10

### Changed - 标题提示词支持插值（`targetWords` / `targetCjkCharacters`）
- `titlePrompt.text` 里的 `{{targetWords}}` / `{{targetCjkCharacters}}` 会被同名字段替换，默认 5 / 10；
  其余文本仍逐字使用。这样改写整段提示词时不必把长度目标写死。
- 面板 dock 的 `build version marker` 跟进到 `v0.13.0`。

### Note - 提示词本体由 profile 配置决定，插件不再自带口径
- 插件只负责「标题请求 = 自定义系统提示词 + 参考历史（纯文本投影） + 宿主标题指令」这个形状；
  写什么话术由 `titlePrompt.text` 决定。宿主原文的 `an AI coding-assistant session`
  会把模型按技术助手去理解，且没有任何「不许拒绝 / 不许回答」的约束 —— 部署侧需要换成
  面向「虚构 / 角色扮演会话起名」的版本，模板见 `cordis.patch.yml.template`。

## [0.12.0] - 2026-12-10

### Changed - 标题请求改为「带参考历史」（这是 0.11.0 的反向修正）
- **0.11.0 的假设错了**：把参考历史挡在标题请求之外，标题模型只看到一句赤裸的用户话术，
  会把角色扮演台词当成真人真事去"建议"——标题出来的是心理咨询腔的议题，
  既不是场景名，也不是会话名。
- 现在 `titlePrompt.injectHistory`（默认 `true`）把**同一份参考历史**也喂给标题请求，
  末尾仍保留宿主自己的标题指令（JSON 框架），模型一边读到会话的语域、一边被要求只输出标题。
- 注入的是**纯文本投影**：丢掉 `reasoning` 块、`tool-call` 块与 tool-result 消息。
  标题请求走 `prepareCall({provider, model, maxTokens})`，没有 `tools` 数组，
  带着 `tool_calls` 过去可能被 provider 直接 400；投影后只剩 user/assistant 正文。
- `injectHistory: false` 保留 0.11.0 的单条形态（自定义提示词 + 真实第一句话）。
  `userTemplate` / `maxMessageBytes` 只在这个形态下生效。

### Fixed - 面板版本标记
- 面板 dock 的 `build version marker` 是打包进 `lib/client.js` 的字面量，之前一直显示 `v0.10.1`
  （宿主代码早已升级）。已改为 `v0.12.0`；`lib/types/client/Dock.js` 里那份中间产物（`v0.3.0`）不被服务端加载，未动。

### Verified
- 真实 cordis `Context` 桩测：默认形态 = `system(自定义提示词) → user/assistant 历史（无 tool 块 / 无 reasoning） → 宿主标题指令`；
  `injectHistory: false` = 单条真实首句；普通对话请求的 tool-call 结构不受影响。
- `verify-build.ps1` 全项 PASS；profile 配置用新 schema 复验通过。

## [0.11.0] - 2026-12-10

### Added - 接管 session-title 请求（`titlePrompt`）
- 新增配置块 `titlePrompt`：命中 `purpose: 'session-title'` 的请求时，把整段系统提示词换成
  `titlePrompt.text`（逐字使用，不做插值），user 正文只留**会话里真实的第一个人类消息**。
- 「真实第一句话」从 session log 读：只认 `user/message` 且 `data.source.kind === 'user'` 的事件，
  与 `dsh-session-title` 服务自身的取法一致——runtime-context / `<system-reminder>` / 插件记录天然被排除。
  日志不可读时回落到解析请求体里的 `... from this JSON array of human messages:[...]`。
- 标题请求**绝不注入参考历史**：伪造的 RP 历史会把标题模型带成正文续写或直接拒绝；
  这条路径在 seed 注入之前分流，`compaction` 等其他 auxiliary 请求依旧原样放行。
- 新增 `userTemplate`（默认 `'{{message}}'`，去掉占位符则把消息追加到下一行）与
  `maxMessageBytes`（默认 2048，超出按 UTF-8 字节截断并补 `…`）。
- 路由细节保留：`provider/model/maxTokens/signal/purpose` 原样带过去；若某条路由把系统提示放在
  in-history 的 system 消息里，则替换那条消息的正文、不再重复写 `system`。

### Verified
- 用真实 cordis `Context` 跑桩：标题请求被改写并重新派发（`system` = 配置文本，user = 真实首句，
  伪造历史与 runtime-context 均不出现）；普通对话请求照旧注入参考历史；`compaction` 不被触碰；
  未配置 `titlePrompt` 时标题请求原样放行。
- profile `cordis.patch.yml` 用新 schema 复验通过，`titlePrompt.text` 与期望文本逐字节一致。

## [0.10.1] - 2026-11-27

### Added - 真实工具调用样例
- 新增 `examples/session-5f1cd853-turn14.yml`：取自真实会话的一轮（`write` 写脚本 + `pwsh` 跑脚本），
  保留模型实际发出的 `toolCalls[].id/name/arguments` 与宿主真实的 `toolResults[].content`，
  个人路径中性化为 `D:\workspace`；可作为"工具调用该长什么样"的参考历史。
- README 两语补充该样例的说明。

## [0.10.0] - 2026-11-26

### Changed - 注入顺序改为固定前缀：system → runtime-context → 提醒 → 参考历史
- 之前参考历史紧贴 system 消息插入，落在 runtime-context / skill-catalog / time-context 之前；
  现在先收集"上下文类"消息（`source.kind` 为 runtime-context / time-context / agent-instructions /
  tool-skill，或文本以 `<system-reminder>` 开头），把它们提升到 system 之后，再把参考历史插在它们之后。
- 结果：一次请求的顺序固定为 `system → runtime context → 提醒(<system-reminder>) → time-context → 参考历史 → 真实对话`。
- 上下文消息只在第一个 assistant 消息之前被提升；后续轮次新增的上下文留在原位置。

### Verified
- 实测三轮：顺序稳定；`runtime-context` / `time-context` 各只出现一次；缓存命中 93%；模型回答正常。
- 配套：profile 给 `time-context` 配了 `refreshIntervalMs: 86400000`，让时间上下文每会话只注入一次。

### Revert
- 回退点：把 `splitRequestPrefix` 换回 `splitLeadingSystemMessages`、把组装改回 `[...leading, ...seedMessages, ...rest]` 即可（见 0.9.0）。

## [0.9.0] - 2026-11-20

### Changed - 捕获文件改成增量 + 逐条时间戳（format 2）
- **不再重复**：每次请求只写文件里还没有的消息。之前每份 request 文档都存完整快照，同一句话在几十份文档里各出现一次；现在按会话前缀比较（用消息 id 校验），只追加新增部分，重写检测到前缀变化时记 `rewritten: true` 并整段重来。
- **逐条时间**：每条消息带 `time`（首次观察到它的时间），文档本身带 `time`（请求时刻）；响应文档也带 `time`（流结束时刻）。
- **系统提示按需写**：`system` 只在 sha 变化时写入，其余文档只留 `systemSha256`。
- **助手回复不重复**：下一次请求里出现的那条 assistant 消息，如果与上一份 response 文档正文一致，只记 `sameAsResponse: true` 不再重复正文。
- **进度落盘**：`<capture>.state.json` 记录 `nextRequest / capturedCount / lastMessageId / systemSha256 / assistantSha256`，重启后接着写，不会重来一遍。
- 新增 `tools/compact-capture.mjs`：把旧格式文件压缩成新格式（去重 + 补时间），`--write` 就地替换并留备份。

### Measured
- 同一会话：505 KB（25 份快照）→ 80 KB（1 份 34 条消息 + 12 份回复文档）。

## [0.8.2] - 2026-11-20

### Added - 捕获同时记录助手回复（响应侧）
- 之前捕获挂在**请求**上，只能拿到"到这一条请求为止"的对话，本轮助手回复要等下一条请求才会出现（只发一条消息时永远看不到回复）。
- 现在监听器会**轻量 tap 流式响应**：chunk 原样透传，流结束后把这一轮助手输出作为一份 `kind: response` 文档追加进同一个文件，带 `request: <序号>` 与请求对应。
- response 文档字段：`thinking`（reasoning）、`assistant`（正文）、`toolCalls`（工具调用）、`finish`（stop / tool-calls / aborted…）、`complete`（是否正常结束）。
- 捕获关闭（暂停）时既不写请求也不写响应；流被中断时也会写一份 `complete: false` 的部分结果。

## [0.8.1] - 2026-11-20

### Added - 面板接受 YAML 块标量
- 面板读取 profile patch 时支持块标量：`|`、`|-`、`|+`、`>`、`>-`，含缩进指示符（如 `|2`）；
  `sections[].text`、`history[].user/assistant/assistantThinking`、`toolCalls[].arguments`、
  `toolResults[].content` 全都可以用块标量书写，不再被读成字面量 `|-` 或丢行。
- 折叠标量（`>`）按 YAML 规则把换行折成空格、空行保留为换行；chomping（`-` 去尾、默认保留一个换行、`+` 全保留）同样生效。
- 新增 `examples/block-scalars.yml`：全用块标量书写的可用样例。

### Fixed
- 不带 `-` 的嵌套写法 `user:` / `time:` 之前被忽略（解析器只认 `- user:`），现在也识别。

### Note
- 面板保存仍然用**内联标量**重写（`"…\n…"`）：内容不变、YAML 等价，但手写的块标量格式会被规范化。

## [0.8.0] - 2026-11-20

### Changed - 捕获改为追加，不再覆盖
- 同一对话的捕获文件现在**一直叠加**：每次请求追加一份 YAML 文档（`---` 分隔），文件保留完整时间线；
- 每份文档带 `request: <序号>`，重启后从文件里已有的 `---` 数量续号，不会从 1 重来；
- 会话标题旁的按钮 tooltip 变成 `<path> · N 次请求 · M 条消息`；
- `PanelCaptureView` 新增 `requests` 字段（宿主 + 三条线协议 schema 同步）。

### Note
- 每份文档都是自包含快照（含完整提示词与当时的完整消息序列），所以文件大小随请求数线性增长、随对话长度增长更快；只想保留最新一次请求时，把该对话暂停即可。

## [0.7.0] - 2026-11-20

### Added - 按对话捕获（中间体，不写 profile patch）
- 会话标题旁新增按钮：`● 捕获中` / `Ⅱ 已暂停`，**新对话默认捕获**，点一下只暂停该对话。
- 捕获写成一个对话一个文件：`<profile>/cfcp-captures/<sessionId>.yml`，内容为**有效提示词 + 消息序列**（role / thinking / text / toolCalls / 图片数），每个请求覆盖写，永远是最新一次请求。
- 捕获**不写** `cordis.patch.yml`：插件只在面板里手动保存配置时才动 profile patch；捕获文件是给 `tools/session-jsonl-to-yaml.mjs` / 手工改写参考历史用的中间产物。
- 新增 Remote：`capture-get` / `capture-set`（按会话读写开关），宿主侧 typert 线协议同步补齐。

### Fixed
- 监听器里的面板服务改为直接持有实例（`new PanelService` 的返回值），此前 `ctx.get('custom-first-control-prompt-panel')` 返回 `undefined`，导致「注入」开关在该路径上从未真正生效、捕获也从未被调用。

## [0.6.0] - 2026-11-20

### Added - 完整 transcript 五要素（时间 / 思考 / 正文 / 工具调用 / 结果）
- 每条参考对话支持时间戳：用户侧 `time`（同义 `userTime`）、assistant 侧 `assistantTime`、工具结果 `time`。取值 ISO-8601 文本或 epoch 毫秒，注入时渲染成该消息正文的第一行 `[YYYY-MM-DD HH:mm:ss ±HH:MM]`（dsh 的 Message 没有时间字段，时间只能以文本形式让模型看到；ISO 文本保留作者写的墙钟与偏移）。
- 支持图片内容块：用户侧 `userImages`、工具结果 `images`，取本地路径或 `data:` URL；加载时经 attachments 存储落成真实的内容寻址 image 块（读图场景），文件缺失/类型不支持只丢弃该图并告警。
- 纯工具调用步：`assistant` 允许为空（不再要求正文非空），只要该条还有 `toolCalls`。
- 新增 `tools/session-jsonl-to-yaml.mjs`：把 `session.v4.jsonl` 转成本插件的 `history` YAML（`--turn` / `--steps` / `--with-user` / `--with-images` / `--max-chars`）。
- 新增 `examples/session-76a36330-turn9.yml`：真实会话转出的两条代表性参考对话（截图工具调用 + 图片结果 + 末轮思考与正文）。

### Fixed
- 面板保存不再丢弃 `time` / `userImages` / `toolCalls` / `toolResults`：typert 线协议 schema、YAML 解析与渲染均补齐（此前保存会静默丢掉工具调用）。
- 会话日志的 `plugin:custom-first-control-prompt/injected` 记录不再因可选字段为 `undefined` 被整条拒绝（session 的 JSON 快照要求无损序列化）。

## [0.5.0] - 2026-11-11

### Fixed — dsh 0.2.1-rc.2 alignment
- `engines.dsh` and every `@deepseek-ai/dsh-*` peer declare the 0.2.x line (`>=0.2.0-0 <0.3.0`), so the 0.2.1-rc.2 compatibility gate admits the bundle instead of skipping it. `@deepseek-ai/dsh-client-ui-slots` is dropped from the peers (the client bundle never imports it) and `@deepseek-ai/dsh-client-ui-renderer` is declared, matching `dsh.client.inject`.
- The panel resolves the profile patch file through `profileContext.patchPath` first, then through `settings.prepareDocument()` accepting the 0.2.x semantics (that call returns the patch file itself); the `…/profiles/web/cordis.patch.yml` derivation stays as the 0.1.x fallback. Without this the editor reported an empty configuration and no save could land.
- Rewriting an existing core row keeps that row's own indentation: a second save used to render the row with the bundle layer's nested form, which dropped it inside the preceding patch entry and corrupted the file.
- The dock strip's version marker follows the package version again (`v0.5.0`).

### Added
- The effective configuration is mirrored into the session log once per session as an `ignorable` plugin record (`plugin:custom-first-control-prompt/injected`): `{ sections, history, includeSubagents }`. Every field is a valid `Config` field, so the record can be pasted back into a profile patch and this plugin's schema accepts it unchanged (verified against `Config`).
- The record is written for sections-only configurations too (the listener now installs for any configured content; without `history` it only records and passes the request through).
- `dsh-session-yaml --emit-patch` turns the record back into a paste-ready `- id: custom-first-control-prompt` entry.
- `recordInjectedHistory` exported for tests and hosts.

### Changed
- Requires `@deepseek-ai/dsh-session` (peer, >=0.2.0); on an older harness the record is skipped instead of failing the plugin load.
- One record per session for a static configuration; editing the configuration (panel save) produces a new payload and therefore a new record (dsh-session-yaml renders them as a list and `--emit-patch` prints the latest).
- README statements about "zero session-log writes" now describe the ignorable record precisely.

### Note
- `appendPluginRecord` is the harness' experimental plugin-record API. It is stable at runtime in 0.2.x, but a future 0.3.x may move it; re-check on harness upgrades.

## [0.3.0] - 2026-09-01

### Added
- Template system: save/load/delete named config snapshots (sections + history + subagent flag) from the settings page
- Template selector + "Inject" button on the composer dock strip: pick a template and apply it in one click
- Hot injection toggle button on the dock: enable/disable seed injection without restarting
- Template file (`cfcp-templates.json`) stored next to the profile patch; missing file = empty list, no startup impact

### Fixed
- `deepFreeze` no longer imported from `@deepseek-ai/dsh-llm` (whose npm build does not re-export it); the function is now inlined locally, fixing plugin load failure on dsh >= 0.1.2-alpha

### Changed
- `PanelRequestsView` now includes `injectionEnabled` and `activeTemplate` fields
- `llm/stream` listener checks the hot toggle before injecting seed messages

## [0.2.3] - 2026-08-21

### Fixed
- Client bundle `__ModuleLoader__.load` registration id now matches the core package name (`@wm-coders/dsh-custom-first-control-prompt`), fixing "loaded without registering" error on plugin install

## [0.2.2] - 2026-08-21

### Changed
- Merged host and client halves into a single package: `dsh.bundle` (host patch) and `dsh.client` (browser panel auto-discovery) now live in one `package.json`, eliminating the separate `@wm-coders/dsh-client-ui-custom-first-control-prompt` package
- `cordis.patch.yml` no longer inserts a UI row — the browser panel is auto-discovered via `dsh.client`
- `./client` export now points to the browser panel entry (`lib/client.js`); typert client types moved to `./typert-client`
- `install.ps1`/`install.sh` and `uninstall.ps1`/`uninstall.sh` simplified to single-package flow
- Uninstall message now includes browser hard-refresh instruction

### Fixed
- `dsh plugin add` no longer needs a separate UI package in `dependencies` — one package, one install
- Removed `settings.plugin.item` slot registration that used `id` on a `keyed` slot (keyed slot requires options.key)
- Removed `@deepseek-ai/dsh-client-ui-settings-plugins` from client inject list and peerDependencies (no longer used)
- Fixed offline junction scope from `@wm-coder` to `@wm-coders` in install/uninstall scripts

### Removed
- `client-ui/` subdirectory (merged into the main `lib/` tree)
- `@wm-coders/dsh-client-ui-custom-first-control-prompt` npm package (merged into core)

## [0.2.1] - 2026-08-20

### Added
- `engines.node` field for plugin guide compliance
- `CHANGELOG.md` following Keep a Changelog convention

### Changed
- npm scope renamed from `@wm-coder` to `@wm-coders` (the former was already taken on npm)
- `README.md` install commands updated for both GitHub and npm installation methods

## [0.2.0] - 2026-08-19

### Changed
- C-only convergence: removed A (hook) and B (append) seed modes, keeping only C (request-path interception)
- Package names changed from `@deepseek-ai/dsh-*` to `@wm-coder/dsh-*` (later `@wm-coders` in 0.2.1)
- Bundle layer (`cordis.patch.yml`) added with self-describing sample configuration
- Panel save anti-collision fix: profile patch without core row now uses id-targeted override instead of append
