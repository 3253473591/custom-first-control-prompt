# @wm-coders/dsh-custom-first-control-prompt

[English](README.md) | 中文

部署侧可配的提示词控制器，全部走**请求路径**而不是会话日志。三个能力，一套机制：

| 能力 | 配置的是 |
|---|---|
| **系统段（sections）** | 有序的系统提示词片段，渲染在部署人格（persona）之前。 |
| **参考历史（history）** | 固定的 user/assistant 对话，作为真实交替消息插到**每个普通对话请求**头部。 |
| **标题接管（titlePrompt）** | 宿主的 `session-title` 辅助请求改用部署侧系统提示词 + 同一份参考历史，标题按会话语域来写，而不是凭一句赤裸的话。 |

因为种子消息只存在于请求路径，日志里没有任何种子轮次：真实 turn 编号从 1 开始不冲突、fork 是普通副本、压缩无法遮蔽参考历史（每个请求都重新注入）。生效配置会作为 `ignorable` 插件记录按会话镜像一次，`dsh-session-yaml --emit-patch` 可据此还原成可直接粘贴的 profile patch 条目。静态内容每次渲染逐字节一致，前缀缓存复用不受影响。

## 安装

```bash
# 从 GitHub（推荐：产物已提交，无需构建审批）
dsh plugin --profile web add github:WM-CODER/custom-first-control-prompt

# 从 npm
dsh plugin --profile web add @wm-coders/dsh-custom-first-control-prompt

# 本地目录（开发）
dsh plugin --profile web add ./path/to/custom-first-control-prompt
```

装完重启 web（`dsh --profile web`，或 `restart-web.ps1` / `restart-web.sh`）。

```bash
# 卸载
dsh plugin --profile web remove @wm-coders/dsh-custom-first-control-prompt
```

> 部署坑位与验证链路：[DEBUG-NOTES.zh.md](DEBUG-NOTES.zh.md)（web fail-loud 根因、重复 id 插入、API 校验链，路径已脱敏）。一键安装：[INSTALL.md](INSTALL.md)。跨机器完整流程：[INSTALL-FULL.zh.md](INSTALL-FULL.zh.md)。

## 配置

```yaml
- id: custom-first-control-prompt
  name: '@wm-coders/dsh-custom-first-control-prompt'
  config:
    sections:
      - name: house-rules
        order: -50
        text: |
          …稳定系统文本…
    history:
      - user: …
        assistant: …
    titlePrompt:
      injectHistory: true
      targetWords: 5
      targetCjkCharacters: 10
      text: |
        You name AI chat sessions. …
        Aim for about {{targetWords}} words in non-CJK languages or {{targetCjkCharacters}} CJK characters.
    includeSubagents: false
```

### `sections`

| 键 | 默认值 | 含义 |
|---|---|---|
| `sections` | — | 有序系统提示词片段；缺省或为空不注册任何内容。 |
| `sections[].name` | 必填 | 条目名；注册表所见为 `custom-first-control-prompt:<name>`。 |
| `sections[].order` | 必填 | 在全部段中的渲染位置。出厂约定：harness identity −100、persona 0、工具指导 100–199；小于 0 前置到 persona 之前。 |
| `sections[].enabled` | `true` | `false` 时条目保留在配置中但不注册。 |
| `sections[].text` | 必填 | 静态段文本。不要放时间戳等易变值：任何变化都会从首个变化的 token 起破坏前缀复用。 |

### `history`

| 键 | 默认值 | 含义 |
|---|---|---|
| `history` | — | 有序参考对话，插在每个普通对话请求之前；缺省或为空不注入。 |
| `history[].user` | — | 用户侧文本。允许为空：此时只注入 assistant 侧（适合"只示范一次调用、不需要提问"）。 |
| `history[].assistant` | 必填 | 助手侧文本。只有在配了 `toolCalls` 时才允许为空。 |
| `history[].time` / `userTime` | — | 用户侧时间戳（ISO-8601 文本或 epoch 毫秒）；两者都给时 `userTime` 优先。 |
| `history[].assistantTime` | — | 助手侧时间戳。 |
| `history[].assistantThinking` | — | 助手侧思维链，作为真实 `reasoning` 块注入在正文之前。 |
| `history[].toolCalls` | — | 伪造的原生 `tool-call` 块：`id` / `name` / `arguments`。`arguments` 必须是 JSON **字符串**；`id` 必须常量（每次请求都变会毁掉前缀复用）。 |
| `history[].toolResults` | — | 与 `toolCalls` 按**索引**配对的结果，数量必须相等（只造调用不造结果，provider 直接报错）。 |
| `history[].userImages` | — | 用户消息上的图片块：本地路径或 `data:` URL。 |

