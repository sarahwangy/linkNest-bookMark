import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Zap, Timer, PiggyBank } from "lucide-react";

interface AiUsageKpiCardsProps {
  totalCalls: number;
  totalCostUsd: number;
  avgLatencyMs: number;
  savedUsd: number;
}

export function AiUsageKpiCards({ totalCalls, totalCostUsd, avgLatencyMs, savedUsd }: AiUsageKpiCardsProps) {
  const cards = [
    { title: "AI Calls (30d)", value: totalCalls.toLocaleString(), icon: Zap, color: "text-primary" },
    { title: "Total Cost (30d)", value: `$${totalCostUsd.toFixed(4)}`, icon: DollarSign, color: "text-blue-400" },
    { title: "Avg Latency", value: `${Math.round(avgLatencyMs)}ms`, icon: Timer, color: "text-amber-400" },
    { title: "Saved by Routing", value: `$${savedUsd.toFixed(4)}`, icon: PiggyBank, color: "text-green-400" },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map(({ title, value, icon: Icon, color }) => (
        <Card key={title}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
            <Icon className={`h-4 w-4 ${color}`} />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
