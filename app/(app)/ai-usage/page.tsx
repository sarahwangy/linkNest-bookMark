import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { AiUsageKpiCards } from "@/components/dashboard/ai-usage-kpi-cards";
import { CostByModelChart } from "@/components/dashboard/cost-by-model-chart";
import { CostOverTimeChart } from "@/components/dashboard/cost-over-time-chart";
import { TaskBreakdownTable } from "@/components/dashboard/task-breakdown-table";
import { estimateCostUsd } from "@/lib/ai-logger";

const MODEL_COLORS: Record<string, string> = {
  "claude-haiku-4-5-20251001": "#7c3aed",
  "claude-sonnet-4-5-20250929": "#ea580c",
  "text-embedding-3-small": "#2563eb",
};

export default async function AiUsagePage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const since = new Date();
  since.setDate(since.getDate() - 30);

  const [byModel, byTaskAndModel, dailyRows] = await Promise.all([
    db.aiCallLog.groupBy({
      by: ["model"],
      where: { createdAt: { gte: since } },
      _sum: { costUsd: true },
      _count: { _all: true },
    }),
    db.aiCallLog.groupBy({
      by: ["task", "model"],
      where: { createdAt: { gte: since } },
      _sum: { costUsd: true },
      _avg: { latencyMs: true },
      _count: { _all: true },
    }),
    db.$queryRaw<{ day: string; cost_usd: number }[]>`
      SELECT to_char(date_trunc('day', "createdAt"), 'MM-DD') AS day,
             SUM("costUsd")::float AS cost_usd
      FROM "AiCallLog"
      WHERE "createdAt" >= ${since}
      GROUP BY 1
      ORDER BY 1
    `,
  ]);

  // Rows where routing avoided the stronger model — savings = what the stronger model
  // would have cost for the same tokens, minus what the cheap model actually cost.
  const routedCheapRows = await db.aiCallLog.findMany({
    where: { createdAt: { gte: since }, baselineModel: { not: null } },
    select: { inputTokens: true, outputTokens: true, baselineModel: true, costUsd: true },
  });
  const savedUsd = routedCheapRows.reduce((sum, r) => {
    if (!r.baselineModel) return sum;
    const baselineCost = estimateCostUsd(r.baselineModel, r.inputTokens, r.outputTokens);
    return sum + (baselineCost - r.costUsd);
  }, 0);

  const totalCalls = byModel.reduce((s, m) => s + m._count._all, 0);
  const totalCostUsd = byModel.reduce((s, m) => s + (m._sum.costUsd ?? 0), 0);
  const totalLatencyWeighted = byTaskAndModel.reduce((s, r) => s + (r._avg.latencyMs ?? 0) * r._count._all, 0);
  const avgLatencyMs = totalCalls > 0 ? totalLatencyWeighted / totalCalls : 0;

  const costByModel = byModel.map((m) => ({
    model: m.model.replace("claude-", "").replace("-4-5-20251001", "").replace("-4-5-20250929", "").replace("text-embedding-3-small", "embedding"),
    costUsd: m._sum.costUsd ?? 0,
    calls: m._count._all,
    color: MODEL_COLORS[m.model] ?? "#9ca3af",
  }));

  const taskBreakdown = byTaskAndModel
    .map((r) => ({
      task: r.task,
      model: r.model,
      calls: r._count._all,
      avgLatencyMs: r._avg.latencyMs ?? 0,
      costUsd: r._sum.costUsd ?? 0,
    }))
    .sort((a, b) => b.costUsd - a.costUsd);

  const costOverTime = dailyRows.map((r) => ({ day: r.day, costUsd: Number(r.cost_usd) }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">AI Usage</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Token spend, latency, and model routing across the last 30 days.
        </p>
      </div>

      <AiUsageKpiCards
        totalCalls={totalCalls}
        totalCostUsd={totalCostUsd}
        avgLatencyMs={avgLatencyMs}
        savedUsd={savedUsd}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CostByModelChart data={costByModel} />
        <CostOverTimeChart data={costOverTime} />
        <TaskBreakdownTable rows={taskBreakdown} />
      </div>
    </div>
  );
}
