var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __knownSymbol = (name2, symbol) => (symbol = Symbol[name2]) ? symbol : /* @__PURE__ */ Symbol.for("Symbol." + name2);
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __decoratorStart = (base) => [, , , __create(base?.[__knownSymbol("metadata")] ?? null)];
var __decoratorStrings = ["class", "method", "getter", "setter", "accessor", "field", "value", "get", "set"];
var __expectFn = (fn) => fn !== void 0 && typeof fn !== "function" ? __typeError("Function expected") : fn;
var __decoratorContext = (kind, name2, done, metadata, fns) => ({ kind: __decoratorStrings[kind], name: name2, metadata, addInitializer: (fn) => done._ ? __typeError("Already initialized") : fns.push(__expectFn(fn || null)) });
var __decoratorMetadata = (array, target) => __defNormalProp(target, __knownSymbol("metadata"), array[3]);
var __runInitializers = (array, flags, self, value) => {
  for (var i = 0, fns = array[flags >> 1], n = fns && fns.length; i < n; i++) flags & 1 ? fns[i].call(self) : value = fns[i].call(self, value);
  return value;
};
var __decorateElement = (array, flags, name2, decorators, target, extra) => {
  var fn, it, done, ctx, access, k = flags & 7, s = !!(flags & 8), p = !!(flags & 16);
  var j = k > 3 ? array.length + 1 : k ? s ? 1 : 2 : 0, key = __decoratorStrings[k + 5];
  var initializers = k > 3 && (array[j - 1] = []), extraInitializers = array[j] || (array[j] = []);
  var desc = k && (!p && !s && (target = target.prototype), k < 5 && (k > 3 || !p) && __getOwnPropDesc(k < 4 ? target : { get [name2]() {
    return __privateGet(this, extra);
  }, set [name2](x) {
    return __privateSet(this, extra, x);
  } }, name2));
  k ? p && k < 4 && __name(extra, (k > 2 ? "set " : k > 1 ? "get " : "") + name2) : __name(target, name2);
  for (var i = decorators.length - 1; i >= 0; i--) {
    ctx = __decoratorContext(k, name2, done = {}, array[3], extraInitializers);
    if (k) {
      ctx.static = s, ctx.private = p, access = ctx.access = { has: p ? (x) => __privateIn(target, x) : (x) => name2 in x };
      if (k ^ 3) access.get = p ? (x) => (k ^ 1 ? __privateGet : __privateMethod)(x, target, k ^ 4 ? extra : desc.get) : (x) => x[name2];
      if (k > 2) access.set = p ? (x, y) => __privateSet(x, target, y, k ^ 4 ? extra : desc.set) : (x, y) => x[name2] = y;
    }
    it = (0, decorators[i])(k ? k < 4 ? p ? extra : desc[key] : k > 4 ? void 0 : { get: desc.get, set: desc.set } : target, ctx), done._ = 1;
    if (k ^ 4 || it === void 0) __expectFn(it) && (k > 4 ? initializers.unshift(it) : k ? p ? extra = it : desc[key] = it : target = it);
    else if (typeof it !== "object" || it === null) __typeError("Object expected");
    else __expectFn(fn = it.get) && (desc.get = fn), __expectFn(fn = it.set) && (desc.set = fn), __expectFn(fn = it.init) && initializers.unshift(fn);
  }
  return k || __decoratorMetadata(array, target), desc && __defProp(target, name2, desc), p ? k ^ 4 ? extra : desc : target;
};
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateIn = (member, obj) => Object(obj) !== obj ? __typeError('Cannot use the "in" operator on this value') : member.has(obj);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);

// src/index.ts
import z from "@deepseek-ai/schemastery";
import * as dshSession from "@deepseek-ai/dsh-session";
import { readFile as readFile2 } from "node:fs/promises";
import { createUserMessage as createUserMessage2, freezeMessage } from "@deepseek-ai/dsh-llm";

// src/seed.ts
import {
  createToolResultMessage,
  createUserMessage,
  MessageId,
  ToolCallId
} from "@deepseek-ai/dsh-llm";
function deepFreeze(value) {
  const seen = /* @__PURE__ */ new WeakSet();
  const pending = [{ kind: "visit", node: value }];
  while (pending.length > 0) {
    const task = pending.pop();
    if (task === void 0) continue;
    if (task.kind === "property") {
      pending.push({ kind: "visit", node: task.source[task.key] });
      continue;
    }
    const node = task.node;
    if (node === null || typeof node !== "object") continue;
    if (node instanceof AbortSignal) continue;
    if (seen.has(node)) continue;
    seen.add(node);
    Object.freeze(node);
    const keys = Object.keys(node);
    for (let index = keys.length - 1; index >= 0; index--) {
      const key = keys[index];
      if (key === void 0) continue;
      pending.push({ kind: "property", source: node, key });
    }
  }
  return value;
}
var SEED_SOURCE = "custom-first-control-prompt";
var TRANSCRIPT_RESERVED_TAGS = [
  "<custom-history",
  "</custom-history>",
  "<exchange>",
  "</exchange>",
  "<user>",
  "</user>",
  "<assistant>",
  "</assistant>"
];
var SEED_TIME_PATTERN = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:?\d{2})?$/;
function pad2(value) {
  return String(value).padStart(2, "0");
}
function localOffset(date) {
  const minutes = -date.getTimezoneOffset();
  const sign = minutes < 0 ? "-" : "+";
  const absolute = Math.abs(minutes);
  return `${sign}${pad2(Math.floor(absolute / 60))}:${pad2(absolute % 60)}`;
}
function formatSeedTime(value) {
  if (value === void 0) return void 0;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return void 0;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return void 0;
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())} ${localOffset(date)}`;
  }
  const match = SEED_TIME_PATTERN.exec(value.trim());
  if (match === null) return void 0;
  const [, day, clock, seconds, rawOffset] = match;
  const offset = rawOffset === void 0 || rawOffset === "Z" ? "+00:00" : rawOffset.includes(":") ? rawOffset : `${rawOffset.slice(0, 3)}:${rawOffset.slice(3)}`;
  return `${day} ${clock}:${seconds ?? "00"} ${offset}`;
}
function stampSeedText(text, value) {
  const stamp = formatSeedTime(value);
  if (stamp === void 0) return text;
  return text.length > 0 ? `[${stamp}]
