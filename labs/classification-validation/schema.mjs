import { z } from 'zod';

// 练习只使用三个类别，不替换正式产品的分类列表。
export const categories = ['Finance', 'Shopping', 'Other'];
export const classifyTool = {
  name: 'classify_bookmark',
  description: 'Classify a bookmark using the lab categories.',
  input_schema: {
    type: 'object',
    properties: {
      category: { type: 'string', enum: categories },
      tags: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 5 },
      other_detail: { type: 'string' },
    },
    required: ['category', 'tags', 'other_detail'],
    additionalProperties: false,
  },
};

export const ClassifySchema = z.object({
  category: z.enum(categories),
  tags: z.array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, '标签需为小写单词或连字符词'))
    .min(2).max(5),
  other_detail: z.string(),
}).strict().refine(
  data => data.category !== 'Other' || data.other_detail.trim().length > 0,
  { path: ['other_detail'], message: '选择 Other 时，必须填写分类说明' },
);
