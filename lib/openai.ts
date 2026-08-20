import OpenAI from "openai";
import { logAiCall } from "@/lib/ai-logger";

function getClient() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const client = getClient();
  const model = "text-embedding-3-small";
  const start = Date.now();
  const response = await client.embeddings.create({
    model,
    input: text.slice(0, 8000),
  });
  void logAiCall({
    provider: "openai",
    model,
    task: "embedding",
    inputTokens: response.usage?.total_tokens ?? 0,
    outputTokens: 0,
    latencyMs: Date.now() - start,
  });
  return response.data[0].embedding;
}
