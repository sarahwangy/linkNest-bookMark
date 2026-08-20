import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface TaskBreakdownRow {
  task: string;
  model: string;
  calls: number;
  avgLatencyMs: number;
  costUsd: number;
}

export function TaskBreakdownTable({ rows }: { rows: TaskBreakdownRow[] }) {
  return (
    <Card className="col-span-2">
      <CardHeader>
        <CardTitle className="text-sm font-medium">Breakdown by Task &amp; Model (30d)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground border-b border-border">
                <th className="py-2 pr-4 font-medium">Task</th>
                <th className="py-2 pr-4 font-medium">Model</th>
                <th className="py-2 pr-4 font-medium text-right">Calls</th>
                <th className="py-2 pr-4 font-medium text-right">Avg Latency</th>
                <th className="py-2 font-medium text-right">Cost</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-muted-foreground">
                    No AI calls logged yet.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={`${r.task}-${r.model}`} className="border-b border-border/50 last:border-0">
                    <td className="py-2 pr-4 capitalize">{r.task}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{r.model}</td>
                    <td className="py-2 pr-4 text-right">{r.calls.toLocaleString()}</td>
                    <td className="py-2 pr-4 text-right">{Math.round(r.avgLatencyMs)}ms</td>
                    <td className="py-2 text-right">${r.costUsd.toFixed(4)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