${text}` : `[${stamp}]`;
}
function seedImages(refs, resolve) {
  if (refs === void 0 || refs.length === 0 || resolve === void 0) return [];
  const blocks = [];
  for (const ref of refs) {
    const block = resolve(ref);
    if (block !== void 0) blocks.push(block);
  }
  return blocks;
}
function buildSeedMessages(pairs, resolveImage) {
  const messages = [];
  for (const [index, pair] of pairs.entries()) {
    const userText = stampSeedText(pair.user ?? "", pair.userTime ?? pair.time);
    const userImages = seedImages(pair.userImages, resolveImage);
    if (userText.length > 0 || userImages.length > 0) {
      messages.push(createUserMessage({
        content: [
          ...userText.length > 0 ? [{ type: "text", text: userText }] : [],
          ...userImages
        ],
        source: { kind: "user" }
      }));
    }
    const assistantContent = [];
    if (pair.assistantThinking !== void 0 && pair.assistantThinking.length > 0) {
      assistantContent.push({ type: "reasoning", text: pair.assistantThinking });
    }
    const assistantText = stampSeedText(pair.assistant, pair.assistantTime);
    if (assistantText.length > 0) {
      assistantContent.push({ type: "text", text: assistantText });
    }
    for (const call of pair.toolCalls ?? []) {
      assistantContent.push({
        type: "tool-call",
        id: ToolCallId(call.id),
        name: call.name,
        arguments: call.arguments
      });
    }
    messages.push({
      id: MessageId(`${SEED_SOURCE}-intercept-${index}`),
      role: "assistant",
      source: { kind: "plugin", plugin: SEED_SOURCE },
      content: assistantContent
    });
    for (const [callIndex, call] of (pair.toolCalls ?? []).entries()) {
      const result = pair.toolResults?.[callIndex];
      if (result === void 0) continue;
      messages.push(createToolResultMessage({
        callId: ToolCallId(call.id),
        content: [
          { type: "text", text: stampSeedText(result.content, result.time) },
          ...seedImages(result.images, resolveImage)
        ],
        isError: result.isError === true
      }));
    }
  }
  return deepFreeze(messages);
}

// src/panel.ts
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { Remote, TypertRemoteService } from "@deepseek-ai/dsh-typert-protocol";
var _injectionToggle_dec, _templateApply_dec, _templateDelete_dec, _templateSave_dec, _templateList_dec, _previewAssemble_dec, _uiSetDockVisible_dec, _requestsClear_dec, _captureSet_dec, _captureGet_dec, _requestsSetPaused_dec, _requestsList_dec, _configRawImport_dec, _configClear_dec, _configWrite_dec, _configRead_dec, _a, _init;
var _PanelService = class _PanelService extends (_a = TypertRemoteService, _configRead_dec = [Remote("config-read")], _configWrite_dec = [Remote("config-write")], _configClear_dec = [Remote("config-clear")], _configRawImport_dec = [Remote("config-raw-import")], _requestsList_dec = [Remote("requests-list")], _requestsSetPaused_dec = [Remote("requests-set-paused")], _captureGet_dec = [Remote("capture-get")], _captureSet_dec = [Remote("capture-set")], _requestsClear_dec = [Remote("requests-clear")], _uiSetDockVisible_dec = [Remote("ui-set-dock-visible")], _previewAssemble_dec = [Remote("preview-assemble")], _templateList_dec = [Remote("template-list")], _templateSave_dec = [Remote("template-save")], _templateDelete_dec = [Remote("template-delete")], _templateApply_dec = [Remote("template-apply")], _injectionToggle_dec = [Remote("injection-toggle")], _a) {
  constructor(ctx, effective) {
    super(ctx, "custom-first-control-prompt-panel");
    __runInitializers(_init, 5, this);
    __publicField(this, "ring", []);
    __publicField(this, "seq", 0);
    __publicField(this, "paused", true);
    __publicField(this, "dockVisible", true);
    /** Hot injection toggle; when false the llm/stream listener passes through. */
    __publicField(this, "injectionEnabled", true);
    /** Name of the last applied template; empty when none. */
    __publicField(this, "activeTemplate", "");
    /** Composed plugin config snapshot, shown when the profile patch has no row. */
    __publicField(this, "effective");
    /**
     * Per-session capture switch, keyed by session id. Absent means "capturing":
     * a new conversation starts capturing, and pausing only affects that one.
     */
    __publicField(this, "captureEnabled", /* @__PURE__ */ new Map());
    /** Last capture written per session, for the header button's tooltip/state. */
    __publicField(this, "captureWritten", /* @__PURE__ */ new Map());
    /** Next capture document index per session; derived from the file on first capture. */
    __publicField(this, "captureIndex", /* @__PURE__ */ new Map());
    /** Incremental capture progress per session. */
    __publicField(this, "captureState", /* @__PURE__ */ new Map());
    // ---- response capture (the other half of the transcript) ----
    /** Buffered assistant output for one streamed response, keyed by block index. */
    __publicField(this, "responseBlocks", /* @__PURE__ */ new Map());
    this.effective = effective;
    ctx.on("llm/stream", (options, next) => {
      const stream = next();
      if (!this.paused) this.capture(options);
      return stream;
    });
  }
  // ---- capture ----
  capture(options) {
    try {
      const record = options;
      const entry = {
        id: ++this.seq,
        time: Date.now(),
        model: typeof record["model"] === "string" ? record["model"] : "",
        provider: typeof record["provider"] === "string" ? record["provider"] : "",
        system: typeof record["system"] === "string" ? record["system"] : "",
        purpose: typeof record["purpose"] === "string" ? record["purpose"] : "",
        messages: []
      };
      const msgs = Array.isArray(record["messages"]) ? record["messages"] : [];
      entry.messages = msgs.map((msg) => {
        let text = "";
        const m = typeof msg === "object" && msg !== null ? msg : void 0;
        if (typeof m?.["content"] === "string") text = m["content"];
        else if (Array.isArray(m?.["content"])) {
          text = m["content"].map((block) => {
            if (typeof block === "string") return block;
            const b = typeof block === "object" && block !== null ? block : void 0;
            return b?.["type"] === "text" && typeof b["text"] === "string" ? b["text"] : "";
          }).join("");
        }
        return { role: typeof m?.["role"] === "string" ? m["role"] : "unknown", text };
      });
      this.ring.push(entry);
      if (this.ring.length > 30) this.ring.shift();
    } catch (error) {
      this.ctx.logger?.warn("custom-first-control-prompt panel request capture failed: %s", String(error));
    }
  }
  // ---- per-session capture files (the intermediate artifact) ----
  /** Directory holding one capture file per conversation, beside the profile patch. */
  async captureDir() {
    const patch = await this.patchPath();
    if (patch === null) return null;
    const cut = patch.lastIndexOf("/");
    return cut > 0 ? `${patch.slice(0, cut)}/cfcp-captures` : null;
  }
  captureView(sessionId) {
    const written = this.captureWritten.get(sessionId);
    return {
      enabled: this.captureEnabled.get(sessionId) !== false,
      path: written?.path ?? "",
      updatedAt: written?.updatedAt ?? 0,
      messages: written?.messages ?? 0,
      requests: written?.requests ?? 0,
      error: ""
    };
  }
  /**
   * Write the new part of one conversation's request into its own capture file.
   *
   * The file is the intermediate artifact between a live conversation and a
   * reference-history patch: the effective prompt plus the ordered message
   * sequence, never a write into the profile patch. Documents are appended, and
   * only messages the file does not hold yet are written — the shared prefix of
   * consecutive requests would otherwise repeat the whole conversation in every
   * document. Each message carries the id it has in the session and the time it
   * was first observed.
   * @param sessionId - the session the request belongs to.
   * @param options - the request as the model will see it (seed-injected).
   * @returns completion after the file is written, or when capture is paused.
   */
  async captureRequest(sessionId, options) {
    if (this.captureEnabled.get(sessionId) === false) return;
    const dir = await this.captureDir();
    if (dir === null) return;
    try {
      const record = options;
      const messages = Array.isArray(record["messages"]) ? record["messages"] : [];
      const path = `${dir}/${sessionId}.yml`;
      const state = await this.readCaptureState(sessionId, path);
      const request = state.nextRequest + 1;
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const systemText = messages.filter((msg) => msg?.["role"] === "system").map((msg) => _PanelService.messageText(msg)).join("\n\n");
      const systemSha = _PanelService.sha256(systemText);
      const prefixHolds = state.capturedCount > 0 && state.capturedCount <= messages.length && (state.lastMessageId === "" || _PanelService.messageId(messages[state.capturedCount - 1]) === state.lastMessageId);
      const fresh = state.capturedCount === 0 || prefixHolds ? messages.slice(state.capturedCount) : messages;
      const rewritten = state.capturedCount > 0 && !prefixHolds;
      const lines = [
        "format: 2",
        "kind: request",
        `request: ${request}`,
        `sessionId: ${JSON.stringify(sessionId)}`,
        `time: ${JSON.stringify(now)}`,
        `previousMessages: ${rewritten ? 0 : state.capturedCount}`,
        `totalMessages: ${messages.length}`,
        `model: ${JSON.stringify(typeof record["model"] === "string" ? record["model"] : "")}`,
        `provider: ${JSON.stringify(typeof record["provider"] === "string" ? record["provider"] : "")}`,
        `purpose: ${JSON.stringify(typeof record["purpose"] === "string" ? record["purpose"] : "")}`,
        `systemSha256: ${JSON.stringify(systemSha)}`
      ];
      if (rewritten) lines.push("rewritten: true");
      if (systemSha !== state.systemSha256) {
        lines.push("system: |-");
        for (const line of systemText.split("\n")) lines.push(`  ${line}`);
      }
      if (fresh.length === 0) {
        lines.push("newMessages: []");
      } else {
        lines.push("newMessages:");
        for (const msg of fresh) {
          const m = typeof msg === "object" && msg !== null ? msg : {};
          const content = Array.isArray(m["content"]) ? m["content"] : [];
          const role = typeof m["role"] === "string" ? m["role"] : "unknown";
          const text = _PanelService.messageText(msg);
          const thinking = content.filter((block) => block?.["type"] === "reasoning").map((block) => String(block["text"] ?? "")).join("\n");
          const calls = content.filter((block) => block?.["type"] === "tool-call");
          const images = content.filter((block) => block?.["type"] === "image").length;
          lines.push(`  - id: ${JSON.stringify(_PanelService.messageId(msg))}`);
          lines.push(`    role: ${JSON.stringify(role)}`);
          lines.push(`    time: ${JSON.stringify(now)}`);
          if (role === "assistant" && state.assistantSha256.length > 0 && _PanelService.sha256(text) === state.assistantSha256) {
            lines.push("    sameAsResponse: true");
            continue;
          }
          if (thinking.length > 0) {
            lines.push("    thinking: |-");
            for (const line of thinking.split("\n")) lines.push(`      ${line}`);
          }
          if (text.length > 0) {
            lines.push("    text: |-");
            for (const line of text.split("\n")) lines.push(`      ${line}`);
          }
          if (calls.length > 0) {
            lines.push("    toolCalls:");
            for (const call of calls) {
              const c = call;
              lines.push(`      - name: ${JSON.stringify(String(c["name"] ?? ""))}`);
              lines.push(`        arguments: ${JSON.stringify(String(c["arguments"] ?? ""))}`);
            }
          }
          if (images > 0) lines.push(`    images: ${images}`);
        }
      }
      await mkdir(dir, { recursive: true });
      await appendFile(path, `${["---", ...lines].join("\n")}
`, "utf8");
      const last = messages.length > 0 ? _PanelService.messageId(messages[messages.length - 1]) : "";
      await this.writeCaptureState(sessionId, path, {
        nextRequest: request,
        capturedCount: messages.length,
        lastMessageId: last,
        systemSha256: systemSha,
        assistantSha256: state.assistantSha256
      });
      this.captureIndex.set(sessionId, request);
      this.captureWritten.set(sessionId, { path, updatedAt: Date.now(), messages: messages.length, requests: request });
    } catch (error) {
      this.ctx.logger?.warn(
        "custom-first-control-prompt could not write the capture file: %s",
        error instanceof Error ? error.message : String(error)
      );
    }
  }
  /**
   * Read the incremental progress of one conversation, persisted beside its file
   * so a restart continues the sequence instead of re-dumping the history.
   * @param sessionId - the session the capture belongs to.
   * @param path - the capture file; the state lives at `<path>.state.json`.
   * @returns the stored state, or a fresh one.
   */
  async readCaptureState(sessionId, path) {
    const memory = this.captureState.get(sessionId);
    if (memory !== void 0) return memory;
    try {
      const parsed = JSON.parse(await readFile(`${path}.state.json`, "utf8"));
      const restored = {
        nextRequest: typeof parsed.nextRequest === "number" ? parsed.nextRequest : 0,
        capturedCount: typeof parsed.capturedCount === "number" ? parsed.capturedCount : 0,
        lastMessageId: typeof parsed.lastMessageId === "string" ? parsed.lastMessageId : "",
        systemSha256: typeof parsed.systemSha256 === "string" ? parsed.systemSha256 : "",
        assistantSha256: typeof parsed.assistantSha256 === "string" ? parsed.assistantSha256 : ""
      };
      this.captureState.set(sessionId, restored);
      return restored;
    } catch {
      const fresh = { nextRequest: 0, capturedCount: 0, lastMessageId: "", systemSha256: "", assistantSha256: "" };
      this.captureState.set(sessionId, fresh);
      return fresh;
    }
  }
  /** Persist one conversation's capture progress. */
  async writeCaptureState(sessionId, path, state) {
    this.captureState.set(sessionId, state);
    try {
      await writeFile(`${path}.state.json`, `${JSON.stringify(state, null, 2)}
