import { classifyWithRetry } from './classify.mjs';

const responses = [
  { category: 'Other', tags: ['art', 'exhibition'], other_detail: '' },
  { category: 'Other', tags: ['art', 'exhibition'], other_detail: '艺术展览，不属于金融或购物' },
];
const result = await classifyWithRetry(
  { url: 'https://example.com/exhibition', title: 'Art exhibition' },
  async ({ attempt, messages }) => {
    console.log(`\n第 ${attempt} 次请求：\n${messages[0].content}`);
    return { stop_reason: 'tool_use', content: [{
      type: 'tool_use', name: 'classify_bookmark', input: responses[attempt - 1],
    }] };
  },
);
console.log('\n最终结果：', JSON.stringify(result, null, 2));
