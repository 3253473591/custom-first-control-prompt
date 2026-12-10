# @wm-coders/dsh-custom-first-control-prompt

English | [中文](README.zh.md)

Deployment-configured prompt control for DeepSeek Harness, delivered on the **request path** rather than through the session log. Three capabilities, one mechanism:

| Capability | What it configures |
|---|---|
| **System sections** | Ordered system-prompt fragments rendered ahead of the deployment persona. |
| **Reference history** | Fixed user/assistant exchanges injected at the head of **every ordinary conversation request** as real alternating messages. |
| **Session-title takeover** | The auxiliary `session-title` request gets a deployment-owned system prompt plus the same reference history, so titles are written from the session's register instead of one bare sentence. |

Because the seed messages live only on the request path, no seed turn enters the session log: real turn numbering starts at 1 with no collisions, forks stay ordinary copies, and compaction cannot shadow the reference history (every request re-injects it). The effective configuration is mirrored once per session as an `ignorable` plugin record so `dsh-session-yaml --emit-patch` can print it back as a paste-ready profile-patch entry. Static content renders byte-identically on every request, preserving prefix-cache reuse.

## Installation

```bash
# From GitHub (recommended — built artifacts committed, no build approval needed)
dsh plugin --profile web add github:WM-CODER/custom-first-control-prompt

# From npm
dsh plugin --profile web add @wm-coders/dsh-custom-first-control-prompt

# From local directory (development)
dsh plugin --profile web add ./path/to/custom-first-control-prompt
```

Restart the web app afterwards (`dsh --profile web`, or `restart-web.ps1` / `restart-web.sh`).

```bash
# Uninstall
dsh plugin --profile web remove @wm-coders/dsh-custom-first-control-prompt
```

> Deployment obstacles and verification chains: [DEBUG-NOTES.zh.md](DEBUG-NOTES.zh.md) (Chinese; web fail-loud root causes, duplicate-id inserts, API checks — paths scrubbed). One-command install: [INSTALL.md](INSTALL.md). Cross-machine walkthrough: [INSTALL-FULL.zh.md](INSTALL-FULL.zh.md).

## Configuration

