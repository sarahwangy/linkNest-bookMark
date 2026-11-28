import { db } from "@/lib/db";

// USD per 1M tokens, input/output. Update when providers change pricing.
const PRICING: Record<string, { input: number; output: number }> = {
  "claude-haiku-4-5-20251001": { input: 1.0, output: 5.0 },
  "claude-sonnet-4-5-20250929": { input: 3.0, output: 15.0 },
  "text-embedding-3-small": { input: 0.02, output: 0 },
};

export function estimateCostUsd(model: string, inputTokens: number, outputTokens: number): number {
  const price = PRICING[model];
  if (!price) return 0;
  return (inputTokens / 1_000_000) * price.input + (outputTokens / 1_000_000) * price.output;
}

interface LogAiCallInput {
  userId?: string | null;
  provider: "anthropic" | "bedrock" | "openai";
  model: string;
  task: "classify" | "chat" | "embedding";
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  baselineModel?: string;
  success?: boolean;
}

export async function logAiCall(input: LogAiCallInput): Promise<void> {
  const costUsd = estimateCostUsd(input.model, input.inputTokens, input.outputTokens);
  try {
    await db.aiCallLog.create({
      data: {
        userId: input.userId ?? null,
        provider: input.provider,
        model: input.model,
        task: input.task,
        inputTokens: input.inputTokens,
        outputTokens: input.outputTokens,
        costUsd,
        latencyMs: input.latencyMs,
        baselineModel: input.baselineModel ?? null,
        success: input.success ?? true,
      },
    });
  } catch {
    // Logging must never break the actual AI call path.
  }
}