两侧都不得包含保留标签（大小写不敏感）：`<user>`、`<assistant>`、`<exchange>`、`<custom-history` 及其闭合形式。

### `titlePrompt`

| 键 | 默认值 | 含义 |
|---|---|---|
| `titlePrompt` | — | 接管 `purpose: 'session-title'` 请求。缺省时标题请求原样放行（沿用宿主提示词）。 |
| `titlePrompt.enabled` | `true` | `false` 时条目保留在配置中但不接管。 |
| `titlePrompt.text` | 必填 | 标题请求的完整系统提示词。逐字使用，唯一下面两个占位符例外。 |
| `titlePrompt.targetWords` | `5` | 替换 `{{targetWords}}`。 |
| `titlePrompt.targetCjkCharacters` | `10` | 替换 `{{targetCjkCharacters}}`。 |
| `titlePrompt.injectHistory` | `true` | 把参考历史（纯文本投影）插在宿主标题指令之前。 |
| `titlePrompt.userTemplate` | `'{{message}}'` | **仅 `injectHistory: false`**：user 正文模板；`{{message}}` 换成真实第一句话，模板里没有占位符则把消息追加到下一行。 |
| `titlePrompt.maxMessageBytes` | `2048` | **仅 `injectHistory: false`**：真实第一句话的 UTF-8 字节上限，超出截断并补 `…`。 |

### `includeSubagents`

`false`（默认）跳过 header 标记为 subagent 来源的会话。

### 失败行为

配置错误会让插件加载失败并指明出错条目：文本为空、section 重名、order 非有限数。逐条问题（空名/重名/坏 order/空文本）与逐对问题（两侧都空、内嵌保留标签、`toolResults` 数量不匹配、`id` 重复或为空、`arguments` 非法 JSON）会**降级为跳过该条并告警**，不拖垮插件树。

## 请求路径注入机制

参考对话在插件激活时一次性构造成深冻结的交替 `Message`（跨请求按引用共享），再由 `llm/stream` waterfall 监听器插入：

- **克隆再派发** —— agent loop 构造的请求是深冻结并带标记的，监听器从不改原对象：克隆、插入种子、通过 `ctx.llm.stream` 重新派发。克隆不带 loop 标记，因此 loop 的日志还原不变式不适用；被丢弃的原对象只是一份 `deriveMessages()` 投影。
- **日志里什么都没有** —— 会话日志只记录真实轮次。每个会话写一条 `ignorable` 插件记录（`plugin:custom-first-control-prompt/injected`），镜像 `sections`、`history`、`includeSubagents` 供日志读取器使用；它永不进入模型可见面。`titlePrompt` **不在**这条记录里（它作用于辅助请求，不作用于对话）。
- **范围过滤** —— 手工构造请求（无 `sessionId`）直接放行；`compaction` 等带 `purpose` 的辅助调用永不注入；`session-title` 仅在配了 `titlePrompt` 时改写（见下）；subagent 来源会话默认跳过（`includeSubagents: true` 开启）。
- **落点** —— 种子插在开头 `system` 消息与请求上下文（`runtime-context`、`<system-reminder>`、`time-context`、技能目录）之后，一次请求读作 `system → 运行时上下文 → 提醒 → 参考历史 → 真实轮次`。

**验证注入**：新会话里问一个只有注入历史才能回答的问题（例如"复述我们最早的用户消息"）。模型引用了你配置的内容即证明生效。聊天记录里看不到种子消息是特性而非故障 —— 要看真实发出去的请求，用面板的 LLM 监听。

## 模型侧体验

### 系统段

