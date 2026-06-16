import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { TimelineClient, MonthGroup, TimelineBookmark } from "./TimelineClient";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

interface TimelinePageProps {
  searchParams: Promise<{ year?: string }>;
}

export default async function TimelinePage({ searchParams }: TimelinePageProps) {
  const session = await auth();
  if (!session?.user?.id) return null;

  const userId = session.user.id;
  const params = await searchParams;

  // Determine selected year — default to current year
  const currentYear = new Date().getFullYear();
  const year = params.year ? parseInt(params.year, 10) : currentYear;

  // Fetch bookmarks for the selected year and available year range in parallel
  const [bookmarks, firstBookmark, lastBookmark] = await Promise.all([
    db.bookmark.findMany({
      where: {
        userId,
        deletedAt: null,
        addDate: {
          gte: new Date(`${year}-01-01T00:00:00.000Z`),
          lte: new Date(`${year}-12-31T23:59:59.999Z`),
        },
      },
      include: { account: { select: { label: true, color: true } } },
      orderBy: { addDate: "desc" },
      take: 2000,
    }),
    db.bookmark.findFirst({
      where: { userId, deletedAt: null },
      orderBy: { addDate: "asc" },
      select: { addDate: true },
    }),
    db.bookmark.findFirst({
      where: { userId, deletedAt: null },
      orderBy: { addDate: "desc" },
      select: { addDate: true },
    }),
  ]);

  // Build available years range
  const firstYear = firstBookmark?.addDate
    ? firstBookmark.addDate.getFullYear()
    : currentYear;
  const lastYear = lastBookmark?.addDate
    ? lastBookmark.addDate.getFullYear()
    : currentYear;

  const availableYears: number[] = [];
  for (let y = lastYear; y >= firstYear; y--) {
    availableYears.push(y);
  }
  if (!availableYears.includes(currentYear)) {
    availableYears.unshift(currentYear);
  }

  // Group bookmarks by month (server-side)
  const monthMap = new Map<string, TimelineBookmark[]>();

  for (const bm of bookmarks) {
    const d = bm.addDate;
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

    if (!monthMap.has(monthKey)) {
      monthMap.set(monthKey, []);
    }
    monthMap.get(monthKey)!.push({
      id: bm.id,
      url: bm.url,
      title: bm.title,
      favicon: bm.favicon,
      addDate: bm.addDate.toISOString(),
      folder: bm.folder,
      aiCategory: bm.aiCategory,
      account: bm.account,
    });
  }

  // Build sorted groups (most recent month first)
  const groups: MonthGroup[] = [...monthMap.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([month, bms]) => {
      const [, mm] = month.split("-");
      const monthIndex = parseInt(mm, 10) - 1;
      return {
        month,
        label: `${MONTHS[monthIndex]} ${year}`,
        bookmarks: bms,
      };
    });

  return (
    <TimelineClient
      groups={groups}
      availableYears={availableYears}
      selectedYear={year}
      totalCount={bookmarks.length}
    />
  );
}
