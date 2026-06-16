# Linknest 开发时间轴

## 表格总览

| 日期 | 解决的问题 / 完成的功能 | 使用的技术 |
|------|------------------------|-----------|
| 2026-05-28 | 项目初始化，搭建基础架构：Next.js 16 + Prisma + Neon PostgreSQL + NextAuth v5 | Next.js 16 App Router, Prisma 7, Neon (PostgreSQL), NextAuth v5, Tailwind CSS |
| 2026-05-29 | Chrome Extension 开发：书签同步、Popup UI、Token 认证 | Chrome Extension MV3, TypeScript, chrome.storage API |
| 2026-05-30 | 修复 CORS 问题：Extension 无法连接服务器（"Could not reach server"） | CORS Headers, OPTIONS preflight, Access-Control-Allow-Origin |
| 2026-05-31 | Dashboard 基础版：KPI 卡片、账号分布柱状图、分类饼图、增长曲线 | Recharts, Server Components, Prisma aggregation |
| 2026-06-01 | 书签列表页：搜索、多维过滤（账号/分类/文件夹/日期）、分页 | Prisma where filters, URL searchParams, Next.js server components |
| 2026-06-02 | 修复 Inngest 崩溃问题（INNGEST_EVENT_KEY 未配置导致同步失败） | Inngest, try/catch, 错误边界处理 |
| 2026-06-03 | Activity Heatmap 增强：动态高度、支持多年数据、点击跳转到对应日期书签 | react-calendar-heatmap, Next.js router.push, 动态 SVG 高度 |
| 2026-06-04 | Dashboard 新增组件：Top Folders 排行、Recent Bookmarks 列表、Most Visited 排行 | Server Components, Prisma orderBy/groupBy |
| 2026-06-04 | 图表可点击交互：柱状图/饼图点击跳转到对应过滤书签列表 | Recharts onClick, Next.js router, URL params |
| 2026-06-05 | 修复导航栏搜索（登录用户搜索 401 错误）：将 /api/search 加入白名单 | NextAuth v5 middleware, proxy.ts, PUBLIC_API whitelist |
| 2026-06-05 | Dead Links 检测页面：并发 HEAD 请求检测死链、SSE 实时进度条 | Server-Sent Events, ReadableStream, fetch HEAD requests, 并发控制 |
| 2026-06-06 | Deduplicate 页面：检测重复书签、保留最新/最旧策略、批量软删除 | Prisma groupBy, having._count.gt(1), soft delete |
| 2026-06-06 | Import 页面：上传 Chrome 书签 HTML 文件导入 | cheerio HTML 解析, multipart/form-data, Prisma upsert |
| 2026-06-07 | Timeline 页面：按年/月浏览书签历史 | Server Components, Date grouping, year/month URL params |
| 2026-06-07 | AI Enrichment：分类、打标签、Settings 页面一键运行 + SSE 进度 | Claude (claude-haiku), OpenAI embeddings, SSE streaming, pgvector |
| 2026-06-08 | AI Chat：语义搜索 + 流式回复 + 引用书签 | pgvector cosine similarity, Anthropic SDK streaming, SSE, citations |
| 2026-06-08 | Tags 页面：标签云 + 点击筛选书签 | Prisma aiTags, 字体大小缩放算法 |
| 2026-06-08 | 修复 backfill 脚本 DB 访问被拒：dotenv 加载顺序问题 | dotenv config(), .env.local override |
| 2026-06-09 | Export 功能：导出 Chrome HTML 书签 + CSV 格式 | Netscape Bookmark Format, CSV generation, Next.js Response |
| 2026-06-09 | Dark / Light Mode：全站主题切换 | next-themes, ThemeProvider, CSS variables, hydration-safe toggle |
| 2026-06-09 | Click Tracking：统计书签点击次数、Most Visited 组件 | Prisma clickCount 自增, TrackedLink client component |
| 2026-06-09 | Chat 流式输出：SSE 逐字输出、光标动画、引用 chips | Anthropic messages.stream(), ReadableStream, TextEncoder |
| 2026-06-09 | Bulk Actions：多选书签、批量软删除 | React useState Set, checkbox selection, Promise.all PATCH |
| 2026-06-09 | Bookmark 详情页：元数据展览、AI 摘要、Similar Bookmarks | pgvector similarity JOIN, Server Component, ReadLaterButton |
| 2026-06-09 | Reading List：「稍后阅读」标记（__read_later__ tag）+ 独立列表页 | aiTags array 哨兵值, Prisma has filter |
| 2026-06-09 | Collections：手动收藏夹，新建/管理/添加书签 + DB migration | Prisma migrate dev, CollectionBookmark 关联表, CRUD API |
| 2026-06-16 | 修复 AI Chat 搜索不准：向量搜索无结果时自动 fallback 到关键字搜索 | pgvector fallback logic, PostgreSQL unnest(aiTags) ILIKE |