配置文本按 `order` 渲染，与 [dsh-system-prompt](https://github.com/deepseek-ai/deepseek-harness) 的出厂段并列。每段在每个请求都重复一次，任何改动都会从首个变化的 token 起破坏缓存复用。

### 参考历史

每个普通请求头部的真实交替消息 —— 一条 `user` 配一条 `assistant`：

```markdown
[user]      配置的用户文本 1
[assistant] 配置的助手文本 1
[user]      真实提问…
```

每次请求固定一份：不随轮次累积，压缩也改变不了什么，因为每个请求都重新前置同一份冻结序列。参考历史在字节层面稳定地领先消息序列，前缀因此可复用。

## 标题接管

宿主用**另一次独立模型调用**生成会话标题（`dsh-session-title` → 标题提供者 → `prepareCall({ provider, model, maxTokens })`，不带 `tools`）。它的默认提供者只把会话的第一条人类消息塞进 JSON 框架，且**不注入**参考历史。在角色扮演部署里，这表现出来的不是拒绝，而是跑题的标题：

| 真实第一句话 | 宿主默认产出的标题 |
|---|---|
| `早上好，老师。今天的课准备好了吗？` | `如何准备一场面试` |
| `又来了？好吧，再来一轮。` | `如何缓解考试压力` |

`titlePrompt` 改写的正是这条请求：

1. **系统提示词** —— `titlePrompt.text` 顶掉宿主措辞；`{{targetWords}}` 与 `{{targetCjkCharacters}}` 会被替换，其余逐字。
2. **输入** —— `injectHistory: true`（默认）时前置参考历史、宿主自己的标题指令留在最后，模型既读到语域又保持在"写标题"状态；`false` 时退化为「配置的指令 + 会话真实第一句话」（从日志读：首条 `source.kind === 'user'` 的 `user/message` 事件 —— runtime context、提醒、插件记录都不算）。
3. **其余字段** —— `provider`、`model`、`maxTokens`、`signal`、`purpose` 原样带过；克隆与其它拦截路径一样重新派发。

**为什么历史是纯文本投影。** 标题请求派发时没有 `tools` schema，provider 收到没有配套定义的 `tool_calls` 可能直接拒收。所以投影只保留 user/assistant 正文（含时间戳），丢掉 `reasoning` 块、`tool-call` 块与 tool-result 消息。约 20 条正文的参考历史投影后约 6000 字符，折合约 4k 输入 token，每个会话标题只付一次。

**模型实际收到**（真实 profile、一个参考会话）：

```
system  : <titlePrompt.text，占位符已替换>
messages: [user] 参考对话 1 … [assistant] 参考对话 N
          [user] Generate the session title from this JSON array of human messages: […]
```

**日志注意点。** `session/title-llm-request` 是宿主在**派发之前**写入的，记录的是宿主原本的系统提示词与输入；改写发生在下游 `llm/stream` 路径上。要核对真正发出去的报文，用面板的请求捕获或抓包。

**调参。** 标题又滑回"给建议"的口吻，就收紧 `titlePrompt.text`（明说材料可能是虚构、禁止回答或续写、禁止拒绝）；模型把历史当活对话续写，就把 `injectHistory` 设为 `false` 做对照。

## 时间、思考、正文、工具调用、结果

一对参考对话可以镜像真实 transcript 的各部分：

| 字段 | 侧 | 含义 |
|---|---|---|
| `time` / `userTime` | user | 用户消息时间戳 |
| `assistantTime` | assistant | 助手消息时间戳 |
| `assistantThinking` | assistant | 思维链（`reasoning` 块） |
| `assistant` | assistant | 可见正文（纯工具调用步允许为空） |
| `toolCalls[]` | assistant | 原生 `tool-call` 块 |
| `toolResults[]` | 按索引配对 | 结果，可带 `time` 与 `images` |
| `userImages[]` | user | 用户消息上的图片块 |

时间戳接受 ISO-8601 文本（建议带偏移）或 epoch 毫秒，渲染成该消息正文首行 `[YYYY-MM-DD HH:mm:ss ±HH:MM]` —— dsh 的 `Message` 没有时间字段，时间只能以文本进入模型（ISO 文本保留你写的墙钟与偏移，不做时区换算）。图片接受本地路径或 `data:` URL，经附件服务落成内容寻址的图片块；文件缺失或格式不支持只损失那张图并告警。

把真实会话日志转成这份 YAML：

```bash
node tools/session-jsonl-to-yaml.mjs <session.v4.jsonl> --turn 9 --steps 12,52 --with-user
```

`examples/session-5f1cd853-turn14.yml` 是一轮**真实**工具调用（`write` + `pwsh`，模型的实际参数、宿主的真实结果，路径已中性化为 `D:\workspace`）；`examples/session-76a36330-turn9.yml` 是生成样例（截图工具调用 + 图片结果 + 带思维链的收尾轮）。

## 逐会话捕获（中间产物）

对话标题旁有一个 `● Capturing` 按钮；**新会话默认开启捕获**，点一下只暂停该会话（`Ⅱ Paused`）。每个普通请求**追加**写一次生效的系统提示词与消息序列：

```
<profile>/cfcp-captures/<sessionId>.yml
```

```yaml
sessionId: "session-…"
updatedAt: "2026-11-19T16:09:38.381Z"
model: "deepseek-flash"
provider: "deepseek-official"
purpose: ""
system: |-
  …真实系统提示词…
messages:
  - role: "user"
    text: |-
      一条真实用户消息
  - role: "assistant"
    thinking: |-
      …思维链…
    text: |-
      …可见正文…
    toolCalls:
      - name: "read"
        arguments: '{"file_path":"…"}'
```

同一会话累积文档而不重复（`format: 2`）：`kind: request` 只含本次请求新增的消息（各自带 `id` 与 `time`）；`kind: response` 含该轮助手输出（`thinking` / `assistant` / `toolCalls` / `finish`）；进度写在 `<capture>.state.json`，重启后接着写而不是重来。旧文件用 `node tools/compact-capture.mjs <file> --write` 压缩。每个请求是一份以 `---` 分隔的 YAML 文档，`request: N` 的序号从文件里已有文档续上。

捕获永不写 `cordis.patch.yml`（只有显式面板保存才动 profile patch）。把捕获喂给 `tools/session-jsonl-to-yaml.mjs`，或手写一个 `history` 片段，就能把它当作种子参考历史复用。

## YAML 块标量

面板的 patch 读取器同时接受行内标量与块标量：

```yaml
text: "第一行\n第二行"
```

```yaml
text: |-
  第一行
  第二行
```

支持 `|`、`|-`、`|+`、`>`、`>-` 与显式缩进指示（`|2`）；完整样例见 `examples/block-scalars.yml`。面板**保存**会把值写回行内标量：内容保留，标量风格被归一化。

## 面板保存语义

配置编辑器写入的是 profile `cordis.patch.yml` 里的**按 id 定向的覆盖** —— 绝不写 `- insert:` 行（那会与 bundle 层重复同一个 id，导致整个 web 起不来）。它只替换核心那一行的 `config:` 映射，其余全部保留：其他条目、注释、遗留行。

在这一行内部，编辑器会渲染 `sections`、`history`、`includeSubagents`；它**不渲染**的配置 —— `titlePrompt` 及其注释 —— 会**原样保留**到重写后的行里，因此从面板保存不会静默关掉标题接管。当 profile patch 里还没有这一行时，编辑器展示合成后的配置（bundle 层默认值），保存时才创建覆盖。

## 已知限制与延后工作

- **聊天 UI 永远看不到参考历史** —— 种子只在请求路径上。生效配置会以 `ignorable` 插件记录镜像进会话日志（harness ≥ 0.2），`dsh-session-yaml --emit-patch` 可还原成可粘贴条目；更早的 harness 没有这条记录。`titlePrompt` 不在该记录内。
- **标题改写不会体现在会话日志里** —— 宿主在派发前就记录了自己那份请求，见上文注意点。
- **种子文本是模型可见的参考材料** —— 当作模型会读的提示词文本，而不是受信通道。
- **不支持会话中途热改** —— 配置改动在重启后对新请求生效；符合不变式的"静默期编辑"表面替换事件仍是延后工作。
- **标题成本** —— `injectHistory: true` 时每个会话标题要付一次参考历史大小的输入（约 20 条历史约 4k token）。按量计费的部署可以设为 `false`。

## FAQ：插件怎么进入组合

包内声明了 `dsh.bundle`（自带 `cordis.patch.yml`），`dsh plugin add` 的 reconciliation 会激活这个 bundle 层 —— **核心行 `custom-first-control-prompt` 自动出现，无需手写任何 patch 行**。浏览器面板（设置页、dock、LLM 监听）通过包的 `dsh.client` 声明被自动发现，UI 半边不需要单独的行。`dsh plugin remove` 会把依赖和 bundle 层一起撤掉。

- **自定义** —— 永远不要复制一条 `- insert:`。在 profile `cordis.patch.yml` 里写**按 id 定向（非 insert）**的 patch 覆盖 bundle 行的 config（后者胜出）；样例见 `cordis.patch.yml.template`，面板编辑器保存的正是这种形式。
- **离线 junction 安装** 会跳过 reconciliation，bundle 层不会激活 —— `install.ps1 -Offline` 会把同样的两行直接写进 profile patch。
- **重复 id 警告** —— bundle 层带上行之后，profile patch 里任何遗留的同 id `- insert:` 行（手工安装时代留下的）都是**根列表重复，web 直接起不来**；`uninstall.ps1` 会精确剥离两种形态。