`, "utf8");
    } catch (error) {
      this.ctx.logger?.warn(
        "custom-first-control-prompt could not persist the capture state: %s",
        error instanceof Error ? error.message : String(error)
      );
    }
  }
  /** sha256 of a string, for prompt/response de-duplication. */
  static sha256(value) {
    return createHash("sha256").update(value, "utf8").digest("hex");
  }
  /** The session message id, when the message carries one. */
  static messageId(msg) {
    const m = typeof msg === "object" && msg !== null ? msg : {};
    const id = m["id"];
    return typeof id === "string" ? id : "";
  }
  /**
   * Next document index for one conversation, derived by counting the
   * already-appended documents on the first capture after a restart.
   * @param sessionId - the session the capture belongs to.
   * @param path - the capture file.
   * @returns the 1-based index of the document about to be appended.
   */
  async nextCaptureIndex(sessionId, path) {
    const cached = this.captureIndex.get(sessionId);
    if (cached !== void 0) return cached + 1;
    let existing = 0;
    try {
      const raw = await readFile(path, "utf8");
      existing = raw.split("\n").filter((line) => line.trim() === "---").length;
    } catch {
      existing = 0;
    }
    return existing + 1;
  }
  static messageText(msg) {
    const m = typeof msg === "object" && msg !== null ? msg : void 0;
    if (typeof m?.["content"] === "string") return m["content"];
    if (!Array.isArray(m?.["content"])) return "";
    return m["content"].map((block) => {
      if (typeof block === "string") return block;
      const b = typeof block === "object" && block !== null ? block : void 0;
      return b?.["type"] === "text" && typeof b["text"] === "string" ? b["text"] : "";
    }).join("");
  }
  responseSlot(index, kind) {
    const existing = this.responseBlocks.get(index);
    if (existing !== void 0 && existing.kind === kind) return existing;
    const created = { kind, text: "", id: "", name: "", arguments: "" };
    this.responseBlocks.set(index, created);
    return created;
  }
  /**
   * Watch one streamed response and append it to the same capture file.
   *
   * A request-path capture can only ever hold the conversation up to that
   * request, so the assistant's answer to it would never appear. Tapping the
   * stream adds the missing half: each chunk is passed through untouched and,
   * when the stream settles abort or not, one `kind: response` document is
   * appended next to the request it answers.
   * @param sessionId - the session the response belongs to.
   * @param stream - the provider stream to observe.
   * @returns the same chunks, unchanged.
   */
  async *tapResponse(sessionId, stream) {
    if (this.captureEnabled.get(sessionId) === false) {
      yield* stream;
      return;
    }
    this.responseBlocks = /* @__PURE__ */ new Map();
    let finish = "";
    let complete = false;
    try {
      for await (const chunk of stream) {
        this.collectResponseChunk(chunk, (value) => {
          finish = value;
        });
        yield chunk;
      }
      complete = true;
    } finally {
      try {
        await this.appendResponse(sessionId, finish, complete);
      } catch (error) {
        this.ctx.logger?.warn(
          "custom-first-control-prompt could not append the response capture: %s",
          error instanceof Error ? error.message : String(error)
        );
      }
    }
  }
  /** Fold one stream chunk into the response buffer. */
  collectResponseChunk(chunk, onFinish) {
    const c = typeof chunk === "object" && chunk !== null ? chunk : void 0;
    if (c === void 0) return;
    const type = typeof c["type"] === "string" ? c["type"] : "";
    const index = typeof c["index"] === "number" ? c["index"] : 0;
    if (type === "text-delta") {
      this.responseSlot(index, "text").text += String(c["text"] ?? "");
    } else if (type === "reasoning-delta") {
      this.responseSlot(index, "reasoning").text += String(c["text"] ?? "");
    } else if (type === "tool-call-delta") {
      const slot = this.responseSlot(index, "tool-call");
      if (typeof c["id"] === "string" && c["id"].length > 0) slot.id = c["id"];
      if (typeof c["name"] === "string" && c["name"].length > 0) slot.name = c["name"];
      slot.arguments += String(c["argumentsDelta"] ?? "");
    } else if (type === "block-end") {
      const block = typeof c["block"] === "object" && c["block"] !== null ? c["block"] : void 0;
      if (block !== void 0 && block["type"] === "text") {
        const slot = this.responseSlot(index, "text");
        if (typeof block["text"] === "string" && block["text"].length > 0) slot.text = block["text"];
      } else if (block !== void 0 && block["type"] === "reasoning") {
        const slot = this.responseSlot(index, "reasoning");
        if (typeof block["text"] === "string" && block["text"].length > 0) slot.text = block["text"];
      } else if (block !== void 0 && block["type"] === "tool-call") {
        const slot = this.responseSlot(index, "tool-call");
        if (typeof block["id"] === "string") slot.id = block["id"];
        if (typeof block["name"] === "string") slot.name = block["name"];
        if (typeof block["arguments"] === "string") slot.arguments = block["arguments"];
      }
    } else if (type === "finish") {
      const reason = c["reason"];
      if (typeof reason === "object" && reason !== null && typeof reason["kind"] === "string") {
        onFinish(String(reason["kind"]));
      } else if (typeof reason === "string") {
        onFinish(reason);
      }
    }
  }
  /** Append the buffered assistant message as one `kind: response` document. */
  async appendResponse(sessionId, finish, complete) {
    if (this.captureEnabled.get(sessionId) === false) return;
    const slots = [...this.responseBlocks.values()].filter((slot) => slot.text.length > 0 || slot.name.length > 0);
    if (slots.length === 0) return;
    const dir = await this.captureDir();
    if (dir === null) return;
    const path = `${dir}/${sessionId}.yml`;
    const request = this.captureWritten.get(sessionId)?.requests ?? 0;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const assistantText = slots.filter((slot) => slot.kind === "text").map((slot) => slot.text).join("");
    const lines = [
      "format: 2",
      "kind: response",
      `sessionId: ${JSON.stringify(sessionId)}`,
      `request: ${request}`,
      `time: ${JSON.stringify(now)}`,
      `finish: ${JSON.stringify(finish)}`,
      `complete: ${complete ? "true" : "false"}`,
      `assistantSha256: ${JSON.stringify(_PanelService.sha256(assistantText))}`
    ];
    const thinking = slots.filter((slot) => slot.kind === "reasoning").map((slot) => slot.text).join("\n");
    const text = slots.filter((slot) => slot.kind === "text").map((slot) => slot.text).join("");
    const calls = slots.filter((slot) => slot.kind === "tool-call");
    if (thinking.length > 0) {
      lines.push("thinking: |-");
      for (const line of thinking.split("\n")) lines.push(`  ${line}`);
    }
    lines.push("assistant: |-");
    for (const line of text.split("\n")) lines.push(`  ${line}`);
    if (calls.length > 0) {
      lines.push("toolCalls:");
      for (const call of calls) {
        lines.push(`  - name: ${JSON.stringify(call.name)}`);
        lines.push(`    arguments: ${JSON.stringify(call.arguments)}`);
      }
    }
    await mkdir(dir, { recursive: true });
    await appendFile(path, `${["---", ...lines].join("\n")}
