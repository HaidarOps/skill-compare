import { providerOf, type ModelId, type Provider, type Settings } from "./types";

/** Gemini's OpenAI-compatible endpoint. */
export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai/";

/** Cheap, fast default per provider. Compat has none: OPENAI_COMPATIBLE_MODEL names it. */
const DEFAULT_MODEL: Record<Provider, () => string | undefined> = {
  anthropic: () => process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
  openai: () => process.env.OPENAI_MODEL || "gpt-6-luna",
  gemini: () => `gemini:${process.env.GEMINI_MODEL || "gemini-flash-latest"}`,
  compat: () => (process.env.OPENAI_COMPATIBLE_MODEL ? `compat:${process.env.OPENAI_COMPATIBLE_MODEL}` : undefined),
};

/** Providers with credentials set, in order of preference. */
export function configuredProviders(): Provider[] {
  const env = process.env;
  const has: Record<Provider, boolean> = {
    anthropic: !!env.ANTHROPIC_API_KEY,
    openai: !!env.OPENAI_API_KEY,
    gemini: !!env.GEMINI_API_KEY,
    // Local servers like Ollama need no key, so the base URL and model are what count.
    compat: !!env.OPENAI_COMPATIBLE_BASE_URL && !!env.OPENAI_COMPATIBLE_MODEL,
  };
  return (Object.keys(has) as Provider[]).filter((p) => has[p]);
}

/** A model string from MODEL / SECOND_MODEL, or null if its provider has no credentials. */
function override(value: string | undefined, providers: Provider[]): ModelId | null {
  if (!value) return null;
  if (!providers.includes(providerOf(value))) throw new Error(`${value} needs ${providerOf(value)} credentials in .env.local`);
  return value;
}

/**
 * The models a run uses, from whichever keys are set. With one provider it does everything. With two, every
 * second test runs on the second one and it does the grading, so the two rate limits add up.
 * Null when no provider is set up.
 */
export function resolveModels(): Pick<Settings, "runnerModel" | "shareRunsWith" | "judgeModel" | "checkerModel"> | null {
  const providers = configuredProviders();
  const defaults = providers.map((p) => DEFAULT_MODEL[p]()).filter((m): m is string => !!m);
  const first = override(process.env.MODEL, providers) ?? defaults[0];
  if (!first) return null;
  const picked = override(process.env.SECOND_MODEL, providers) ?? defaults.find((m) => providerOf(m) !== providerOf(first)) ?? null;
  const second = picked === first ? null : picked;
  const grader = second ?? first;
  return { runnerModel: first, shareRunsWith: second, judgeModel: grader, checkerModel: grader };
}
