"use client";
import { ResponsiveCalendar } from "@nivo/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRouter } from "next/navigation";

interface CalendarHeatmapProps {
  data: Record<string, number>;
}

export function CalendarHeatmap({ data }: CalendarHeatmapProps) {
  const router = useRouter();
  const calendarData = Object.entries(data).map(([day, value]) => ({ day, value }));
  const dates = calendarData.map((d) => d.day).sort();
  const today = new Date();
  const endDate = today.toISOString().split("T")[0];
  const startDate = dates.length > 0
    ? dates[0]
    : new Date(today.getFullYear() - 1, today.getMonth(), today.getDate()).toISOString().split("T")[0];

  const startYear = parseInt(startDate.slice(0, 4));
  const endYear = parseInt(endDate.slice(0, 4));
  const yearCount = endYear - startYear + 1;

  return (
    <Card className="col-span-3">
      <CardHeader>
        <CardTitle className="text-sm font-medium">Activity Heatmap — click a day to see its bookmarks</CardTitle>
      </CardHeader>
      <CardContent>
        {/* height is dynamic based on year count, must use inline style */}
        <div className="w-full" style={{ height: yearCount * 140 }}>
          <ResponsiveCalendar
            data={calendarData}
            from={startDate}
            to={endDate}
            emptyColor="#1e293b"
            colors={["#312e81", "#4338ca", "#6d28d9", "#7c3aed"]}
            margin={{ top: 20, right: 20, bottom: 10, left: 40 }}
            yearSpacing={50}
            monthBorderColor="#0f172a"
            dayBorderWidth={2}
            dayBorderColor="#0f172a"
            theme={{ text: { fill: "#9ca3af", fontSize: 11 } }}
            onClick={({ day }) => router.push(`/bookmarks?date=${day}`)}
            tooltip={({ day, value }) => (
              <div className="bg-card border border-border rounded px-2 py-1 text-xs">
                <span className="text-muted-foreground">{day}</span>
                <span className="ml-2 font-medium text-foreground">{value} bookmarks — click to view</span>
              </div>
            )}
          />
        </div>
      </CardContent>
    </Card>
  );
}
