# CCAR：Linknest 分类校验与有限重试

这是独立离线练习，不修改 `lib/claude.ts`，不调用 Claude API，不需要登录或 API key。

## 怎么运行

在本目录执行（需要 Node.js 20+）：

```sh
npm ci --ignore-scripts
npm test
npm run demo
```

测试文件采用 `.check.mjs` 命名，避免被仓库的 Vitest 默认扫描重复收集；本目录用 Node 自带的测试运行器。

## 按顺序读代码

1. `schema.mjs`：`classifyTool.input_schema` 告诉模型需要哪些字段；`ClassifySchema` 用 Zod 在本地检查实际返回值，包括分类枚举、2–5 个标签、小写标签，以及 Other 必须带说明。
2. `classify.mjs`：接收一个 `request` 函数。每次请求后检查工具名、停止原因和参数。失败时把字段路径与原因反馈到下次请求；成功立刻 return；最多请求三次（首次 + 两次重试），用完明确返回失败和次数。
3. `demo.mjs`：模拟两次 Claude 响应，第一次 Other 没说明，第二次补说明。可观察错误如何进入第二次 prompt。模拟函数只演示控制流程，不代表真实模型一定能自行修正。
4. `tests/classify.check.mjs`：覆盖非法类别、标签、Other、修正成功、次数耗尽、缺失/错误工具、截断和请求异常。

## 这一步学什么、还有什么没做

- 对应 Domain 4 的结构化结果、业务校验与有限重试，也涉及可靠性。
- 示例只用 Finance、Shopping、Other 三类；生产分类表及 Uncategorized 回退没有改变。
- 普通 input_schema 和 tool_choice 不等于 strict 输出保证，本实验仍检查实际返回。这里没有接真实 SDK，也没有测试服务端严格输出模式。
- JSON Schema 与 Zod 的基本检查可重叠。Zod 只执行写出的规则，不能自动判断书签实际应属于 Finance 还是 Shopping。
- 这里的 request 接收工具定义，但没有执行分类工具函数；分类结果直接取自 tool_use.input。
- 网络异常单独返回 request_error，本练习不重试网络错误；最多三次限制的是请求次数，不是总耗时保证。
- 下一步：接真实 API 做少量验证，再考虑是否接入正式分类入口。Batch、人工审核、真实分类准确率评估仍未完成。