```yaml
- id: custom-first-control-prompt
  name: '@wm-coders/dsh-custom-first-control-prompt'
  config:
    sections:
      - name: house-rules
        order: -50
        text: |
          …stable system text…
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

| Key | Default | Meaning |
|---|---|---|
| `sections` | — | Ordered system-prompt fragments; absent or empty registers nothing. |
| `sections[].name` | required | Entry name; the registry sees `custom-first-control-prompt:<name>`. |
| `sections[].order` | required | Render position among all sections. Factory convention: harness identity −100, persona 0, tool guidance 100–199; values below 0 prepend ahead of the persona. |
| `sections[].enabled` | `true` | `false` keeps the entry in configuration without registering it. |
| `sections[].text` | required | Static section text; keep it free of volatile values — any change breaks prefix reuse from the first changed token. |

### `history`

| Key | Default | Meaning |
|---|---|---|
| `history` | — | Ordered reference exchanges injected ahead of every ordinary conversation request. Absent or empty injects nothing. |
| `history[].user` | — | User-side text. Empty is allowed: the pair then injects the assistant side only (useful for "demonstrate one tool call, no question"). |
| `history[].assistant` | required | Assistant-side text. Empty is allowed only together with `toolCalls`. |
| `history[].time` / `userTime` | — | User-side timestamp (ISO-8601 text or epoch ms); `userTime` wins when both are set. |
| `history[].assistantTime` | — | Assistant-side timestamp. |
| `history[].assistantThinking` | — | Assistant-side thinking, injected as a real `reasoning` block ahead of the text. |
| `history[].toolCalls` | — | Fake native `tool-call` blocks: `id` / `name` / `arguments`. `arguments` must be a JSON **string**; `id` must be a constant (changing per request destroys prefix reuse). |
| `history[].toolResults` | — | Results paired to `toolCalls` **by index**; must match in count (a call without a result fails the provider request). |
| `history[].userImages` | — | Image blocks on the user message: local paths or `data:` URLs. |

Neither side may embed the reserved tags (case-insensitive): `<user>`, `<assistant>`, `<exchange>`, `<custom-history` and their closing forms.

### `titlePrompt`

| Key | Default | Meaning |
|---|---|---|
| `titlePrompt` | — | Takeover of `purpose: 'session-title'` requests. Absent: the host's own title prompt is used untouched. |
| `titlePrompt.enabled` | `true` | `false` keeps the entry without rewriting title requests. |
| `titlePrompt.text` | required | Full system prompt for the title request. Used verbatim except for the two placeholders below. |
| `titlePrompt.targetWords` | `5` | Substituted for `{{targetWords}}`. |
| `titlePrompt.targetCjkCharacters` | `10` | Substituted for `{{targetCjkCharacters}}`. |
| `titlePrompt.injectHistory` | `true` | Prepend the reference history (text-only projection) ahead of the host's title instruction. |
| `titlePrompt.userTemplate` | `'{{message}}'` | **Only when `injectHistory: false`**: user-turn template; `{{message}}` becomes the real first human message, and a template without the placeholder gets the message appended on its own line. |
| `titlePrompt.maxMessageBytes` | `2048` | **Only when `injectHistory: false`**: UTF-8 byte cap for that first message, truncated with `…`. |

### `includeSubagents`

`false` (default) skips sessions whose header marks subagent origin.

### Failure modes

Invalid configuration fails plugin load naming the offending entry: empty text, duplicate section names, or a non-finite order. Per-entry problems (blank/duplicate name, bad order, empty text) and per-pair problems (both sides empty, embedded reserved tags, `toolResults` count mismatch, duplicate/empty `id`, `arguments` not JSON) **degrade to skipping that entry with a warning** instead of failing the plugin tree.

## Request-path injection mechanism

The reference exchanges are built once at plugin activation into deep-frozen alternating `Message` objects (shared by reference across requests), then prepended by an `llm/stream` waterfall listener:

- **Clone and redispatch** — loop-built requests are deep-frozen and marker-tagged; the listener never mutates the original. It clones, inserts the seed messages, and redispatches through `ctx.llm.stream`. The clone carries no loop marker, so the agent-loop log-reconstruction invariant does not apply, and the discarded original is a pure `deriveMessages()` projection.
- **Nothing in the log** — the conversation log carries only real turns. One `ignorable` plugin record per session (`plugin:custom-first-control-prompt/injected`) mirrors `sections`, `history`, and `includeSubagents` for log readers. It never reaches the model-visible surface. `titlePrompt` is **not** in that record (it applies to auxiliary requests, not to the conversation).
- **Scope filtering** — hand-built requests (no `sessionId`) pass straight through; `compaction` and other `purpose`-stamped auxiliary calls are never seeded; `session-title` requests are rewritten only when `titlePrompt` is configured (see below); subagent-origin sessions are skipped unless `includeSubagents: true`.
- **Placement** — the seed lands after the leading `system` role run and after request context (`runtime-context`, `<system-reminder>`, `time-context`, skill catalogue), so a request reads `system → runtime context → reminders → reference history → real turns`.

**Verifying the injection**: in a fresh session ask something only the injected history can answer (e.g. "repeat our earliest user message"). The model quoting your configured content proves it. The chat transcript showing no seed messages is a feature, not a failure — use the panel's LLM listener to see the real outgoing request.

## Model experience

### System sections

Configured text renders at its configured order position, alongside the factory sections from [dsh-system-prompt](https://github.com/deepseek-ai/deepseek-harness). Every section repeats on every request, and any change breaks cache reuse from the first changed system-prompt token.

### Reference history

Real alternating messages at the head of every ordinary request — one user message per configured `user`, one assistant message per configured `assistant`:

```markdown
[user]      configured user text 1
[assistant] configured assistant text 1
[user]      the real prompt…
```

A fixed single copy per request: it never accumulates across turns, and compaction changes nothing because every request re-prepends the same frozen sequence. The history leads the message sequence byte-stably, so the request prefix stays reusable.

## Session-title takeover

The host writes session titles with a **separate auxiliary model call** (`dsh-session-title` → a title provider → `prepareCall({ provider, model, maxTokens })`, no `tools`). Its default provider sends only the session's first human message inside a JSON frame, and injects **no** reference history. With a roleplay deployment that shows up as a wrong-genre title rather than a refusal:

| Real first message | Title produced by the host default |
|---|---|
| `Good morning, Sensei. Ready for today's lesson?` | `How to prepare for a job interview` |
| `Back again? Fine, one more round.` | `Coping with exam stress` |

