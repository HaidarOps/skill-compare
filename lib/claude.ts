import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import OpenAI from "openai";
import { zodResponseFormat, zodTextFormat } from "openai/helpers/zod";
import type { ChatCompletion, ChatCompletionCreateParamsNonStreaming } from "openai/resources/chat/completions";
import type { Response as OpenAIResponse } from "openai/resources/responses/responses";
import { z } from "zod";
import { cacheKey, createCache } from "./cache";
import { GEMINI_BASE_URL } from "./models";
import { callCost, isPriced, modelName, PROVIDERS, providerOf, type ModelId, type Provider, type RunEvent, type StageId } from "./types";

/** MOCK=1 returns fake answers without calling any API, for working on the app itself. */
export const isMock = () => process.env.MOCK === "1";

const ATTEMPTS = 2;
/** Waits on rate limits, overloads and dropped connections; these don't use up ATTEMPTS. */
const MAX_TRANSIENT = 6;
const MIN_CONCURRENCY = 2;
/** Successful calls needed before a rate-limited run raises its limit again. */
const RECOVER_AFTER = 10;

type CallOpts = {
  stage: StageId;
  label: string;
  model: ModelId;
  system?: string;
  prompt: string;
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
  /** Distinguishes otherwise identical requests in the cache, e.g. run 1 and run 2 of a task. */
  variant?: string;
};

export type ToolUse = { name: string; input: unknown };
export type CallResult = { text: string; toolUses: ToolUse[]; inputTokens: number; outputTokens: number; ms: number; stopReason: string | null };
type JsonResult<T> = { parsed: T; inputTokens: number; outputTokens: number; ms: number; stopReason: string | null };

/** An error whose call has already been written to the call log. */
class LoggedError extends Error {}

const isRateLimit = (err: unknown) => err instanceof Anthropic.RateLimitError || err instanceof OpenAI.RateLimitError;
const isTransient = (err: unknown) =>
  isRateLimit(err) ||
  err instanceof Anthropic.InternalServerError ||
  err instanceof Anthropic.APIConnectionError ||
  err instanceof OpenAI.InternalServerError ||
  err instanceof OpenAI.APIConnectionError;

/** How long to wait before retrying: the server's retry-after if given, otherwise exponential backoff with jitter. */
function retryDelay(err: unknown, attempt: number) {
  const headers = err instanceof Anthropic.APIError || err instanceof OpenAI.APIError ? err.headers : undefined;
  const ms = Number(headers?.get("retry-after-ms"));
  if (ms > 0) return ms;
  const secs = Number(headers?.get("retry-after"));
  if (secs > 0) return secs * 1000;
  return Math.min(30_000, 1000 * 2 ** attempt) * (1 - Math.random() * 0.25);
}

/** Concurrency limit that halves on a rate limit and creeps back up after a run of successes. */
function createLimiter(signal: AbortSignal, concurrency: number) {
  const max = Math.max(MIN_CONCURRENCY, concurrency);
  let limit = max;
  let active = 0;
  let streak = 0;
  const queue: (() => void)[] = [];
  async function slot<T>(fn: () => Promise<T>): Promise<T> {
    if (active >= limit) await new Promise<void>((r) => queue.push(r));
    else active++;
    try {
      signal.throwIfAborted();
      return await fn();
    } finally {
      // Hand the slot straight to the next waiter, unless the limit was lowered meanwhile.
      if (queue.length && active <= limit) queue.shift()!();
      else active--;
    }
  }
  function onRateLimit() {
    streak = 0;
    limit = Math.max(MIN_CONCURRENCY, Math.floor(limit / 2));
  }
  function onSuccess() {
    if (limit >= max || ++streak < RECOVER_AFTER) return;
    streak = 0;
    limit++;
    if (queue.length && active < limit) {
      active++;
      queue.shift()!();
    }
  }
  return { slot, onRateLimit, onSuccess };
}

/** Chat Completions endpoints differ in what they accept, so their output is capped lower than Claude's. */
const CHAT_MAX_TOKENS = 16000;

