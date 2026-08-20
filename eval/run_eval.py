"""
RAGAS evaluation harness for Linknest's /api/chat RAG pipeline.

Standalone Python script, deliberately NOT integrated into the Next.js app —
run it manually against a live deployment (local or prod) to score the
retrieval-augmented chat feature on faithfulness, answer relevancy, and
context precision.

Usage:
    pip install -r requirements.txt
    export LINKNEST_BASE_URL=http://localhost:3008   # or your prod URL
    export LINKNEST_API_TOKEN=lnk_...                # create one in Settings
    export OPENAI_API_KEY=sk-...                     # used as the RAGAS judge
    python run_eval.py
"""

import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

import httpx
from datasets import Dataset
from dotenv import load_dotenv

load_dotenv()

BASE_URL = os.environ.get("LINKNEST_BASE_URL", "http://localhost:3008")
API_TOKEN = os.environ.get("LINKNEST_API_TOKEN")
QUESTIONS_FILE = Path(__file__).parent / "questions.json"
REPORTS_DIR = Path(__file__).parent / "reports"

if not API_TOKEN:
    sys.exit(
        "LINKNEST_API_TOKEN is not set. Create one in Settings > API Tokens "
        "and export it before running this script."
    )


def call_chat(question: str) -> tuple[str, list[dict]]:
    """POST to /api/chat, parse the SSE stream, return (answer_text, citations)."""
    answer = ""
    citations: list[dict] = []

    with httpx.Client(timeout=60) as client:
        with client.stream(
            "POST",
            f"{BASE_URL}/api/chat",
            headers={"Authorization": f"Bearer {API_TOKEN}"},
            json={"message": question},
        ) as response:
            response.raise_for_status()
            for line in response.iter_lines():
                if not line.startswith("data: "):
                    continue
                payload = json.loads(line[len("data: "):])
                if payload["type"] == "citations":
                    citations = payload["citations"]
                elif payload["type"] == "text":
                    answer += payload["text"]

    return answer, citations


def citations_to_contexts(citations: list[dict]) -> list[str]:
    return [f"{c.get('title') or 'Untitled'} — {c['url']}" for c in citations]


def strip_citation_markers(text: str) -> str:
    """RAGAS scores prose; [1][2]-style citation markers just add noise."""
    return re.sub(r"\[\d+\]", "", text).strip()


def main() -> None:
    questions = json.loads(QUESTIONS_FILE.read_text())

    rows = []
    print(f"Running {len(questions)} questions against {BASE_URL}/api/chat ...")
    for i, q in enumerate(questions, 1):
        print(f"  [{i}/{len(questions)}] {q['question'][:70]}")
        answer, citations = call_chat(q["question"])
        contexts = citations_to_contexts(citations)
        rows.append(
            {
                "question": q["question"],
                "answer": strip_citation_markers(answer),
                "contexts": contexts if contexts else ["(no bookmarks retrieved)"],
                "expected_route": q.get("expected_route", "unknown"),
            }
        )

    dataset = Dataset.from_list(
        [{"question": r["question"], "answer": r["answer"], "contexts": r["contexts"]} for r in rows]
    )

    # Imported here so a missing OPENAI_API_KEY fails fast above, not mid-import.
    from ragas import evaluate
    from ragas.metrics import answer_relevancy, context_precision, faithfulness

    print("Scoring with RAGAS (faithfulness, answer_relevancy, context_precision) ...")
    result = evaluate(
        dataset,
        metrics=[faithfulness, answer_relevancy, context_precision],
    )
    scores_df = result.to_pandas()

    REPORTS_DIR.mkdir(exist_ok=True)
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")

    per_question = []
    for i, row in enumerate(rows):
        score_row = scores_df.iloc[i]
        per_question.append(
            {
                **row,
                "faithfulness": float(score_row["faithfulness"]),
                "answer_relevancy": float(score_row["answer_relevancy"]),
                "context_precision": float(score_row["context_precision"]),
            }
        )

    aggregate = {
        "faithfulness": float(scores_df["faithfulness"].mean()),
        "answer_relevancy": float(scores_df["answer_relevancy"].mean()),
        "context_precision": float(scores_df["context_precision"].mean()),
    }

    json_path = REPORTS_DIR / f"{timestamp}.json"
    json_path.write_text(json.dumps({"aggregate": aggregate, "per_question": per_question}, indent=2))

    md_path = REPORTS_DIR / f"{timestamp}.md"
    md_lines = [
        f"# RAGAS eval — {timestamp}",
        "",
        f"Target: `{BASE_URL}/api/chat`  ·  {len(rows)} questions",
        "",
        "## Aggregate scores",
        "",
        "| Metric | Score |",
        "|---|---|",
        f"| Faithfulness | {aggregate['faithfulness']:.3f} |",
        f"| Answer Relevancy | {aggregate['answer_relevancy']:.3f} |",
        f"| Context Precision | {aggregate['context_precision']:.3f} |",
        "",
        "## Per-question",
        "",
        "| Route | Faithfulness | Relevancy | Precision | Question |",
        "|---|---|---|---|---|",
    ]
    for row in per_question:
        md_lines.append(
            f"| {row['expected_route']} | {row['faithfulness']:.2f} | {row['answer_relevancy']:.2f} "
            f"| {row['context_precision']:.2f} | {row['question'][:60]} |"
        )
    md_path.write_text("\n".join(md_lines) + "\n")

    print(f"\nAggregate: {aggregate}")
    print(f"Wrote {json_path}")
    print(f"Wrote {md_path}")


if __name__ == "__main__":
    main()
