export const CHEAP_CHAT_MODEL = "claude-haiku-4-5-20251001";
export const STRONG_CHAT_MODEL = "claude-sonnet-4-5-20250929";

export type ChatModel = typeof CHEAP_CHAT_MODEL | typeof STRONG_CHAT_MODEL;

const COMPLEX_SIGNALS = [
  /\bcompare\b/i,
  /\bwhy\b/i,
  /\bexplain\b/i,
  /\bsummarize\b/i,
  /\banalyz/i,
  /\brecommend/i,
  /\bpros? and cons?\b/i,
  /\btrade-?offs?\b/i,
];

const SIMPLE_LOOKUP_SIGNALS = [
  /^find\b/i,
  /^show\b/i,
  /^list\b/i,
  /^search\b/i,
  /^what('s| is) my\b/i,
];

const LONG_MESSAGE_THRESHOLD = 220;
const MANY_QUESTIONS_THRESHOLD = 2;

/**
 * Routes a chat message to a cheap model for simple lookups/short questions,
 * and to the stronger model for multi-part or analytical requests. Heuristic,
 * not a classifier call — keeps routing itself free.
 */
export function routeChatModel(message: string): { model: ChatModel; reason: string } {
  const trimmed = message.trim();
  const questionMarks = (trimmed.match(/\?/g) ?? []).length;

  if (SIMPLE_LOOKUP_SIGNALS.some((re) => re.test(trimmed)) && trimmed.length < LONG_MESSAGE_THRESHOLD) {
    return { model: CHEAP_CHAT_MODEL, reason: "simple-lookup" };
  }

  if (COMPLEX_SIGNALS.some((re) => re.test(trimmed))) {
    return { model: STRONG_CHAT_MODEL, reason: "analytical-keyword" };
  }

  if (trimmed.length > LONG_MESSAGE_THRESHOLD) {
    return { model: STRONG_CHAT_MODEL, reason: "long-message" };
  }

  if (questionMarks >= MANY_QUESTIONS_THRESHOLD) {
    return { model: STRONG_CHAT_MODEL, reason: "multi-part-question" };
  }

  return { model: CHEAP_CHAT_MODEL, reason: "default-short-query" };
}
