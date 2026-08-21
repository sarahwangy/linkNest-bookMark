import Anthropic from "@anthropic-ai/sdk";
import { logAiCall } from "@/lib/ai-logger";
import { CHEAP_CHAT_MODEL } from "@/lib/model-router";

function getClient(): Anthropic {
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

const CATEGORIES = [
  "Technology", "Science", "Business", "Finance", "Health", "Entertainment",
  "Sports", "Politics", "Education", "Design", "Food", "Travel",
  "News", "Reference", "Shopping", "Social", "Productivity", "Uncategorized",
];

export interface ClassifyResult {
  category: string;
  tags: string[];
}

export async function classifyBookmark(input: {
  url: string;
  title: string;
  ogDescription?: string | null;
}): Promise<ClassifyResult> {
  const prompt = `Classify this bookmark. Return ONLY valid JSON, no markdown.

URL: ${input.url}
Title: ${input.title}
${input.ogDescription ? `Description: ${input.ogDescription}` : ""}

Categories: ${CATEGORIES.join(", ")}

Respond with exactly:
{"category": "<one of the categories above>", "tags": ["<tag1>", "<tag2>", "<tag3>"]}

Rules:
- category must be one of the listed categories
- tags: 2-5 lowercase single-word or hyphenated descriptors
- no explanation, no markdown, only JSON`;

  const start = Date.now();
  try {
    const msg = await getClient().messages.create({
      model: CHEAP_CHAT_MODEL,
      max_tokens: 128,
      messages: [{ role: "user", content: prompt }],
    });
    void logAiCall({
      provider: "anthropic",
      model: CHEAP_CHAT_MODEL,
      task: "classify",
      inputTokens: msg.usage.input_tokens,
      outputTokens: msg.usage.output_tokens,
      latencyMs: Date.now() - start,
    });
    const rawText = msg.content[0].type === "text" ? msg.content[0].text.trim() : "";
    // Claude sometimes wraps the JSON in a ```json ... ``` fence despite the
    // prompt saying not to — strip it before parsing instead of silently
    // falling back to Uncategorized on every fenced response.
    const text = rawText.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "").trim();
    const parsed = JSON.parse(text) as { category: string; tags: string[] };
    return {
      category: CATEGORIES.includes(parsed.category) ? parsed.category : "Uncategorized",
      tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 5) : [],
    };
  } catch {
    void logAiCall({
      provider: "anthropic",
      model: CHEAP_CHAT_MODEL,
      task: "classify",
      inputTokens: 0,
      outputTokens: 0,
      latencyMs: Date.now() - start,
      success: false,
    });
    return { category: "Uncategorized", tags: [] };
  }
}
