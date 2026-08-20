# Linknest RAG Eval (RAGAS)

Standalone Python eval harness for the `/api/chat` RAG pipeline (pgvector
semantic search + Claude generation). Kept out of the Next.js app on purpose —
this is run manually, not on every deploy.

## Metrics

- **Faithfulness** — does the answer stick to what's actually in the retrieved bookmarks, or does it hallucinate?
- **Answer Relevancy** — does the answer actually address the question asked?
- **Context Precision** — of the bookmarks retrieved, how many were actually relevant?

`context_recall` is intentionally skipped — it requires hand-labeled ground-truth answers, which this eval set doesn't have yet.

## Setup

```bash
cd eval
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
```

Create an API token in Linknest under **Settings > API Tokens**, then:

```bash
export LINKNEST_BASE_URL=http://localhost:3008   # or your prod URL
export LINKNEST_API_TOKEN=lnk_...
export OPENAI_API_KEY=sk-...                      # used as the RAGAS judge model
```

## Run

```bash
python run_eval.py
```

Writes a dated report to `reports/<timestamp>.json` and `reports/<timestamp>.md`.
Commit the reports you want to keep as evidence of eval runs over time — this
is meant to accumulate a track record, not just prove the harness works once.

## Extending

`questions.json` is tagged with `expected_route` (`cheap`/`strong`) mirroring
`lib/model-router.ts`'s routing categories, so a future run can cross-reference
scores against which model actually answered (via the `AiCallLog` table) to
check whether routing to the cheap model costs any quality.
