import "server-only";

import { db } from "@/lib/db";

/**
 * The home portrait: the photo a parent chose, else the latest favourite,
 * else the latest gallery photo.
 */
async function portraitOf(childId: string, avatarMediaId: string | null) {
  const select = { id: true, width: true, height: true } as const;
  const chosen = avatarMediaId ? await db.mediaItem.findUnique({ where: { id: avatarMediaId }, select }) : null;
  if (chosen) return chosen;
  return db.mediaItem.findFirst({
    where: { childId, kind: "PHOTO", healthLogs: { none: {} }, vaccineDoses: { none: {} } },
    orderBy: [{ isFavorite: "desc" }, { takenAt: "desc" }, { createdAt: "desc" }],
    select,
  });
}

export async function getDashboard(childId: string, avatarMediaId: string | null = null) {
  const [growth, health, milestones, openDoses, portrait] = await Promise.all([
    db.growthRecord.findMany({
      where: { childId },
      orderBy: [{ measuredAt: "asc" }, { createdAt: "asc" }],
      select: { id: true, measuredAt: true, weightKg: true, heightCm: true, headCm: true },
    }),
    db.healthLog.findMany({
      where: { childId },
      orderBy: { occurredAt: "desc" },
      take: 3,
      include: { author: { select: { email: true } } },
    }),
    db.milestone.findMany({
      where: { childId },
      orderBy: { achievedAt: "desc" },
      take: 4,
      include: { author: { select: { email: true } } },
    }),
    db.vaccineRecord.findMany({
      where: { childId, status: "UPCOMING" },
      orderBy: [{ dueDate: "asc" }, { sortOrder: "asc" }],
      take: 40,
      select: { id: true, vaccineName: true, vaccineCode: true, doseLabel: true, dueDate: true },
    }),
    portraitOf(childId, avatarMediaId),
  ]);
  return { growth, health, milestones, openDoses, portrait };
}
