import test from 'node:test';
import assert from 'node:assert/strict';
import { ClassifySchema } from '../schema.mjs';
import { classifyWithRetry } from '../classify.mjs';

const bookmark = { url: 'https://example.com', title: 'A bookmark' };
const valid = { category: 'Finance', tags: ['money', 'budget'], other_detail: '' };
const response = input => ({ stop_reason: 'tool_use', content: [
  { type: 'tool_use', name: 'classify_bookmark', input },
] });

for (const [name, data] of [
  ['非法分类', { ...valid, category: 'Wrong' }],
  ['标签不足', { ...valid, tags: ['money'] }],
  ['标签过多', { ...valid, tags: Array(6).fill('money') }],
  ['标签大小写', { ...valid, tags: ['Money', 'budget'] }],
  ['Other 缺少说明', { ...valid, category: 'Other', other_detail: '  ' }],
]) {
  test(name, () => assert.equal(ClassifySchema.safeParse(data).success, false));
}
test('有说明的 Other 合法', () => {
  assert.equal(ClassifySchema.safeParse({ ...valid, category: 'Other', other_detail: '艺术' }).success, true);
});
test('首次成功立即返回，不再调用', async () => {
  let calls = 0;
  const result = await classifyWithRetry(bookmark, async () => { calls++; return response(valid); });
  assert.equal(calls, 1);
  assert.deepEqual(result, { ok: true, attempts: 1, data: valid });
});
test('错误路径和原因反馈给下一次；修正后成功', async () => {
  const requests = [];
  const result = await classifyWithRetry(bookmark, async request => {
    requests.push(request);
    return response(request.attempt === 1 ? { ...valid, category: 'Other' } : valid);
  });
  assert.equal(result.attempts, 2);
  assert.equal(result.ok, true);
  assert.match(requests[1].messages[0].content, /other_detail.*必须填写/);
  assert.match(requests[1].messages[0].content, /https:\/\/example.com/);
});
test('三次失败返回实际次数，不返回 Uncategorized', async () => {
  let calls = 0;
  const result = await classifyWithRetry(bookmark, async () => { calls++; return response({ ...valid, tags: [] }); });
  assert.equal(calls, 3);
  assert.equal(result.ok, false);
  assert.equal(result.attempts, 3);
  assert.equal(result.errors.length, 3);
  assert.equal(result.kind, 'validation_failed');
  assert.equal('data' in result, false);
});
for (const [name, bad] of [
  ['没有工具块', { stop_reason: 'tool_use', content: [] }],
  ['工具名不符', { stop_reason: 'tool_use', content: [{ type: 'tool_use', name: 'wrong', input: valid }] }],
  ['输出被截断', { ...response(valid), stop_reason: 'max_tokens' }],
]) {
  test(`${name}也消耗次数`, async () => {
    let calls = 0;
    const result = await classifyWithRetry(bookmark, async () => { calls++; return bad; });
    assert.equal(result.ok, false);
    assert.equal(calls, 3);
    assert.equal(result.attempts, 3);
  });
}
test('请求异常和校验失败分别报告', async () => {
  const result = await classifyWithRetry(bookmark, async () => { throw new Error('offline'); });
  assert.equal(result.kind, 'request_error');
  assert.equal(result.attempts, 1);
});
test('拒绝无界或非法重试设置', async () => {
  await assert.rejects(classifyWithRetry(bookmark, async () => response(valid), { maxAttempts: 100 }), RangeError);
});
