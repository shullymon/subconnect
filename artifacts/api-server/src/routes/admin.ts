import { Router, type IRouter } from "express";
import { eq, desc, count, and } from "drizzle-orm";
import { db, subsTable, positionsTable, assignmentsTable, ratingsTable } from "@workspace/db";
import {
  GetAdminDashboardResponse,
  GetSubsBySubjectResponse,
  GetAssignmentHistoryQueryParams,
  GetAssignmentHistoryResponse,
} from "@workspace/api-zod";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

// GET /admin/dashboard
router.get("/admin/dashboard", requireAdmin, async (_req, res): Promise<void> => {
  const [allSubs, allPositions, allAssignments] = await Promise.all([
    db.select().from(subsTable),
    db.select().from(positionsTable),
    db.select().from(assignmentsTable).orderBy(desc(assignmentsTable.assignedAt)).limit(10),
  ]);

  const recentAssignments = await Promise.all(
    allAssignments.map(async (a) => {
      const [pos] = await db.select().from(positionsTable).where(eq(positionsTable.id, a.positionId));
      const [sub] = await db.select().from(subsTable).where(eq(subsTable.id, a.subId));
      const [rating] = await db.select().from(ratingsTable).where(eq(ratingsTable.assignmentId, a.id));
      return {
        id: a.id,
        positionId: a.positionId,
        subId: a.subId,
        status: a.status,
        assignedAt: a.assignedAt.toISOString(),
        subName: sub ? `${sub.firstName} ${sub.lastName}` : "Unknown",
        school: pos?.school ?? "Unknown",
        subject: pos?.subject ?? "Unknown",
        date: pos?.date ?? "",
        rating: rating?.stars ?? null,
      };
    }),
  );

  const upcomingPositions = await db
    .select()
    .from(positionsTable)
    .where(eq(positionsTable.status, "open"))
    .orderBy(positionsTable.date)
    .limit(5);

  const dashboard = {
    totalSubs: allSubs.length,
    activeSubs: allSubs.filter((s) => s.isActive).length,
    openPositions: allPositions.filter((p) => p.status === "open").length,
    filledPositions: allPositions.filter((p) => p.status === "filled").length,
    totalAssignments: allAssignments.length,
    recentAssignments,
    upcomingPositions: upcomingPositions.map((p) => ({
      ...p,
      gradeLevel: p.gradeLevel ?? null,
      description: p.description ?? null,
      createdAt: p.createdAt.toISOString(),
      assignedSubId: null,
      assignedSubName: null,
    })),
  };

  res.json(GetAdminDashboardResponse.parse(dashboard));
});

// GET /admin/subs-by-subject
router.get("/admin/subs-by-subject", requireAdmin, async (_req, res): Promise<void> => {
  const subs = await db.select({ subjects: subsTable.subjects }).from(subsTable).where(eq(subsTable.isActive, true));

  const subjectMap: Record<string, number> = {};
  for (const sub of subs) {
    for (const subject of sub.subjects) {
      subjectMap[subject] = (subjectMap[subject] || 0) + 1;
    }
  }

  const result = Object.entries(subjectMap)
    .map(([subject, count]) => ({ subject, count }))
    .sort((a, b) => b.count - a.count);

  res.json(GetSubsBySubjectResponse.parse(result));
});

// GET /admin/assignment-history
router.get("/admin/assignment-history", requireAdmin, async (req, res): Promise<void> => {
  const params = GetAssignmentHistoryQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const limit = params.data.limit ?? 50;
  const assignments = await db
    .select()
    .from(assignmentsTable)
    .orderBy(desc(assignmentsTable.assignedAt))
    .limit(limit);

  const history = await Promise.all(
    assignments.map(async (a) => {
      const [pos] = await db.select().from(positionsTable).where(eq(positionsTable.id, a.positionId));
      const [sub] = await db.select().from(subsTable).where(eq(subsTable.id, a.subId));
      const [rating] = await db.select().from(ratingsTable).where(eq(ratingsTable.assignmentId, a.id));
      return {
        id: a.id,
        positionId: a.positionId,
        subId: a.subId,
        status: a.status,
        assignedAt: a.assignedAt.toISOString(),
        subName: sub ? `${sub.firstName} ${sub.lastName}` : "Unknown",
        school: pos?.school ?? "Unknown",
        subject: pos?.subject ?? "Unknown",
        date: pos?.date ?? "",
        rating: rating?.stars ?? null,
      };
    }),
  );

  res.json(GetAssignmentHistoryResponse.parse(history));
});

export default router;