---

## 时间轴 Diagram

```
2026-05
│
├─ 05-28 ──[🏗️ 项目初始化]──────────────────────────────────────────────────
│           Next.js 16 · Prisma · Neon · NextAuth v5 · Tailwind
│
├─ 05-29 ──[🔌 Chrome Extension]─────────────────────────────────────────────
│           MV3 · chrome.storage · Token 认证
│
├─ 05-30 ──[🔧 CORS 修复]────────────────────────────────────────────────────
│           Access-Control-Allow-Origin · OPTIONS preflight
│
├─ 05-31 ──[📊 Dashboard v1]─────────────────────────────────────────────────
│           Recharts · KPI 卡片 · 柱状图 · 饼图 · 增长曲线
│
2026-06
│
├─ 06-01 ──[🔖 书签列表页]───────────────────────────────────────────────────
│           搜索 · 多维过滤 · 分页
│
├─ 06-02 ──[🔧 Inngest 修复]─────────────────────────────────────────────────
│           错误边界 · try/catch
│
├─ 06-03 ──[🗓️ 热力图增强]───────────────────────────────────────────────────
│           多年数据 · 点击跳转 · 动态高度
│
├─ 06-04 ──[📊 Dashboard v2 + 图表交互]──────────────────────────────────────
│           Top Folders · Recent Bookmarks · Most Visited · 点击导航
│
├─ 06-05 ──[🔍 搜索修复 + 💀 Dead Links 检测]────────────────────────────────
│           AUTH 白名单 · SSE 进度 · 并发 HEAD 请求
│
├─ 06-06 ──[♻️ Deduplicate + 📥 Import]──────────────────────────────────────
│           groupBy having · cheerio HTML 解析 · 软删除
│
├─ 06-07 ──[🕐 Timeline + 🤖 AI Enrichment]──────────────────────────────────
│           月份分组 · Claude 分类 · OpenAI Embedding · pgvector · SSE
│
├─ 06-08 ──[💬 AI Chat + 🏷️ Tags + 🔧 dotenv 修复]──────────────────────────
│           pgvector 语义搜索 · Anthropic 流式 · 标签云 · dotenv override
│
├─ 06-09 ──[🚀 功能大爆发]───────────────────────────────────────────────────
│   ├── 📤 Export (HTML / CSV)
│   ├── 🌙 Dark / Light Mode (next-themes)
│   ├── 👆 Click Tracking (TrackedLink)
│   ├── ⚡ Chat 流式 SSE
│   ├── ☑️  Bulk Actions (多选删除)
│   ├── 📄 Bookmark 详情 + Similar Bookmarks (pgvector)
│   ├── 📚 Reading List (__read_later__ tag)
│   └── 📁 Collections (DB migration · CRUD)
│
└─ 06-16 ──[🔧 Chat 搜索 Fallback 修复]──────────────────────────────────────
            向量搜索无结果 → 关键字兜底 · unnest(aiTags) ILIKE
```

---

## 技术栈全景

| 层次 | 技术 |
|------|------|
| **框架** | Next.js 16 (App Router), React 19 |
| **语言** | TypeScript (strict) |
| **数据库** | Neon (PostgreSQL), pgvector |
| **ORM** | Prisma 7 (两层架构 + @prisma/adapter-pg) |
| **认证** | NextAuth v5 (JWT + Google OAuth) |
| **AI** | Anthropic Claude (claude-haiku), OpenAI text-embedding-3-small |
| **实时通信** | Server-Sent Events (SSE), ReadableStream |
| **UI** | Tailwind CSS, shadcn/ui, Recharts, react-calendar-heatmap |
| **主题** | next-themes |
| **浏览器扩展** | Chrome Extension MV3 |
| **后台任务** | Inngest |
| **部署** | Vercel + Neon |
| **HTML 解析** | cheerio |
