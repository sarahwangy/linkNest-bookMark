import { describe, it, expect, vi } from "vitest";
import { classifyBookmark } from "@/lib/claude";

const mockCreate = vi.fn();

vi.mock("@anthropic-ai/bedrock-sdk", () => ({
  AnthropicBedrock: class MockAnthropic {
    messages = { create: mockCreate };
  },
}));

vi.mock("@/lib/ai-logger", () => ({ logAiCall: vi.fn() }));

describe("classifyBookmark", () => {
  it("returns category and tags from Claude", async () => {
    mockCreate.mockResolvedValueOnce({
      content: [{ type: "text", text: '{"category":"Technology","tags":["AI","search"]}' }],
      usage: { input_tokens: 40, output_tokens: 15 },
    });
    const result = await classifyBookmark({
      url: "https://openai.com/blog/gpt-4",
      title: "GPT-4 Technical Report",
      ogDescription: "OpenAI's most capable model",
    });
    expect(mockCreate).toHaveBeenLastCalledWith(expect.objectContaining({
      model: process.env.BEDROCK_HAIKU_MODEL_ID || "au.anthropic.claude-haiku-4-5-20251001-v1:0",
    }));
    expect(result.category).toBe("Technology");
    expect(result.tags).toEqual(["AI", "search"]);
  });

  it("returns fallback on parse error", async () => {
    mockCreate.mockResolvedValueOnce({
      content: [{ type: "text", text: "not json" }],
      usage: { input_tokens: 40, output_tokens: 3 },
    });
    const result = await classifyBookmark({ url: "https://example.com", title: "Test" });
    expect(result.category).toBe("Uncategorized");
    expect(result.tags).toEqual([]);
  });
});