`, "utf8");
    const state = await this.readCaptureState(sessionId, path);
    await this.writeCaptureState(sessionId, path, { ...state, assistantSha256: _PanelService.sha256(assistantText) });
    const written = this.captureWritten.get(sessionId);
    if (written !== void 0) this.captureWritten.set(sessionId, { ...written, updatedAt: Date.now() });
  }
  // ---- patch file plumbing ----
  async patchPath() {
    const profileContext = this.ctx.get("profileContext");
    if (profileContext !== void 0 && typeof profileContext.patchPath === "string" && profileContext.patchPath.length > 0) {
      return profileContext.patchPath.replace(/\\/g, "/");
    }
    const settings = this.ctx.get("settings");
    if (settings !== void 0) {
      try {
        const doc = await settings.prepareDocument();
        if (typeof doc === "string" && doc.length > 0) {
          const norm = doc.replace(/\\/g, "/");
          if (/\/cordis\.patch\.ya?ml$/i.test(norm)) return norm;
          const i = norm.lastIndexOf("/");
          if (i > 0) return `${norm.slice(0, i)}/profiles/web/cordis.patch.yml`;
        }
      } catch {
      }
    }
    return null;
  }
  writePolicy() {
    const policy = this.ctx.get("sandboxPolicy");
    try {
      return policy?.resolve({ mode: "danger-full-access" });
    } catch {
      return void 0;
    }
  }
  static yamlUnquote(value) {
    let s = value.trim();
    if (s.length >= 2 && s[0] === '"' && s[s.length - 1] === '"') s = s.slice(1, -1);
    else if (s.length >= 2 && s[0] === "'" && s[s.length - 1] === "'") s = s.slice(1, -1);
    return s.replace(/\\\\/g, "\0").replace(/\\n/g, "\n").replace(/\\"/g, '"').replace(/\u0000/g, "\\");
  }
  static yamlScalar(value) {
    return `"${String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, "\\n")}"`;
  }
  /** Render a list of image references as a YAML flow sequence of scalars. */
  static yamlList(values) {
    return `[${values.map((value) => _PanelService.yamlScalar(value)).join(", ")}]`;
  }
  /** Parse a YAML flow sequence of scalars (`["a", "b"]`); a bare scalar yields one entry. */
  static parseInlineList(value) {
    const raw = value.trim();
    const out = [];
    if (raw.length === 0) return out;
    if (!(raw.startsWith("[") && raw.endsWith("]"))) {
      const single = _PanelService.yamlUnquote(raw);
      return single.length > 0 ? [single] : out;
    }
    const inner = raw.slice(1, -1);
    let current = "";
    let quoted = false;
    for (let i = 0; i < inner.length; i++) {
      const ch = inner[i];
      if (ch === "\\" && quoted && i + 1 < inner.length) {
        current += ch + inner[i + 1];
        i += 1;
        continue;
      }
      if (ch === '"') {
        quoted = !quoted;
        current += ch;
        continue;
      }
      if (ch === "," && !quoted) {
        const entry = _PanelService.yamlUnquote(current);
        if (entry.length > 0) out.push(entry);
        current = "";
        continue;
      }
      current += ch;
    }
    const last = _PanelService.yamlUnquote(current);
    if (last.length > 0) out.push(last);
    return out;
  }
  /**
   * Expand YAML block scalars into inline scalars.
   *
   * The panel's patch reader is a line scanner over known fields, so a value
   * written as a block scalar (`|-`, `|+`, `>`, with optional indentation
   * indicators) would otherwise be read as the literal header text and its body
   * lines dropped. Rewriting each block into the quoted single-line form the
   * scanner already understands keeps one parser for both syntaxes.
   * @param raw - patch file text.
   * @returns the same text with every block scalar folded into a quoted scalar.
   */
  static expandBlockScalars(raw) {
    const lines = raw.split(/\r?\n/);
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i] ?? "";
      const match = /^(\s*(?:-\s+)?[A-Za-z0-9_.-]+\s*:\s*)([|>])([+-]?)([1-9])?\s*$/.exec(line);
      if (match === null) {
        out.push(line);
        continue;
      }
      const style = match[2] === ">" ? "folded" : "literal";
      const chomp = match[3] ?? "";
      const explicit = match[4] === void 0 ? void 0 : Number(match[4]);
      const block = _PanelService.readBlockScalar(lines, i, style, chomp, explicit);
      out.push(`${match[1]}${_PanelService.yamlScalar(block.text)}`);
      i = block.next - 1;
    }
    return out.join("\n");
  }
  /**
   * Read one block-scalar body starting at its header line.
   * @param lines - patch file lines.
   * @param headerIndex - index of the `key: |-` line.
   * @param style - literal (`|`) or folded (`>`).
   * @param chomp - chomping indicator: '', '-' (strip), '+' (keep).
   * @param explicitIndent - an explicit indentation indicator, when given.
   * @returns the scalar text and the index of the first line after the block.
   */
  static readBlockScalar(lines, headerIndex, style, chomp, explicitIndent) {
    const body = [];
    let indent = explicitIndent;
    let i = headerIndex + 1;
    for (; i < lines.length; i++) {
      const line = lines[i] ?? "";
      if (line.trim() === "") {
        body.push("");
        continue;
      }
      const leading = line.length - line.trimStart().length;
      if (indent === void 0) {
        if (leading === 0) break;
        indent = leading;
      } else if (leading < indent) {
        break;
      }
      body.push(line.slice(indent));
    }
    let trailing = 0;
    while (body.length > 0 && body[body.length - 1] === "") {
      body.pop();
      trailing += 1;
    }
    const text = style === "folded" ? _PanelService.foldBlock(body) : body.join("\n");
    if (text.length === 0) return { text: "", next: i };
    if (chomp === "-") return { text, next: i };
    if (chomp === "+") return { text: text + "\n".repeat(trailing + 1), next: i };
    return { text: `${text}
`, next: i };
  }
  /** Fold block lines the way a `>` scalar does: newlines become spaces, blank lines become newlines. */
  static foldBlock(body) {
    let out = "";
    let pendingBreak = false;
    for (const line of body) {
      if (line === "") {
        pendingBreak = true;
        out += "\n";
        continue;
      }
      if (out.length > 0 && !out.endsWith("\n")) out += " ";
      out += line;
      pendingBreak = false;
    }
    return out;
  }
  static parseBlock(rawInput) {
    const raw = _PanelService.expandBlockScalars(rawInput);
    const out = { found: false, sections: [], history: [], includeSubagents: false };
    if (raw.indexOf("custom-first-control-prompt") < 0) return out;
    out.found = true;
    let zone = "";
    let cur = null;
    let sub = "";
    let curCall = null;
    let curResult = null;
    for (const line of raw.split(/\r?\n/)) {
      const t = line.trim();
      if (t.indexOf("sections:") === 0) {
        zone = "sections";
        cur = null;
        continue;
      }
      if (t.indexOf("history:") === 0) {
        zone = "history";
        cur = null;
        continue;
      }
      if (t.indexOf("includeSubagents:") === 0) {
        zone = "";
        cur = null;
      }
      if (zone === "sections") {
        if (t.indexOf("- name:") === 0) {
          cur = { name: _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1)), order: 0, text: "", enabled: true };
          out.sections.push(cur);
        } else if (cur !== null && "name" in cur && t.indexOf("order:") === 0) {
          cur.order = Number(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && "name" in cur && t.indexOf("text:") === 0) {
          cur.text = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        }
      } else if (zone === "history") {
        const startsPair = t.indexOf("- time:") === 0 || t.indexOf("- user:") === 0 || t.indexOf("- userImages:") === 0 || t.indexOf("- assistant:") === 0 || t.indexOf("- assistantTime:") === 0 || t.indexOf("- assistantThinking:") === 0;
        if (startsPair) {
          cur = { assistant: "" };
          out.history.push(cur);
          sub = "";
          curCall = null;
          curResult = null;
        }
        if (cur !== null && t.indexOf("- time:") === 0) {
          cur.time = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && t.indexOf("- user:") === 0) {
          cur.user = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && t.indexOf("- userImages:") === 0) {
          cur.userImages = _PanelService.parseInlineList(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && "assistant" in cur && t.indexOf("user:") === 0 && !t.startsWith("-")) {
          cur.user = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && "assistant" in cur && sub === "" && t.indexOf("time:") === 0) {
          cur.time = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && "assistant" in cur && t.indexOf("userTime:") === 0) {
          cur.userTime = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && "assistant" in cur && t.indexOf("userImages:") === 0) {
          cur.userImages = _PanelService.parseInlineList(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && "assistant" in cur && t.indexOf("assistantTime:") === 0) {
          cur.assistantTime = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && "assistant" in cur && t.indexOf("- assistantTime:") === 0) {
          cur.assistantTime = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && "assistant" in cur && t.indexOf("assistantThinking:") === 0) {
          cur.assistantThinking = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && "assistant" in cur && t.indexOf("- assistantThinking:") === 0) {
          cur.assistantThinking = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && "assistant" in cur && t.indexOf("- assistant:") === 0) {
          cur.assistant = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && "assistant" in cur && t.indexOf("assistant:") === 0) {
          cur.assistant = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && "assistant" in cur && t.indexOf("toolCalls:") === 0) {
          cur.toolCalls = [];
          sub = "calls";
          curCall = null;
        } else if (cur !== null && "assistant" in cur && t.indexOf("toolResults:") === 0) {
          cur.toolResults = [];
          sub = "results";
          curResult = null;
        } else if (cur !== null && sub === "calls" && t.indexOf("- id:") === 0) {
          curCall = { id: _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1)), name: "", arguments: "" };
          cur.toolCalls.push(curCall);
        } else if (cur !== null && sub === "calls" && curCall !== null && t.indexOf("name:") === 0) {
          curCall.name = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && sub === "calls" && curCall !== null && t.indexOf("arguments:") === 0) {
          curCall.arguments = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && sub === "results" && t.indexOf("- content:") === 0) {
          curResult = { content: _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1)), isError: false };
          cur.toolResults.push(curResult);
        } else if (cur !== null && sub === "results" && curResult !== null && t.indexOf("time:") === 0) {
          curResult.time = _PanelService.yamlUnquote(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && sub === "results" && curResult !== null && t.indexOf("images:") === 0) {
          curResult.images = _PanelService.parseInlineList(t.slice(t.indexOf(":") + 1));
        } else if (cur !== null && sub === "results" && curResult !== null && t.indexOf("isError:") === 0) {
          curResult.isError = t.slice(t.indexOf(":") + 1).trim() === "true";
        }
      } else if (zone === "") {
        const m = t.match(/^includeSubagents:\s*(true|false)/);
        if (m) out.includeSubagents = m[1] === "true";
      }
    }
    return out;
  }
  /**
   * Render one history pair as YAML, including forged tool calls.
   *
   * Extracted so the two indent variants (core row / profile override) cannot
   * drift apart: they differ only in the leading blank string.
   *
   * @param p - the pair to render.
   * @param itemIndent - indent of the `- user:` item line.
   * @param fieldIndent - indent of the `assistant:` / `toolCalls:` lines.
   * @returns the rendered block, one pair.
   */
  static pairBlock(p, itemIndent, fieldIndent) {
    const userText = typeof p.user === "string" ? p.user : "";
    const stamp = p.userTime ?? p.time;
    let block = `${itemIndent}- `;
    if (stamp !== void 0 && String(stamp).length > 0) {
      block += `time: ${_PanelService.yamlScalar(String(stamp))}
