import { AnthropicBedrock } from "@anthropic-ai/bedrock-sdk";
import { CHEAP_CHAT_MODEL, type ChatModel } from "./model-router";

let client: AnthropicBedrock | undefined;

export function getBedrockClient(): AnthropicBedrock {
  client ??= new AnthropicBedrock({
    awsRegion: process.env.AWS_REGION || "ap-southeast-2",
  });
  return client;
}

// Keep logical model names in usage records so existing dashboard rows remain comparable.
export function getBedrockModelId(model: ChatModel): string {
  if (model === CHEAP_CHAT_MODEL) {
    return process.env.BEDROCK_HAIKU_MODEL_ID || "au.anthropic.claude-haiku-4-5-20251001-v1:0";
  }
  return process.env.BEDROCK_SONNET_MODEL_ID || "au.anthropic.claude-sonnet-4-5-20250929-v1:0";
}
