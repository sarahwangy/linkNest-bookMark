import { ClassifySchema, classifyTool } from './schema.mjs';

// request 由调用方传入。本练习使用模拟函数，不访问 Claude API。
export async function classifyWithRetry(bookmark, request, { maxAttempts = 3 } = {}) {
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 3) {
    throw new RangeError('maxAttempts 必须是 1–3 的整数');
  }
  const errors = [];
  const originalPrompt = `Classify this bookmark.\nURL: ${bookmark.url}\nTitle: ${bookmark.title}`;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const feedback = errors.length
      ? `\nPrevious response failed validation: ${errors.at(-1)}\nCorrect this issue.` : '';
    let response;
    try {
      response = await request({
        attempt,
        tools: [classifyTool],
        tool_choice: { type: 'tool', name: classifyTool.name },
        messages: [{ role: 'user', content: originalPrompt + feedback }],
      });
    } catch (error) {
      // API/网络故障不伪装成校验失败；本实验不另外重试网络故障。
      return { ok: false, attempts: attempt, kind: 'request_error',
        reason: error instanceof Error ? error.message : String(error), errors };
    }
    const calls = response?.content?.filter(block => block.type === 'tool_use') ?? [];
    if (response?.stop_reason !== 'tool_use') {
      errors.push(`Expected tool_use stop reason; received ${response?.stop_reason ?? 'missing'}`);
      continue; // 这次请求已经发生，仍计入尝试次数。
    }
    if (calls.length !== 1 || calls[0].name !== classifyTool.name) {
      errors.push('Expected exactly one classify_bookmark tool_use block');
      continue;
    }
    const result = ClassifySchema.safeParse(calls[0].input);
    if (result.success) return { ok: true, attempts: attempt, data: result.data };
    errors.push(result.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`).join('; '));
  }
  return { ok: false, attempts: maxAttempts, kind: 'validation_failed',
    reason: errors.at(-1), errors };
}
