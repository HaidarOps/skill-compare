import type { ReactNode } from "react";
import { IndexChip, MonoLabel } from "../ui/badge";
import { ButtonLink } from "../ui/button";

export const REPO_URL = "https://github.com/HaidarOps/skill-compare";

const PROVIDERS = [
  { name: "Anthropic", env: "ANTHROPIC_API_KEY=sk-ant-…" },
  { name: "OpenAI", env: "OPENAI_API_KEY=sk-…" },
  { name: "Google Gemini", env: "GEMINI_API_KEY=…" },
  { name: "OpenRouter, Groq, Ollama…", env: "OPENAI_COMPATIBLE_BASE_URL=…\nOPENAI_COMPATIBLE_API_KEY=…\nOPENAI_COMPATIBLE_MODEL=…" },
];

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 border-t border-border py-6">
      <IndexChip n={n} />
      <div className="min-w-0 space-y-3">
        <h2 className="font-semibold">{title}</h2>
        {children}
      </div>
    </li>
  );
}

const Code = ({ children }: { children: string }) => <pre className="overflow-x-auto rounded-lg bg-surface-sunk px-4 py-3 font-mono text-[13px] leading-relaxed">{children}</pre>;

/** Shown instead of the app when the server has no model provider set up. */
export function SetupNeeded() {
  return (
    <main className="container-page flex-1 py-14">
      <div className="max-w-3xl space-y-8">
        <div className="space-y-4">
          <MonoLabel>[ Setup ]</MonoLabel>
          <h1 className="text-h1 font-semibold">Add your API key to start comparing</h1>
          <p className="text-lead text-muted-fg">
            Skill Compare runs on your own AI key, so you only pay for your own runs (about $0.20 each with a small model). Any one of the providers below is enough.
          </p>
        </div>
        <ol>
          <Step n={1} title="Create your env file">
            <p className="text-[15px] text-muted-fg">In the project folder:</p>
            <Code>cp .env.example .env.local</Code>
          </Step>
          <Step n={2} title="Add a key for one provider">
            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
              {PROVIDERS.map((p) => (
                <div key={p.name} className="grid gap-2 bg-surface px-4 py-3 sm:grid-cols-[12rem_1fr] sm:items-start">
                  <span className="text-sm font-medium">{p.name}</span>
                  <code className="whitespace-pre-wrap break-all font-mono text-[13px] text-muted-fg">{p.env}</code>
                </div>
              ))}
            </div>
            <p className="text-sm text-muted-fg">Two providers make runs faster: the work is split between them, so each one&apos;s rate limit matters less.</p>
          </Step>
          <Step n={3} title="Restart the server">
            <Code>npm run dev</Code>
            <p className="text-sm text-muted-fg">
              Just trying the app out? <code className="font-mono text-[13px]">MOCK=1</code> runs it with fake answers and no key.
            </p>
          </Step>
        </ol>
        <ButtonLink href={REPO_URL} target="_blank" rel="noreferrer" variant="outline" size="lg">
          Read the setup guide on GitHub
        </ButtonLink>
      </div>
    </main>
  );
}