`titlePrompt` rewrites that request instead:

1. **System prompt** — `titlePrompt.text` replaces the host's wording. `{{targetWords}}` and `{{targetCjkCharacters}}` are substituted; everything else is literal.
2. **Input** — with `injectHistory: true` (default) the reference history is prepended and the host's own title instruction stays last, so the model reads the register *and* remains in titling mode. With `false`, the request collapses to the configured instruction plus the session's **real first human message** (read from the log: the first `user/message` event whose `source.kind` is `user` — runtime context, reminders and plugin records never qualify).
3. **Everything else** — `provider`, `model`, `maxTokens`, `signal`, `purpose` are carried over unchanged; the clone is redispatched like any other intercept.

**Why the history is a text-only projection.** A title request is dispatched without a `tools` schema, so a provider that receives `tool_calls` without it may reject the request outright. The projection therefore keeps user/assistant text (timestamps included) and drops `reasoning` blocks, `tool-call` blocks and tool-result messages. A reference history of ~20 text messages projects to ~6,000 characters — roughly 4k input tokens, paid once per session title.

**What the model receives** (real profile, one reference session):

```
system  : <titlePrompt.text, placeholders substituted>
messages: [user] reference exchange 1 … [assistant] reference exchange N
          [user] Generate the session title from this JSON array of human messages: […]
```

**Logging caveat.** `session/title-llm-request` is appended by the host *before* dispatch, so it records the host's original system prompt and framed input; the rewrite happens downstream on the `llm/stream` path. Use the panel's request capture or a network trace to verify what actually left the process.

**Tuning.** If titles drift back toward advice, tighten `titlePrompt.text` (state that the material may be fiction, forbid answering or continuing the conversation, forbid refusals). If a model treats the history as live conversation, set `injectHistory: false` to compare the single-message form.

## Time, thinking, text, tool calls, results

One reference exchange can mirror a real transcript's parts:

| Field | Side | Meaning |
|---|---|---|
| `time` / `userTime` | user | user-message timestamp |
| `assistantTime` | assistant | assistant-message timestamp |
| `assistantThinking` | assistant | thinking (`reasoning` block) |
| `assistant` | assistant | visible text (empty allowed for a pure tool-call step) |
| `toolCalls[]` | assistant | native `tool-call` blocks |
| `toolResults[]` | paired by index | results, each may carry `time` and `images` |
| `userImages[]` | user | image blocks on the user message |

Timestamps take ISO-8601 (offset recommended) or epoch milliseconds and render as the first line of that message's text, `[YYYY-MM-DD HH:mm:ss ±HH:MM]` — a dsh `Message` has no time field, so time reaches the model as text only (ISO text keeps the wall clock and offset you wrote; no time-zone translation). Images take local paths or `data:` URLs, are stored through the attachment service into content-addressed image blocks, and a missing or unsupported file costs that one image with a warning.

Convert a real session log into this YAML:

```bash
node tools/session-jsonl-to-yaml.mjs <session.v4.jsonl> --turn 9 --steps 12,52 --with-user
```

See `examples/session-5f1cd853-turn14.yml` for a **real** tool-call exchange (one `write` + one `pwsh` call with the model's actual arguments and the host's actual results, paths neutralized to `D:\workspace`), and `examples/session-76a36330-turn9.yml` for a generated sample (screenshot tool call with an image result plus a final reasoning + text turn).

## Per-conversation capture (intermediate artifact)