${fieldIndent}user: ${_PanelService.yamlScalar(userText)}`;
    } else {
      block += `user: ${_PanelService.yamlScalar(userText)}`;
    }
    if (p.userImages !== void 0 && p.userImages.length > 0) {
      block += `
${fieldIndent}userImages: ${_PanelService.yamlList(p.userImages)}`;
    }
    if (p.assistantTime !== void 0 && String(p.assistantTime).length > 0) {
      block += `
${fieldIndent}assistantTime: ${_PanelService.yamlScalar(String(p.assistantTime))}`;
    }
    block += `
${fieldIndent}assistant: ${_PanelService.yamlScalar(p.assistant)}`;
    if (p.assistantThinking !== void 0 && p.assistantThinking.length > 0) {
      block += `
${fieldIndent}assistantThinking: ${_PanelService.yamlScalar(p.assistantThinking)}`;
    }
    const calls = p.toolCalls ?? [];
    const results = p.toolResults ?? [];
    if (calls.length > 0) {
      const callItemIndent = `${fieldIndent}  `;
      const callFieldIndent = `${callItemIndent}  `;
      block += `
${fieldIndent}toolCalls:`;
      for (const c of calls) {
        block += `
${callItemIndent}- id: ${_PanelService.yamlScalar(c.id)}
${callFieldIndent}name: ${_PanelService.yamlScalar(c.name)}
${callFieldIndent}arguments: ${_PanelService.yamlScalar(c.arguments)}`;
      }
      const pairs = Math.min(calls.length, results.length);
      if (pairs > 0) {
        block += `
${fieldIndent}toolResults:`;
        for (let i = 0; i < pairs; i++) {
          const result = results[i];
          block += `
${callItemIndent}- content: ${_PanelService.yamlScalar(result.content)}
${callFieldIndent}isError: ${result.isError === true ? "true" : "false"}`;
          if (result.time !== void 0 && String(result.time).length > 0) {
            block += `
${callFieldIndent}time: ${_PanelService.yamlScalar(String(result.time))}`;
          }
          if (result.images !== void 0 && result.images.length > 0) {
            block += `
${callFieldIndent}images: ${_PanelService.yamlList(result.images)}`;
          }
        }
      }
    }
    return block;
  }
  /** Render just the core `custom-first-control-prompt` loader row (4-space indent block). */
  static coreBlock(config) {
    const sections = Array.isArray(config?.sections) ? config.sections : [];
    const history = Array.isArray(config?.history) ? config.history : [];
    const includeSubagents = config?.includeSubagents === true;
    const secBlock = sections.length > 0 ? sections.map((s) => `          - name: ${_PanelService.yamlScalar(s.name)}
            order: ${Number(s.order) || 0}
            text: ${_PanelService.yamlScalar(s.text)}`).join("\n") : "";
    const hisBlock = history.length > 0 ? history.map((p) => _PanelService.pairBlock(p, "          ", "            ")).join("\n") : "";
    return "    - id: custom-first-control-prompt\n      name: '@wm-coders/dsh-custom-first-control-prompt'\n      config:\n" + (sections.length > 0 ? `        sections:
${secBlock}
` : "        sections: []\n") + (history.length > 0 ? `        history:
${hisBlock}
` : "        history: []\n") + `        includeSubagents: ${includeSubagents ? "true" : "false"}
`;
  }
  /**
   * Render the targeted (id-keyed, non-insert) profile-layer override for the
   * core row. The bundle layer (this package's `dsh.bundle` patch) inserts the
   * loader rows; a profile-layer `- insert:` of the same id would duplicate it
   * and fail the whole composition, so the panel always writes overrides.
   */
  static coreOverrideBlock(config) {
    const sections = Array.isArray(config?.sections) ? config.sections : [];
    const history = Array.isArray(config?.history) ? config.history : [];
    const includeSubagents = config?.includeSubagents === true;
    const secBlock = sections.length > 0 ? sections.map((s) => `    - name: ${_PanelService.yamlScalar(s.name)}
      order: ${Number(s.order) || 0}
      text: ${_PanelService.yamlScalar(s.text)}`).join("\n") : "";
    const hisBlock = history.length > 0 ? history.map((p) => _PanelService.pairBlock(p, "    ", "      ")).join("\n") : "";
    return "- id: custom-first-control-prompt\n  config:\n" + (sections.length > 0 ? `    sections:
