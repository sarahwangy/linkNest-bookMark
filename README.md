<img src="assets/readme/hero.svg" width="100%" alt="Linknest — an AI-organized home for the bookmarks you never look at again" />

<br />

<p align="center">
  <img src="assets/ScreenShot_2026-08-24_224047_421.png" width="49%" alt="Linknest dashboard: 971 bookmarks, 74 dead links found, category breakdown" />
  <img src="assets/ScreenShot_2026-08-24_224007_657.png" width="49%" alt="Linknest tags page: hundreds of AI-generated tags with real counts, browsable by topic" />
</p>

## What it is

Most bookmark managers are just a longer list. Linknest is what happens after you import that list: every bookmark gets an AI-generated tag, near-duplicates get flagged, dead links get caught automatically, and you can search for what you meant instead of what you typed.

It's a real, deployed personal tool currently organizing 971 bookmarks across 2 accounts — not a demo dataset.

## Why it's different

**Semantic search, not string matching.** Bookmarks are embedded and stored in Postgres via `pgvector`, so "that AI pricing thing I saved" finds the right link even if the title never said "pricing."

**Cost-aware AI routing.** Not every bookmark needs a frontier model to classify. Linknest routes simple tagging calls to cheaper models and reserves stronger ones for harder cases — the AI Usage dashboard tracks the actual dollars saved per run, not a theoretical estimate.

<p align="center">
  <img src="assets/ScreenShot_2026-08-24_224033_646.png" width="70%" alt="AI Usage dashboard: cost by model, latency, and dollars saved by routing, tracked over the last 30 days" />
</p>

**It watches its own link rot.** A background scanner checks every saved URL and surfaces the ones that have gone dark — 74 found out of 971 on the first real run.

**A self-hosted classifier, benchmarked, not assumed.** A fine-tuned DistilBERT model runs alongside the Claude-based pipeline for comparison — 37x faster per call, with the accuracy tradeoff measured and documented rather than hand-waved.

## How it works

```
Chrome bookmarks
      │  import
      ▼
 ┌─────────────┐     ┌────────────────────┐
 │  Inngest    │────▶│  Classification /   │
 │  background │     │  tagging pipeline   │
 │  jobs       │     │  (cost-aware router) │
 └─────────────┘     └──────────┬─────────┘
                                 ▼
                   ┌────────────────────────┐
                   │ Postgres + pgvector     │
                   │ embeddings · dedupe     │
                   │ dead-link status        │
                   └──────────┬──────────────┘
                              ▼
                    Next.js app · search,
                    tags, timeline, AI chat
```

- **Frontend/app:** Next.js (App Router), Tailwind, `shadcn` components
- **Background processing:** [Inngest](https://www.inngest.com/) — bookmark import, tagging, dead-link scans run as durable background jobs, not blocking requests
- **Data:** Postgres (Neon) via Prisma, `pgvector` for embeddings
- **AI:** Claude on Amazon Bedrock for classification and chat, with routing between Haiku and Sonnet, and OpenAI for embeddings; a self-hosted fine-tuned DistilBERT classifier benchmarked as an alternative path
- **Auth:** NextAuth (Google OAuth)

## Getting started

```bash
git clone https://github.com/sarahwangy/linkNest-bookMark.git
cd linkNest-bookMark
npm install          # also runs `prisma generate`
cp .env.example .env # fill in DATABASE_URL, NEXTAUTH_*, GOOGLE_*, INNGEST_*, OPENAI_API_KEY and AWS settings
npm run dev          # http://localhost:3008
```

Needs a Postgres database with the `pgvector` extension enabled (Neon supports this out of the box), an Inngest account for background jobs, an OpenAI API key for embeddings, and server-side AWS credentials for Bedrock.

Locally, use an AWS CLI profile (set `AWS_PROFILE` before starting Next.js). On AWS, use the application's IAM role. It needs `bedrock:InvokeModel` for classification and `bedrock:InvokeModelWithResponseStream` for chat, scoped to the configured inference profiles and their destination models. For first-time Claude 4.5 access, complete Anthropic’s use-case form in the Bedrock model catalog and verify model access before running the app or backfill. See the [AWS model access guide](https://docs.aws.amazon.com/bedrock/latest/userguide/model-access.html).

The branch defaults to Sydney (`ap-southeast-2`) with Australian Haiku 4.5 and Sonnet 4.5 inference profiles. Set `AWS_REGION`, `BEDROCK_HAIKU_MODEL_ID`, and `BEDROCK_SONNET_MODEL_ID` together when targeting another region or model setup. AI usage continues to group historical and Bedrock calls by logical model and shows token-based cost estimates.

## Testing

```bash
npm run test        # vitest
```

## License

MIT — see [LICENSE](LICENSE).