/** Chat Completions finish reasons mapped onto Claude's stop reasons. */
function chatStopReason(res: ChatCompletion) {
  const reason = res.choices[0]?.finish_reason;
  if (reason === "length") return "max_tokens";
  if (reason === "tool_calls") return "tool_use";
  if (reason === "content_filter") return "refusal";
  return "end_turn";
}

/** Some models wrap JSON in a code fence even when asked not to. */
const stripFence = (text: string) => text.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/, "$1");

/** OpenAI's stop states mapped onto Claude's stop reasons, which the rest of the app understands. */
function openAIStopReason(res: OpenAIResponse) {
  if (res.incomplete_details?.reason === "max_output_tokens") return "max_tokens";
  if (res.output.some((item) => item.type === "function_call")) return "tool_use";
  if (res.output.some((item) => item.type === "message" && item.content.some((c) => c.type === "refusal"))) return "refusal";
  return "end_turn";
}

export type Claude = ReturnType<typeof createClaude>;

/**
 * Model client for a run. Despite the name it serves every provider: Claude through the Anthropic SDK, OpenAI through
 * the Responses API, and Gemini and OpenAI-compatible endpoints through Chat Completions.
 */
export function createClaude(signal: AbortSignal, emit: (e: RunEvent) => void, opts: { concurrency: number; reuse: boolean }) {
  const mock = isMock();
  const env = process.env;
  // Clients are made on first use, since each needs its own key. Retries are handled in withRetry, so the
  // concurrency limit reacts to the very first 429.
  let anthropic: Anthropic | null = null;
  const openaiClients: Partial<Record<Provider, OpenAI>> = {};
  function anthropicClient(model: string) {
    if (!env.ANTHROPIC_API_KEY) throw new Error(`${model} needs ANTHROPIC_API_KEY in .env.local`);
    return (anthropic ??= new Anthropic({ maxRetries: 0 }));
  }
  function openaiClient(model: string) {
    const provider = providerOf(model);
    const config = {
      openai: { apiKey: env.OPENAI_API_KEY, name: "OPENAI_API_KEY" },
      gemini: { apiKey: env.GEMINI_API_KEY, baseURL: GEMINI_BASE_URL, name: "GEMINI_API_KEY" },
      // Local servers such as Ollama accept any key, but the SDK insists on one.
      compat: { apiKey: env.OPENAI_COMPATIBLE_API_KEY || "none", baseURL: env.OPENAI_COMPATIBLE_BASE_URL, name: "OPENAI_COMPATIBLE_BASE_URL" },
    }[provider as Exclude<Provider, "anthropic">];
    if (!config.apiKey || (provider === "compat" && !config.baseURL)) throw new Error(`${model} needs ${config.name} in .env.local`);
    return (openaiClients[provider] ??= new OpenAI({ apiKey: config.apiKey, baseURL: config.baseURL, maxRetries: 0 }));
  }
  const cache = createCache(mock ? "mock" : "live", opts.reuse);
  const totals = { calls: 0, failed: 0, cached: 0, saved: 0, rateLimited: 0, waits: 0, inputTokens: 0, outputTokens: 0, cost: 0, unpriced: false };
  let nextId = 1;
  // Separate limits, so one provider being rate-limited doesn't slow down calls to another.
  const limiters = Object.fromEntries(PROVIDERS.map((p) => [p, createLimiter(signal, opts.concurrency)])) as Record<Provider, ReturnType<typeof createLimiter>>;

  type Extra = { stopReason?: string | null; error?: string; cached?: boolean };
  function record(o: CallOpts, label: string, output: string, inputTokens: number, outputTokens: number, ms: number, extra: Extra = {}) {
    totals.calls++;
    if (extra.error) totals.failed++;
    if (!isPriced(o.model)) totals.unpriced = true;
    if (extra.cached) {
      totals.cached++;
      totals.saved += callCost(o.model, inputTokens, outputTokens);
    } else {
      totals.inputTokens += inputTokens;
      totals.outputTokens += outputTokens;
      totals.cost += callCost(o.model, inputTokens, outputTokens);
    }
    emit({
      type: "call",
      call: { id: nextId++, stage: o.stage, label, model: o.model, system: o.system, prompt: o.prompt, output, inputTokens, outputTokens, ms, ...extra },
    });
  }

  const sleep = (ms: number) =>
    new Promise<void>((resolve, reject) => {
      const t = setTimeout(resolve, ms);
      signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
    });

  /**
   * Runs an attempt. Rate limits, overloads and connection drops are waited out (up to MAX_TRANSIENT times);
   * any other failure is logged and retried once. The last failure is rethrown.
   */
  async function withRetry<T>(o: CallOpts, attempt: (n: number, label: string) => Promise<T>): Promise<T> {
    const limiter = limiters[providerOf(o.model)];
    return limiter.slot(async () => {
      let waits = 0;
      for (let n = 0; ; ) {
        const label = n ? `${o.label} (retry)` : o.label;
        const started = Date.now();
        try {
          const result = await attempt(n, label);
          limiter.onSuccess();
          return result;
        } catch (err) {
          if (signal.aborted) throw err;
          if (isTransient(err) && waits < MAX_TRANSIENT) {
            waits++;
            totals.waits++;
            if (isRateLimit(err)) {
              totals.rateLimited++;
              limiter.onRateLimit();
            }
            await sleep(retryDelay(err, waits));
            continue;
          }
          const msg = err instanceof Error ? err.message : String(err);
          // Tokens are unknown when the SDK throws, so the cost of a failed call isn't counted.
          if (!(err instanceof LoggedError)) record(o, label, `[FAILED] ${msg}`, 0, 0, Date.now() - started, { error: msg });
          if (++n >= ATTEMPTS) throw err;
        }
      }
    });
  }

  async function mockDelay() {
    await new Promise((r) => setTimeout(r, 60 + Math.random() * 200));
    signal.throwIfAborted();
  }

  // Most compatible endpoints only know max_tokens, but OpenAI's newer models insist on max_completion_tokens.
  // Start with the former and switch for good once an endpoint asks for the latter.
  let completionTokens = false;
  async function chatCreate(model: string, body: Omit<ChatCompletionCreateParamsNonStreaming, "model" | "max_tokens">, maxTokens: number) {
    const limit = Math.min(maxTokens, CHAT_MAX_TOKENS);
    const send = () => openaiClient(model).chat.completions.create({ ...body, model: modelName(model), ...(completionTokens ? { max_completion_tokens: limit } : { max_tokens: limit }) }, { signal });
    try {
      return await send();
    } catch (err) {
      if (completionTokens || !(err instanceof OpenAI.BadRequestError) || !err.message.includes("max_completion_tokens")) throw err;
      completionTokens = true;
      return send();
    }
  }

  const chatMessages = (system: string | undefined, prompt: string) => [...(system ? [{ role: "system" as const, content: system }] : []), { role: "user" as const, content: prompt }];

  /**
   * Structured output over Chat Completions. Endpoints that don't support JSON schemas get plain JSON mode with the
   * schema written into the prompt instead; the answer is checked against the schema either way.
   */
  async function chatJson(o: CallOpts & { schema: z.ZodType<unknown> }, maxTokens: number) {
    try {
      return await chatCreate(o.model, { messages: chatMessages(o.system, o.prompt), response_format: zodResponseFormat(o.schema, "result") }, maxTokens);
    } catch (err) {
      if (!(err instanceof OpenAI.BadRequestError)) throw err;
      const system = `${o.system ? `${o.system}\n\n` : ""}Reply with only a JSON object matching this JSON schema:\n${JSON.stringify(z.toJSONSchema(o.schema))}`;
      return chatCreate(o.model, { messages: chatMessages(system, o.prompt), response_format: { type: "json_object" } }, maxTokens);
    }
  }

  const showCall = (r: CallResult) => (r.toolUses.length ? `${r.text}\n\n[tool_use] ${JSON.stringify(r.toolUses)}`.trim() : r.text);

  /** Plain call, streamed so long answers don't time out. Tools are offered with tool_choice auto. */
  async function call(o: CallOpts & { tools?: Anthropic.Tool[]; mock: (attempt: number) => { text: string; toolUses?: ToolUse[]; stopReason?: string } }): Promise<CallResult> {
    const maxTokens = o.maxTokens ?? 64000;
    const key = cacheKey(["call", o.model, o.effort ?? "medium", maxTokens, o.system, o.prompt, o.tools ?? null, o.variant ?? null]);
    const hit = await cache.get<CallResult>(key);
    if (hit) {
      record(o, o.label, showCall(hit), hit.inputTokens, hit.outputTokens, hit.ms, { stopReason: hit.stopReason, cached: true });
      return hit;
    }

    const result = await withRetry(o, async (n, label) => {
      const started = Date.now();
      let result: CallResult;
      const provider = providerOf(o.model);
      if (mock) {
        await mockDelay();
        const m = o.mock(n);
        const inputTokens = Math.round(((o.system?.length ?? 0) + o.prompt.length) / 4);
        result = { text: m.text, toolUses: m.toolUses ?? [], inputTokens, outputTokens: Math.round(m.text.length / 4) + 20, ms: Date.now() - started, stopReason: m.stopReason ?? "end_turn" };
      } else if (provider === "gemini" || provider === "compat") {
        const res = await chatCreate(
          o.model,
          {
            messages: chatMessages(o.system, o.prompt),
            tools: o.tools?.length ? o.tools.map((t) => ({ type: "function" as const, function: { name: t.name, description: t.description, parameters: t.input_schema as Record<string, unknown> } })) : undefined,
          },
          maxTokens,
        );
        const stopReason = chatStopReason(res);
        const message = res.choices[0]?.message;
        const toolUses = (message?.tool_calls ?? []).flatMap((c) => (c.type === "function" ? [{ name: c.function.name, input: JSON.parse(c.function.arguments || "{}") as unknown }] : []));
        const text = (stopReason === "refusal" ? "[REFUSED] " : "") + (message?.content ?? message?.refusal ?? "");
        result = { text, toolUses, inputTokens: res.usage?.prompt_tokens ?? 0, outputTokens: res.usage?.completion_tokens ?? 0, ms: Date.now() - started, stopReason };
      } else if (provider === "openai") {
        const res = await openaiClient(o.model)
          .responses.stream(
            {
              model: modelName(o.model),
              instructions: o.system,
              input: o.prompt,
              max_output_tokens: maxTokens,
              reasoning: { effort: o.effort ?? "medium" },
              tools: o.tools?.map((t) => ({ type: "function" as const, name: t.name, description: t.description, parameters: t.input_schema as Record<string, unknown>, strict: t.strict ?? false })),
            },
            { signal },
          )
          .finalResponse();
        const stopReason = openAIStopReason(res);
        const text = stopReason === "refusal" ? `[REFUSED] ${res.output_text}` : res.output_text;
        const toolUses = res.output.flatMap((item) => (item.type === "function_call" ? [{ name: item.name, input: JSON.parse(item.arguments) as unknown }] : []));
        result = { text, toolUses, inputTokens: res.usage?.input_tokens ?? 0, outputTokens: res.usage?.output_tokens ?? 0, ms: Date.now() - started, stopReason };
      } else {
        const res = await anthropicClient(o.model)
          .messages.stream(
            {
              model: modelName(o.model),
              max_tokens: maxTokens,
              system: o.system,
              messages: [{ role: "user", content: o.prompt }],
              tools: o.tools,
              output_config: { effort: o.effort ?? "medium" },
            },
            { signal },
          )
          .finalMessage();
        let text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n");
        if (res.stop_reason === "refusal") text = `[REFUSED${res.stop_details?.category ? `: ${res.stop_details.category}` : ""}] ${text}`;
        const toolUses = res.content.flatMap((b) => (b.type === "tool_use" ? [{ name: b.name, input: b.input }] : []));
        result = { text, toolUses, inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens, ms: Date.now() - started, stopReason: res.stop_reason };
      }
      record(o, label, showCall(result), result.inputTokens, result.outputTokens, result.ms, { stopReason: result.stopReason });
      return result;
    });
    await cache.set(key, result);
    return result;
  }

  /**
   * Structured call: the response is constrained to the Zod schema.
   * `check` can reject a parsed answer (e.g. a score out of range), which triggers the retry.
   */
  async function json<T>(o: CallOpts & { schema: z.ZodType<T>; mock: (attempt: number) => T; check?: (v: T) => string | null }): Promise<T> {
    const maxTokens = o.maxTokens ?? 16000;
    const key = cacheKey(["json", o.model, o.effort ?? "medium", maxTokens, o.system, o.prompt, z.toJSONSchema(o.schema), o.variant ?? null]);
    const hit = await cache.get<JsonResult<T>>(key);
    // Re-check cached answers too, in case the check got stricter since they were saved.
    if (hit && !o.check?.(hit.parsed)) {
      record(o, o.label, JSON.stringify(hit.parsed, null, 2), hit.inputTokens, hit.outputTokens, hit.ms, { stopReason: hit.stopReason, cached: true });
      return hit.parsed;
    }

    const result = await withRetry(o, async (n, label): Promise<JsonResult<T>> => {
      const started = Date.now();
      let parsed: T;
      let inputTokens: number;
      let outputTokens: number;
      let stopReason: string | null = "end_turn";
      const provider = providerOf(o.model);
      if (mock) {
        await mockDelay();
        parsed = o.mock(n);
        inputTokens = Math.round(((o.system?.length ?? 0) + o.prompt.length) / 4);
        outputTokens = Math.round(JSON.stringify(parsed).length / 4);
      } else if (provider === "gemini" || provider === "compat") {
        const res = await chatJson(o, maxTokens);
        stopReason = chatStopReason(res);
        const content = res.choices[0]?.message?.content;
        if (!content) throw new Error(`No structured output (stop_reason: ${stopReason})`);
        parsed = o.schema.parse(JSON.parse(stripFence(content)));
        inputTokens = res.usage?.prompt_tokens ?? 0;
        outputTokens = res.usage?.completion_tokens ?? 0;
      } else if (provider === "openai") {
        const res = await openaiClient(o.model)
          .responses.stream(
            {
              model: modelName(o.model),
              instructions: o.system,
              input: o.prompt,
              max_output_tokens: maxTokens,
              reasoning: { effort: o.effort ?? "medium" },
              text: { format: zodTextFormat(o.schema, "result") },
            },
            { signal },
          )
          .finalResponse();
        stopReason = openAIStopReason(res);
        if (res.output_parsed == null) throw new Error(`No structured output (stop_reason: ${stopReason})`);
        parsed = res.output_parsed as T;
        inputTokens = res.usage?.input_tokens ?? 0;
        outputTokens = res.usage?.output_tokens ?? 0;
      } else {
        // Streamed: the SDK refuses non-streaming requests whose max_tokens could take over 10 minutes.
        const res = await anthropicClient(o.model)
          .messages.stream(
            {
              model: modelName(o.model),
              max_tokens: maxTokens,
              system: o.system,
              messages: [{ role: "user", content: o.prompt }],
              output_config: { effort: o.effort ?? "medium", format: zodOutputFormat(o.schema) },
            },
            { signal },
          )
          .finalMessage();
        if (res.parsed_output == null) throw new Error(`No structured output (stop_reason: ${res.stop_reason})`);
        parsed = res.parsed_output as T;
        inputTokens = res.usage.input_tokens;
        outputTokens = res.usage.output_tokens;
        stopReason = res.stop_reason;
      }
      const ms = Date.now() - started;
      const problem = o.check?.(parsed) ?? null;
      record(o, label, JSON.stringify(parsed, null, 2), inputTokens, outputTokens, ms, problem ? { stopReason, error: `Rejected: ${problem}` } : { stopReason });
      if (problem) throw new LoggedError(`${o.label}: ${problem}`);
      return { parsed, inputTokens, outputTokens, ms, stopReason };
    });
    await cache.set(key, result);
    return result.parsed;
  }

  return { call, json, totals };
}
