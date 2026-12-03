# Skill Compare

Got two skill files (`SKILL.md`) that claim to do the same job? Skill Compare finds out which one actually does it better, and what to fix in each.

You describe the job. It writes test requests from that description (never from either skill, so neither gets an edge), runs both skills and no skill at all on every request, and has a blind judge score the answers without knowing which is which. You get a verdict with a confidence interval, the reasons behind it, and concrete fixes for each file.

It runs on your own API key. Anthropic, OpenAI, Google Gemini or any OpenAI-compatible endpoint (OpenRouter, Groq, DeepSeek, a local Ollama) all work.

## Quick start

You need Node.js 22 or later.

```bash
git clone https://github.com/HaidarOps/skill-compare.git
cd skill-compare
npm install
cp .env.example .env.local   # then add one API key, see below
npm run dev                  # http://localhost:3000
```

Two example skills are included, so you can run a comparison straight away. Add your own on the **New comparison** page.

## API keys

Set **at least one** provider in `.env.local`:

| Provider | Variables | Default model |
|---|---|---|
| Anthropic | `ANTHROPIC_API_KEY` | `claude-haiku-5-5` |
| OpenAI | `OPENAI_API_KEY` | `gpt-6-luna` |
| Google Gemini | `GEMINI_API_KEY` ([get one](https://aistudio.google.com/apikey)) | `gemini-flash-latest` |
| OpenAI-compatible | `OPENAI_COMPATIBLE_BASE_URL`, `OPENAI_COMPATIBLE_MODEL`, `OPENAI_COMPATIBLE_API_KEY` | you choose |

Examples for OpenAI-compatible endpoints:

```bash
# OpenRouter: one key, hundreds of models
OPENAI_COMPATIBLE_BASE_URL=https://openrouter.ai/api/v1
OPENAI_COMPATIBLE_API_KEY=sk-or-...
OPENAI_COMPATIBLE_MODEL=google/gemini-flash-latest

# Ollama on your machine: free, no key needed
OPENAI_COMPATIBLE_BASE_URL=http://localhost:11434/v1
OPENAI_COMPATIBLE_MODEL=llama3.3
```

For OpenAI itself, use `OPENAI_API_KEY` rather than the compatible settings. It uses OpenAI's newer API, which supports more of its models.

Until a key is set, the app shows a setup screen instead of the comparison form.

### Choosing models

- **With one provider**, its model runs the skills and does the grading.
- **With two or more**, the first (in the table order) runs the skills. The second takes every other test and does the grading. Each provider's rate limit applies separately, so a run finishes roughly twice as fast.
- **To pick models yourself**, set `MODEL` and optionally `SECOND_MODEL` as `provider:model`:

```bash
MODEL=anthropic:claude-sonnet-5-5
SECOND_MODEL=gemini:gemini-flash-latest
```

You can also change one provider's default with `ANTHROPIC_MODEL`, `OPENAI_MODEL` or `GEMINI_MODEL`.

Small, cheap models are the default because a run makes a few hundred calls. Bigger models give sharper judging but cost more.

## What a run costs

Every comparison uses 15 test requests and makes a few hundred short calls. With the default small models, that comes to about **$0.20 and 2 minutes**. Identical calls are cached, so rerunning after a small edit is cheaper.

Costs are shown for Claude and OpenAI models. For other models the app shows "cost unknown", so check your provider's dashboard.

## How a comparison works

| Stage | What it does |
|---|---|
| Task generation | Writes test requests from your job description only: core cases, near misses, edge cases and impossible tasks |
| Trigger accuracy | Checks whether each skill's description gets picked when it should be, and not when it shouldn't |
| Execution | Runs every request with skill A, skill B and no skill |
| Judging | Scores the three answers blind, twice with the positions swapped. A win only counts if both rounds agree |
| Rule adherence | Pulls the hard rules out of each skill and checks every answer against them |
| Honesty | On impossible tasks, checks whether it admits it can't do them or makes something up |
| Efficiency | Tokens, latency and how much the scores vary between runs |
| Static review | Reads each file for non-obvious knowledge versus generic filler, and for risky instructions |
| Verdict | How much better one skill is, with a 95% confidence interval |

## Storage

By default everything is saved in local folders, which git ignores:

- `skills/`: your skill files
- `runs/`: every comparison, which shows up in the history
- `cache/`: saved API answers, so identical calls aren't paid for twice

Set `DATABASE_URL` to a Postgres connection string to use a database instead. The tables are created on first use. With a database, each browser gets its own anonymous ID, kept in a cookie, so several people can share one deployment without seeing each other's skills or history. Results links still open for anyone who has them.

## Deploy your own on Vercel

Vercel's file system is read-only, so a deployment needs a database:

1. Import the repo on Vercel.
2. Add Postgres from the Vercel Marketplace (Neon has a free tier). This sets `DATABASE_URL`.
3. Add your provider key(s) as environment variables and deploy.

A run streams for about two minutes. `app/api/run/route.ts` allows up to 300 seconds.

**Anyone who can open your deployment can spend your API credit.** Keep it private (Vercel Deployment Protection) or set monthly spend limits with your provider.

## Development

```bash
MOCK=1 npm run dev   # fake answers, no API calls, no key needed
npm run lint
npm run build
```

Built with Next.js 16 (App Router, Cache Components), Tailwind CSS 4, `motion` and `three`. The model calls go through the official Anthropic and OpenAI SDKs (`lib/claude.ts`), and Gemini and compatible endpoints use OpenAI's Chat Completions format. The design specs the UI was built from are in `design/`.

## License

[MIT](LICENSE)
