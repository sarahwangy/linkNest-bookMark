"use client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CostByModelChartProps {
  data: { model: string; costUsd: number; calls: number; color: string }[];
}

export function CostByModelChart({ data }: CostByModelChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Cost by Model (30d)</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <XAxis dataKey="model" tick={{ fontSize: 10, fill: "#9ca3af" }} />
            <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} />
            <Tooltip
              contentStyle={{ background: "#1e1b4b", border: "none", borderRadius: 8 }}
              labelStyle={{ color: "#e2e8f0" }}
              formatter={(value, name) => [name === "costUsd" ? `$${Number(value).toFixed(4)}` : value, name === "costUsd" ? "Cost" : "Calls"]}
            />
            <Bar dataKey="costUsd" radius={[4, 4, 0, 0]}>
              {data.map((entry) => (
                <Cell key={entry.model} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