${secBlock}
` : "    sections: []\n") + (history.length > 0 ? `    history:
${hisBlock}
` : "    history: []\n") + `    includeSubagents: ${includeSubagents ? "true" : "false"}
`;
  }
  /**
   * Collect the config sub-blocks this editor does not render (currently
   * `titlePrompt`, plus any comment lines trailing them) so a panel save does
   * not silently delete configuration it cannot display.
   *
   * The profile override replaces the whole `config:` mapping, so re-emitting
   * only `sections` / `history` / `includeSubagents` would drop `titlePrompt`
   * the moment the operator touched any field in the editor — the title
   * takeover would then quietly stop. Lines are returned verbatim, keeping the
   * indentation they had inside the existing row.
   * @param block - the existing core row's lines, from its `- id:` line to the next sibling entry.
   * @returns the preserved lines, in file order.
   */
  static preserveUnknownConfig(block) {
    const out = [];
    let keyIndent = -1;
    let skip = false;
    for (const line of block) {
      const trimmed = line.trim();
      const indent = (line.match(/^\s*/)?.[0] ?? "").length;
      if (keyIndent === -1) {
        if (trimmed === "config:") keyIndent = indent + 2;
        continue;
      }
      if (trimmed === "" || trimmed.startsWith("#")) {
        if (!skip) out.push(line);
        continue;
      }
      if (indent < keyIndent) continue;
      const key = /^([A-Za-z_][\w-]*)\s*:/.exec(trimmed)?.[1];
      if (indent === keyIndent && key !== void 0) {
        skip = _PanelService.KNOWN_CONFIG_KEYS.has(key);
        if (!skip) out.push(line);
        continue;
      }
      if (!skip) out.push(line);
    }
    return out;
  }
  /** Splice preserved config lines back into a rendered row, ahead of `includeSubagents`. */
  static insertPreservedConfig(core, preserved) {
    if (preserved.length === 0) return core;
    const lines = core.split("\n");
    let at = -1;
    for (let i = lines.length - 1; i >= 0; i--) {
      if (lines[i].trim().startsWith("includeSubagents:")) {
        at = i;
        break;
      }
    }
    if (at === -1) return [...lines, ...preserved].join("\n");
    return [...lines.slice(0, at), ...preserved, ...lines.slice(at)].join("\n");
  }
  static buildPatch(config) {
    return "# Your patch layer for this dsh profile, applied after every bundle layer:\n# a top-level YAML array of loader patch entries (id-targeted config\n# overrides, disables, and insert lists; `!!js` expressions allowed).\n" + _PanelService.coreOverrideBlock(config);
  }
  /**
   * Return `existingRaw` with the core `custom-first-control-prompt` row's
   * config replaced by `config`, preserving every other line — comments, other
   * patch entries, and especially the manually-added panel client row
   * (`ui-custom-first-control-prompt`), which older bundles require and which a
   * blanket overwrite dropped silently (losing the UI). When the file has no
   * core row yet, a targeted id-keyed override is appended (never an `- insert:`
   * block: the bundle layer already carries the row, and a duplicate insert
   * fails the composition).
   */
  static mergeCoreBlock(existingRaw, config) {
    const lines = existingRaw.split(/\r?\n/);
    const coreIdx = lines.findIndex((l) => l.trim() === "- id: custom-first-control-prompt");
    if (coreIdx === -1) {
      if (existingRaw.trim() === "") return _PanelService.buildPatch(config);
      const meaningful = lines.map((l) => l.trim()).filter((t) => t !== "" && !t.startsWith("#"));
      if (meaningful.every((t) => t === "[]")) {
        const head = existingRaw.split(/\r?\n/).filter((l) => l.trim() === "" || l.trim().startsWith("#")).join("\n").trimEnd();
        return (head.length > 0 ? head + "\n" : "") + _PanelService.coreOverrideBlock(config);
      }
      const sep = existingRaw.endsWith("\n") ? "" : "\n";
      return existingRaw + sep + _PanelService.coreOverrideBlock(config);
    }
    const indent = (lines[coreIdx]?.match(/^\s*/)?.[0] ?? "").length;
    const rendered = _PanelService.coreOverrideBlock(config);
    const core = indent === 0 ? rendered : rendered.split("\n").map((line) => line.length > 0 ? " ".repeat(indent) + line : line).join("\n");
    let end = coreIdx + 1;
    while (end < lines.length) {
      const line = lines[end];
      const trimmed = line.trim();
      if (trimmed.startsWith("- ") && (line.match(/^\s*/)?.[0] ?? "").length <= indent) break;
      end++;
    }
    const preserved = _PanelService.preserveUnknownConfig(lines.slice(coreIdx, end));
    return [...lines.slice(0, coreIdx), _PanelService.insertPreservedConfig(core, preserved), ...lines.slice(end)].join("\n");
  }
  async readPatch() {
    const path = await this.patchPath();
    if (path === null) {
      return { ok: false, path: "", raw: "", parsed: _PanelService.parseBlock(""), error: "unable to locate the profile patch file (settings.prepareDocument() returned no path)" };
    }
    const fs = this.ctx.get("fs");
    if (fs === void 0) return { ok: false, path, raw: "", parsed: _PanelService.parseBlock(""), error: "fs service unavailable" };
    try {
      const target = await fs.resolve(path);
      const raw = await fs.readText(target);
      const parsed = _PanelService.parseBlock(raw);
      return { ok: true, path, raw, parsed: parsed.found || this.effective === void 0 ? parsed : this.effective, error: "" };
    } catch (error) {
      return { ok: false, path, raw: "", parsed: _PanelService.parseBlock(""), error: error instanceof Error ? error.message : String(error) };
    }
  }
  async writePatch(raw) {
    const path = await this.patchPath();
    if (path === null) {
      return { ok: false, path: "", error: "unable to locate the profile patch file (settings.prepareDocument() returned no path)" };
    }
    const fs = this.ctx.get("fs");
    if (fs === void 0) return { ok: false, path, error: "fs service unavailable" };
    try {
      const target = await fs.resolve(path);
      await fs.writeText(target, raw, void 0, void 0, this.writePolicy());
      return { ok: true, path, saved: true, error: "" };
    } catch (error) {
      return { ok: false, path, error: error instanceof Error ? error.message : String(error) };
    }
  }
  configRead(agent) {
    void agent;
    return this.readPatch();
  }
  async configWrite(agent, config) {
    void agent;
    const existing = await this.readPatch();
    return this.writePatch(_PanelService.mergeCoreBlock(existing.ok ? existing.raw : "", config));
  }
  async configClear(agent) {
    void agent;
    const existing = await this.readPatch();
    return this.writePatch(_PanelService.mergeCoreBlock(existing.ok ? existing.raw : "", {
      found: true,
      sections: [],
      history: [],
      includeSubagents: false
    }));
  }
  configRawImport(agent, raw) {
    void agent;
    if (typeof raw !== "string" || raw.trim() === "") {
      return Promise.resolve({ ok: false, path: "", error: "raw content is empty; nothing written" });
    }
    return this.writePatch(raw);
  }
  requestsList(agent) {
    void agent;
    return { requests: this.ring.slice(), paused: this.paused, dockVisible: this.dockVisible, injectionEnabled: this.injectionEnabled, activeTemplate: this.activeTemplate };
  }
  requestsSetPaused(agent, paused) {
    void agent;
    this.paused = paused === true;
    return { requests: this.ring.slice(), paused: this.paused, dockVisible: this.dockVisible, injectionEnabled: this.injectionEnabled, activeTemplate: this.activeTemplate };
  }
  captureGet(agent) {
    return this.captureView(String(agent.session.id));
  }
  captureSet(agent, enabled) {
    const sessionId = String(agent.session.id);
    this.captureEnabled.set(sessionId, enabled === true);
    return this.captureView(sessionId);
  }
  requestsClear(agent) {
    void agent;
    this.ring.length = 0;
    this.seq = 0;
    return { requests: [], paused: this.paused, dockVisible: this.dockVisible, injectionEnabled: this.injectionEnabled, activeTemplate: this.activeTemplate };
  }
  uiSetDockVisible(agent, visible) {
    void agent;
    this.dockVisible = visible === true;
    return { requests: this.ring.slice(), paused: this.paused, dockVisible: this.dockVisible, injectionEnabled: this.injectionEnabled, activeTemplate: this.activeTemplate };
  }
  async previewAssemble(agent) {
    void agent;
    const systemPrompt = this.ctx.get("systemPrompt");
    if (systemPrompt === void 0) return { sections: [], error: "systemPrompt service unavailable" };
    try {
      const assembly = await systemPrompt.assemble({});
      const sections = (Array.isArray(assembly?.sections) ? assembly.sections : []).map((s) => ({
        name: typeof s.name === "string" ? s.name : "",
        text: typeof s.text === "string" ? s.text : "",
        order: typeof s.order === "number" ? s.order : 0
      })).filter((s) => s.name.indexOf("custom-first-control-prompt") === 0);
      return { sections };
    } catch (error) {
      return { sections: [], error: error instanceof Error ? error.message : String(error) };
    }
  }
  // ---- template file ----
  /** Resolve the template file path next to the profile patch file. */
  async templatePath() {
    const base = await this.patchPath();
    if (base === null) return null;
    const norm = base.replace(/\\/g, "/");
    const i = norm.lastIndexOf("/");
    if (i <= 0) return null;
    return `${norm.slice(0, i)}/cfcp-templates.json`;
  }
  /** Read and parse the template file; missing file = empty list (graceful). */
  async readTemplates() {
    const path = await this.templatePath();
    if (path === null) return [];
    const fs = this.ctx.get("fs");
    if (fs === void 0) return [];
    try {
      const target = await fs.resolve(path);
      const raw = await fs.readText(target);
      const parsed = JSON.parse(raw);
      const arr = Array.isArray(parsed.templates) ? parsed.templates : [];
      return arr.filter(
        (t) => typeof t === "object" && t !== null && typeof t["name"] === "string" && Array.isArray(t["sections"]) && Array.isArray(t["history"])
      );
    } catch {
      return [];
    }
  }
  /** Write templates to the template file. */
  async writeTemplates(templates) {
    const path = await this.templatePath();
    if (path === null) return false;
    const fs = this.ctx.get("fs");
    if (fs === void 0) return false;
    try {
      const target = await fs.resolve(path);
      await fs.writeText(target, JSON.stringify({ templates }, void 0, 2), void 0, void 0, this.writePolicy());
      return true;
    } catch {
      return false;
    }
  }
  async templateList(agent) {
    void agent;
    try {
      const templates = await this.readTemplates();
      return { ok: true, templates, error: "" };
    } catch (error) {
      return { ok: false, templates: [], error: error instanceof Error ? error.message : String(error) };
    }
  }
  async templateSave(agent, name2, config) {
    void agent;
    const trimmed = typeof name2 === "string" ? name2.trim() : "";
    if (trimmed.length === 0) return { ok: false, error: "template name is empty" };
    const templates = await this.readTemplates();
    const filtered = templates.filter((t) => t.name !== trimmed);
    filtered.push({
      name: trimmed,
      sections: config.sections.map((s) => ({ name: s.name, order: s.order, text: s.text, enabled: s.enabled })),
      history: config.history.map((p) => ({
        user: p.user,
        assistant: p.assistant,
        ...p.assistantThinking === void 0 ? {} : { assistantThinking: p.assistantThinking },
        ...p.toolCalls === void 0 ? {} : { toolCalls: p.toolCalls },
        ...p.toolResults === void 0 ? {} : { toolResults: p.toolResults }
      })),
      includeSubagents: config.includeSubagents
    });
    const ok = await this.writeTemplates(filtered);
    return { ok, error: ok ? "" : "failed to write template file" };
  }
  async templateDelete(agent, name2) {
    void agent;
    const trimmed = typeof name2 === "string" ? name2.trim() : "";
    const templates = await this.readTemplates();
    const filtered = templates.filter((t) => t.name !== trimmed);
    if (filtered.length === templates.length) return { ok: true, error: "" };
    const ok = await this.writeTemplates(filtered);
    return { ok, error: ok ? "" : "failed to write template file" };
  }
  async templateApply(agent, name2) {
    void agent;
    const trimmed = typeof name2 === "string" ? name2.trim() : "";
    const templates = await this.readTemplates();
    const found = templates.find((t) => t.name === trimmed);
    if (found === void 0) return { ok: false, path: "", error: `template "${trimmed}" not found` };
    const config = {
      found: true,
      sections: found.sections,
      history: found.history,
      includeSubagents: found.includeSubagents
    };
    const existing = await this.readPatch();
    const result = await this.writePatch(_PanelService.mergeCoreBlock(existing.ok ? existing.raw : "", config));
    if (result.ok) {
      this.activeTemplate = trimmed;
      this.injectionEnabled = true;
    }
    return result;
  }
  injectionToggle(agent, enabled) {
    void agent;
    this.injectionEnabled = enabled === true;
    return { requests: this.ring.slice(), paused: this.paused, dockVisible: this.dockVisible, injectionEnabled: this.injectionEnabled, activeTemplate: this.activeTemplate };
  }
};
_init = __decoratorStart(_a);
__decorateElement(_init, 1, "configRead", _configRead_dec, _PanelService);
__decorateElement(_init, 1, "configWrite", _configWrite_dec, _PanelService);
__decorateElement(_init, 1, "configClear", _configClear_dec, _PanelService);
__decorateElement(_init, 1, "configRawImport", _configRawImport_dec, _PanelService);
__decorateElement(_init, 1, "requestsList", _requestsList_dec, _PanelService);
__decorateElement(_init, 1, "requestsSetPaused", _requestsSetPaused_dec, _PanelService);
__decorateElement(_init, 1, "captureGet", _captureGet_dec, _PanelService);
__decorateElement(_init, 1, "captureSet", _captureSet_dec, _PanelService);
__decorateElement(_init, 1, "requestsClear", _requestsClear_dec, _PanelService);
__decorateElement(_init, 1, "uiSetDockVisible", _uiSetDockVisible_dec, _PanelService);
__decorateElement(_init, 1, "previewAssemble", _previewAssemble_dec, _PanelService);
__decorateElement(_init, 1, "templateList", _templateList_dec, _PanelService);
__decorateElement(_init, 1, "templateSave", _templateSave_dec, _PanelService);
__decorateElement(_init, 1, "templateDelete", _templateDelete_dec, _PanelService);
__decorateElement(_init, 1, "templateApply", _templateApply_dec, _PanelService);
__decorateElement(_init, 1, "injectionToggle", _injectionToggle_dec, _PanelService);
__decoratorMetadata(_init, _PanelService);
/** Config keys this editor renders and rewrites; every other key is preserved verbatim. */
__publicField(_PanelService, "KNOWN_CONFIG_KEYS", /* @__PURE__ */ new Set([
  "sections",
  "history",
  "includeSubagents"
]));
var PanelService = _PanelService;

// src/index.ts
var name = "custom-first-control-prompt";
var inject = ["systemPrompt", "llm", "sessions"];
var Config = z.object({
  sections: z.array(z.object({
    name: z.string().required(),
    order: z.number().required(),
    enabled: z.boolean().default(true),
    text: z.string().required()
  })).default([]),
  history: z.array(z.object({
    // user 允许留空：留空即只注入 assistant 侧
    user: z.string(),
    // 时间戳：ISO-8601 文本或 epoch 毫秒；渲染成模型可见的正文首行
    time: z.union([z.string(), z.number()]),
    userTime: z.union([z.string(), z.number()]),
    // 用户侧图片块：本地文件路径或 data: URL
    userImages: z.array(z.string()).default([]),
    assistant: z.string().required(),
    assistantTime: z.union([z.string(), z.number()]),
    // Schemastery fields are optional unless `.required()` — an absent
    // assistantThinking passes through and simply injects no reasoning block.
    assistantThinking: z.string(),
    // Schemastery 会剥掉 schema 里没声明的字段：不在这里放行，
    // 配置里的 toolCalls / toolResults 会被静默丢弃。
    toolCalls: z.array(z.object({
      id: z.string().required(),
      name: z.string().required(),
      arguments: z.string().required()
    })).default([]),
    toolResults: z.array(z.object({
      content: z.string().required(),
      isError: z.boolean().default(false),
      time: z.union([z.string(), z.number()]),
      images: z.array(z.string()).default([])
    })).default([])
  })),
  titlePrompt: z.object({
    enabled: z.boolean().default(true),
    text: z.string().required(),
    targetWords: z.number().step(1).min(1).default(5),
    targetCjkCharacters: z.number().step(1).min(1).default(10),
    injectHistory: z.boolean().default(true),
    userTemplate: z.string().default("{{message}}"),
    maxMessageBytes: z.number().step(1).min(1).default(2048)
  }),
  includeSubagents: z.boolean().default(false)
});
var recordedSignatures = /* @__PURE__ */ new WeakMap();
var appendPluginRecord2 = dshSession.appendPluginRecord;
function recordInjectedHistory(session, record) {
  if (appendPluginRecord2 === void 0) return;
  const signature = JSON.stringify(record);
  if (recordedSignatures.get(session) === signature) return;
  appendPluginRecord2(session, "plugin:custom-first-control-prompt/injected", record);
  recordedSignatures.set(session, signature);
}
function partitionSections(sections) {
  const clean = [];
  const problems = [];
  const seen = /* @__PURE__ */ new Set();
  for (const [index, section] of sections.entries()) {
    if (section.name.trim() === "") {
      problems.push(`sections[${index}].name is blank`);
      continue;
    }
    if (seen.has(section.name)) {
      problems.push(`sections[${index}] reuses name "${section.name}" (first entry wins)`);
      continue;
    }
    seen.add(section.name);
    if (!Number.isFinite(section.order)) {
      problems.push(`sections[${index}].order for "${section.name}" is not a finite number`);
      continue;
    }
    if (section.text.length === 0) {
      problems.push(`sections[${index}].text for "${section.name}" is empty`);
      continue;
    }
    clean.push(section);
  }
  return { clean, problems };
}
function pairProblem(pair) {
  const calls = pair.toolCalls ?? [];
  if (pair.assistant.length === 0 && calls.length === 0) {
    return "assistant text is empty and no toolCalls are configured";
  }
  if (pair.assistant.length > 0) {
    const lower = pair.assistant.toLowerCase();
    const tag = TRANSCRIPT_RESERVED_TAGS.find((reserved) => lower.includes(reserved));
    if (tag !== void 0) {
      return `assistant text embeds reserved tag "${tag}"`;
    }
  }
  const results = pair.toolResults ?? [];
  if (results.length > calls.length) {
    return `toolResults has ${results.length} entr${results.length === 1 ? "y" : "ies"} but toolCalls has only ${calls.length}`;
  }
  const seenIds = /* @__PURE__ */ new Set();
  for (const [i, call] of calls.entries()) {
    if (call.id.length === 0) return `toolCalls[${i}].id is empty`;
    if (seenIds.has(call.id)) return `toolCalls[${i}].id "${call.id}" is duplicated within the pair`;
    seenIds.add(call.id);
    if (call.name.length === 0) return `toolCalls[${i}].name is empty`;
    try {
      JSON.parse(call.arguments);
    } catch {
      return `toolCalls[${i}].arguments is not valid JSON`;
    }
    if (results[i] === void 0) {
      return `toolCalls[${i}] has no matching toolResults[${i}] \u2014 a call without a result fails the provider request`;
    }
  }
  const thinking = pair.assistantThinking;
  if (thinking !== void 0 && thinking.length > 0) {
    const lower = thinking.toLowerCase();
    const tag = TRANSCRIPT_RESERVED_TAGS.find((reserved) => lower.includes(reserved));
    if (tag !== void 0) {
      return `assistantThinking embeds reserved tag "${tag}"`;
    }
  }
  return void 0;
}
function partitionPairs(pairs) {
  const clean = [];
  const problems = [];
  for (const [index, pair] of pairs.entries()) {
    const problem = pairProblem(pair);
    if (problem === void 0) {
      clean.push(pair);
    } else {
      problems.push(`history[${index}] ${problem}`);
    }
  }
  return { clean, problems };
}
var CONTEXT_SOURCE_KINDS = /* @__PURE__ */ new Set(["runtime-context", "time-context", "agent-instructions", "tool-skill"]);
function isContextMessage(message) {
  if (message.role !== "user") return false;
  const source = message.source;
  if (typeof source?.kind === "string" && CONTEXT_SOURCE_KINDS.has(source.kind)) return true;
  const content = Array.isArray(message.content) ? message.content : [];
  const first = content[0];
  return first?.type === "text" && typeof first.text === "string" && first.text.startsWith("<system-reminder>");
}
function splitRequestPrefix(messages) {
  const system = [];
  const context = [];
  const rest = [];
  let conversationStarted = false;
  for (const message of messages) {
    if (!conversationStarted && message.role === "system") {
      system.push(message);
      continue;
    }
    if (!conversationStarted && isContextMessage(message)) {
      context.push(message);
      continue;
    }
    if (message.role === "assistant") conversationStarted = true;
    rest.push(message);
  }
  return { system, context, rest };
}
var SEED_IMAGE_MEDIA_TYPES = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif"
};
function seedImageMediaType(ref) {
  const clean = ref.split("?")[0].toLowerCase();
  const dot = clean.lastIndexOf(".");
  return dot === -1 ? void 0 : SEED_IMAGE_MEDIA_TYPES[clean.slice(dot)];
}
async function resolveSeedImages(ctx, pairs) {
  const refs = [];
  for (const pair of pairs) {
    refs.push(...pair.userImages ?? []);
    for (const result of pair.toolResults ?? []) refs.push(...result.images ?? []);
  }
  const unique = [...new Set(refs)];
  const resolved = /* @__PURE__ */ new Map();
  if (unique.length === 0) return resolved;
  const attachments = ctx.get("attachments");
  if (attachments === void 0) {
    ctx.logger.warn("custom-first-control-prompt: attachments service unavailable; %d configured image(s) stay text-only", unique.length);
    return resolved;
  }
  for (const ref of unique) {
    try {
      let data;
      let mediaType;
      if (ref.startsWith("data:")) {
        const match = /^data:([^;,]+);base64,(.*)$/s.exec(ref);
        if (match === null) throw new Error("unsupported data: URL (expected data:<media-type>;base64,<data>)");
        mediaType = match[1];
        data = Buffer.from(match[2], "base64");
      } else {
        const guessed = seedImageMediaType(ref);
        if (guessed === void 0) throw new Error("unsupported image extension (png/jpeg/webp/gif)");
        mediaType = guessed;
        data = await readFile2(ref);
      }
      if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(mediaType)) {
        throw new Error(`unsupported media type ${mediaType}`);
      }
      const name2 = ref.slice(Math.max(ref.lastIndexOf("/"), ref.lastIndexOf("\\")) + 1);
      const attachment = await attachments.saveImage({ data, mediaType, name: name2 });
      resolved.set(ref, { type: "image", attachment });
    } catch (error) {
      ctx.logger.warn("skipping configured image %s: %s", ref, error instanceof Error ? error.message : String(error));
    }
  }
  return resolved;
}
function resolveTitlePrompt(config) {
  if (config === void 0 || config.enabled === false || config.text.trim().length === 0) return void 0;
  return {
    text: config.text.replaceAll("{{targetWords}}", String(config.targetWords ?? 5)).replaceAll("{{targetCjkCharacters}}", String(config.targetCjkCharacters ?? 10)),
    injectHistory: config.injectHistory !== false,
    userTemplate: config.userTemplate ?? "{{message}}",
    maxMessageBytes: config.maxMessageBytes ?? 2048
  };
}
function textOnlyHistory(messages) {
  const out = [];
  for (const message of messages) {
    if (message.role !== "user" && message.role !== "assistant") continue;
    const source = message.source;
    if (source?.kind === "tool") continue;
    const text = textOfBlocks(message.content);
    if (text.trim().length === 0) continue;
    out.push(freezeMessage({
      ...message,
      content: [{ type: "text", text }]
    }));
  }
  return out;
}
function textOfBlocks(content) {
  if (!Array.isArray(content)) return "";
  const parts = [];
  for (const block of content) {
    if (block === null || typeof block !== "object") continue;
    const typed = block;
    if (typed.type !== "text" || typeof typed.text !== "string") continue;
    parts.push(typed.text);
  }
  return parts.join("\n");
}
var TITLE_FRAME_PATTERN = /human messages:\s*(\[[\s\S]*\])\s*$/;
function firstFramedMessage(text) {
  const match = TITLE_FRAME_PATTERN.exec(text);
  if (match === null) return void 0;
  try {
    const parsed = JSON.parse(match[1]);
    if (!Array.isArray(parsed)) return void 0;
    for (const item of parsed) {
      if (item === null || typeof item !== "object") continue;
      const candidate = item.text;
      if (typeof candidate === "string" && candidate.trim().length > 0) return candidate;
    }
    return void 0;
  } catch {
    return void 0;
  }
}
function firstHumanMessageText(ctx, options) {
  const sessionId = options.sessionId;
  if (sessionId !== void 0) {
    const session = ctx.sessions.get(sessionId);
    if (session !== void 0) {
      for (const event of session.snapshotEvents()) {
        if (event.type !== "user/message") continue;
        const data = event.data;
        if (data.source?.kind !== "user") continue;
        const text = textOfBlocks(data.content).trim();
        if (text.length > 0) return text;
      }
    }
  }
  for (const message of options.messages) {
    if (message.role !== "user") continue;
    const framed = firstFramedMessage(textOfBlocks(message.content));
    if (framed !== void 0) return framed.trim();
  }
  return void 0;
}
function truncateUtf8(text, maxBytes) {
  if (Buffer.byteLength(text, "utf8") <= maxBytes) return text;
  let bytes = 0;
  let out = "";
  for (const char of text) {
    const size = Buffer.byteLength(char, "utf8");
    if (bytes + size > maxBytes - 1) break;
    bytes += size;
    out += char;
  }
  return `${out}\u2026`;
}
function rewriteTitleRequest(ctx, options, titlePrompt, seedMessages) {
  const systemMessages = [];
  const conversation = [];
  for (const item of options.messages) {
    if (item.role === "system") {
      systemMessages.push(freezeMessage({
        ...item,
        content: [{ type: "text", text: titlePrompt.text }]
      }));
      continue;
    }
    conversation.push(item);
  }
  const history = titlePrompt.injectHistory ? textOnlyHistory(seedMessages) : [];
  let body;
  if (history.length > 0) {
    body = [...history, ...conversation];
  } else {
    const message = firstHumanMessageText(ctx, options);
    if (message === void 0) return void 0;
    const trimmed = truncateUtf8(message, titlePrompt.maxMessageBytes);
    const userText = titlePrompt.userTemplate.includes("{{message}}") ? titlePrompt.userTemplate.replaceAll("{{message}}", trimmed) : `${titlePrompt.userTemplate}