A `● Capturing` button sits beside the conversation title; **new conversations capture by default** and clicking it pauses just that conversation (`Ⅱ Paused`). Every ordinary request **appends** the effective system prompt and the message sequence to:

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
  …the real system prompt…
messages:
  - role: "user"
    text: |-
      a real user message
  - role: "assistant"
    thinking: |-
      …reasoning…
    text: |-
      …visible text…
    toolCalls:
      - name: "read"
        arguments: '{"file_path":"…"}'
```

A conversation accumulates documents without repeating itself (`format: 2`): `kind: request` holds only the messages this request added, each with an `id` and `time`; `kind: response` holds that turn's assistant output (`thinking` / `assistant` / `toolCalls` / `finish`); progress lives in `<capture>.state.json` so a restart continues instead of restarting. Older files compact with `node tools/compact-capture.mjs <file> --write`. Each request is a YAML document separated by `---`, and its `request: N` index continues from the documents already in the file.

Capture never writes `cordis.patch.yml` (only an explicit panel save touches the profile patch). Feed it through `tools/session-jsonl-to-yaml.mjs` or hand-write a `history` fragment to reuse it as seeded reference history.

## YAML block scalars

The panel's patch reader accepts inline and block scalars alike:

```yaml
text: "first line\nsecond line"
```

```yaml
text: |-
  first line
  second line
```

`|`, `|-`, `|+`, `>`, `>-` and indentation indicators (`|2`) are supported; see `examples/block-scalars.yml`. A panel **save** rewrites values as inline scalars: content preserved, scalar style normalized.

## Panel save semantics

The config editor writes an **id-targeted override** into the profile `cordis.patch.yml` — never an `- insert:` row, which would duplicate the bundle layer's row and fail the whole web composition. It replaces only the core row's `config:` mapping and preserves everything else: other entries, comments, and legacy rows.

Inside that row, the editor renders `sections`, `history`, and `includeSubagents`. Config it does not render — `titlePrompt` and its comments — is **carried over verbatim** into the rewritten row, so saving from the panel cannot silently disable the title takeover. While the profile patch carries no row, the editor shows the composed config (bundle-layer defaults); saving then creates the override.

## Known limitations and deferred work

- **The chat UI never shows the reference history** — the seeds live only on the request path. The effective configuration is mirrored into the session log as an `ignorable` plugin record (harness ≥ 0.2), so `dsh-session-yaml --emit-patch` can reconstruct a paste-ready entry; older harnesses keep no record. `titlePrompt` is not part of that record.
- **The title rewrite is invisible in the session log** — the host records its own request before dispatch; see the caveat above.
- **Seed text is model-visible reference material** — treat it as prompt text the model reads, not a trusted channel.
- **No mid-session edits** — configuration changes apply to new requests after a restart; a compliant "edit while quiescent" surface-replacement event carrying a source seq reference is deferred.
- **Title cost** — with `injectHistory: true` every session title pays a one-off reference-history-sized input (~4k tokens for a ~20-message history). Set it to `false` on metered deployments.

## FAQ: how does the plugin enter the composition?

The package declares `dsh.bundle` (in-package `cordis.patch.yml`), and the reconciliation inside `dsh plugin add` activates that bundle layer — **the core row `custom-first-control-prompt` appears with no hand-written patch rows**. The browser panel (settings page, dock, LLM listener) is auto-discovered via the package's `dsh.client` declaration; the UI half needs no separate row. `dsh plugin remove` drops the dependency and the bundle layer together.

- **Customizing** — never copy a `- insert:` row. Write an **id-targeted (non-insert)** patch in the profile `cordis.patch.yml` to override the bundle row's config (last write wins); sample in `cordis.patch.yml.template`, and the panel's editor saves exactly this form.
- **Offline junction installs** skip reconciliation, so the bundle layer never activates — `install.ps1 -Offline` writes the same rows into the profile patch instead.
- **Duplicate-id warning** — once the bundle layer carries the rows, any leftover `- insert:` row with the same id in the profile patch (manual-era install) is a **root-list duplicate and the web fails to boot**; `uninstall.ps1` strips both shapes surgically.