${trimmed}`;
    const firstUser = conversation.find((item) => item.role === "user");
    body = [firstUser === void 0 ? createUserMessage2({
      content: [{ type: "text", text: userText }],
      source: { kind: "user" }
    }) : freezeMessage({
      ...firstUser,
      content: [{ type: "text", text: userText }]
    })];
  }
  const { system: previousSystem, ...rest } = options;
  void previousSystem;
  return {
    ...rest,
    // A route that carries the prompt in-history already got it replaced above;
    // every other route takes the configured text through `system`.
    ...systemMessages.length > 0 ? {} : { system: titlePrompt.text },
    messages: [...systemMessages, ...body]
  };
}
function apply(ctx, config) {
  const panelService = new PanelService(ctx, {
    found: false,
    sections: (config.sections ?? []).map((section) => ({
      name: section.name,
      order: section.order,
      text: section.text,
      enabled: section.enabled !== false
    })),
    history: (config.history ?? []).map((pair) => ({
      user: pair.user,
      assistant: pair.assistant,
      ...pair.assistantThinking === void 0 ? {} : { assistantThinking: pair.assistantThinking },
      ...pair.toolCalls === void 0 ? {} : { toolCalls: pair.toolCalls },
      ...pair.toolResults === void 0 ? {} : { toolResults: pair.toolResults }
    })),
    includeSubagents: config.includeSubagents === true
  });
  const panel = panelService ?? ctx.get("custom-first-control-prompt-panel");
  const sections = config.sections ?? [];
  const { clean: mountableSections, problems: sectionProblems } = partitionSections(sections);
  for (const problem of sectionProblems) ctx.logger.warn("skipping a configured section: %s", problem);
  for (const section of mountableSections) {
    if (section.enabled === false) continue;
    ctx.effect(() => ctx.systemPrompt.section({
      name: `${name}:${section.name}`,
      order: section.order,
      text: section.text
    }), `${name}.section(${section.name})`);
  }
  const history = config.history ?? [];
  const { clean: pairs, problems: pairProblems } = partitionPairs(history);
  for (const problem of pairProblems) ctx.logger.warn("skipping a configured reference-history pair: %s", problem);
  const titlePrompt = resolveTitlePrompt(config.titlePrompt);
  if (mountableSections.length === 0 && pairs.length === 0 && titlePrompt === void 0) return;
  const resolvedImages = /* @__PURE__ */ new Map();
  let seedMessages = buildSeedMessages(pairs, (ref) => resolvedImages.get(ref));
  void resolveSeedImages(ctx, pairs).then((images) => {
    for (const [ref, block] of images) resolvedImages.set(ref, block);
    seedMessages = buildSeedMessages(pairs, (ref) => resolvedImages.get(ref));
  }).catch((error) => {
    ctx.logger.warn(
      "custom-first-control-prompt could not resolve configured images: %s",
      error instanceof Error ? error.message : String(error)
    );
  });
  const injectedRecord = {
    sections: mountableSections.map((section) => ({
      name: section.name,
      order: section.order,
      text: section.text,
      ...section.enabled === false ? { enabled: false } : {}
    })),
    history: pairs.map((pair) => ({
      // undefined 属性会让 session 的 JSON 快照整条拒绝（非无损序列化），
      // 所以每个可选字段都必须“有值才出现”。
      ...pair.user === void 0 ? {} : { user: pair.user },
      ...pair.time === void 0 ? {} : { time: pair.time },
      ...pair.userTime === void 0 ? {} : { userTime: pair.userTime },
      ...pair.userImages === void 0 || pair.userImages.length === 0 ? {} : { userImages: pair.userImages },
      assistant: pair.assistant,
      ...pair.assistantTime === void 0 ? {} : { assistantTime: pair.assistantTime },
      ...pair.assistantThinking === void 0 ? {} : { assistantThinking: pair.assistantThinking },
      ...pair.toolCalls === void 0 || pair.toolCalls.length === 0 ? {} : { toolCalls: pair.toolCalls },
      ...pair.toolResults === void 0 || pair.toolResults.length === 0 ? {} : { toolResults: pair.toolResults }
    })),
    includeSubagents: config.includeSubagents === true
  };
  const reentry = /* @__PURE__ */ new WeakSet();
  ctx.on("llm/stream", (options, next) => {
    if (reentry.has(options)) {
      reentry.delete(options);
      return next();
    }
    if (panel !== void 0 && !panel.injectionEnabled) return next();
    if (options.purpose === "session-title") {
      if (titlePrompt === void 0) return next();
      const rewritten = rewriteTitleRequest(ctx, options, titlePrompt, seedMessages);
      if (rewritten === void 0) return next();
      reentry.add(rewritten);
      return ctx.llm.stream(rewritten);
    }
    if (options.purpose !== void 0) return next();
    const sessionId = options.sessionId;
    if (sessionId === void 0) return next();
    if (config.includeSubagents !== true && ctx.sessions.get(sessionId)?.header.origin === "subagent") return next();
    const session = ctx.sessions.get(sessionId);
    if (session !== void 0) {
      try {
        recordInjectedHistory(session, injectedRecord);
      } catch (error) {
        ctx.logger.warn(
          "custom-first-control-prompt could not record the effective configuration: %s",
          error instanceof Error ? error.message : String(error)
        );
      }
    }
    if (seedMessages.length === 0) return panel === void 0 ? next() : panel.tapResponse(String(sessionId), next());
    const { system, context, rest } = splitRequestPrefix(options.messages);
    const cloned = {
      ...options,
      messages: [...system, ...context, ...seedMessages, ...rest]
    };
    reentry.add(cloned);
    const injected = ctx.llm.stream(cloned);
    return panel === void 0 ? injected : panel.tapResponse(String(sessionId), injected);
  }, { prepend: true });
}
export {
  Config,
  PanelService,
  SEED_SOURCE,
  TRANSCRIPT_RESERVED_TAGS,
  apply,
  buildSeedMessages,
  formatSeedTime,
  inject,
  name,
  recordInjectedHistory,
  stampSeedText
};
