import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, assignmentsTable, positionsTable, subsTable, ratingsTable } from "@workspace/db";
import {
  ListAssignmentsQueryParams,
  ListAssignmentsResponse,
  CreateAssignmentBody,
  GetAssignmentParams,
  GetAssignmentResponse,
  UpdateAssignmentParams,
  UpdateAssignmentBody,
  UpdateAssignmentResponse,
  CancelAssignmentParams,
  GetMyAssignmentsResponse,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin, getUserId } from "../lib/auth";
import { notifySubAssigned } from "../lib/notifications";

const router: IRouter = Router();

async function buildAssignment(a: typeof assignmentsTable.$inferSelect) {
  const [pos] = await db.select().from(positionsTable).where(eq(positionsTable.id, a.positionId));
  const [sub] = await db.select().from(subsTable).where(eq(subsTable.id, a.subId));

  const ratingRows = await db.select({ stars: ratingsTable.stars }).from(ratingsTable).where(eq(ratingsTable.subId, a.subId));
  const totalRatings = ratingRows.length;
  const averageRating = totalRatings > 0 ? ratingRows.reduce((acc, r) => acc + r.stars, 0) / totalRatings : null;

  const [posAssignment] = await db.select().from(assignmentsTable).where(eq(assignmentsTable.positionId, a.positionId));
  let assignedSubId: number | null = null;
  let assignedSubName: string | null = null;
  if (posAssignment && sub) {
    assignedSubId = sub.id;
    assignedSubName = `${sub.firstName} ${sub.lastName}`;
  }

  return {
    ...a,
    assignedAt: a.assignedAt.toISOString(),
    assignedBy: a.assignedBy ?? null,
    notes: a.notes ?? null,
    position: pos ? {
      ...pos,
      gradeLevel: pos.gradeLevel ?? null,
      description: pos.description ?? null,
      createdAt: pos.createdAt.toISOString(),
      assignedSubId,
      assignedSubName,
    } : null,
    sub: sub ? {
      ...sub,
      phone: sub.phone ?? null,
      bio: sub.bio ?? null,
      imageUrl: sub.imageUrl ?? null,
      averageRating,
      totalRatings,
      createdAt: sub.createdAt.toISOString(),
      updatedAt: sub.updatedAt.toISOString(),
    } : null,
  };
}

// GET /assignments
router.get("/assignments", requireAuth, async (req, res): Promise<void> => {
  const params = ListAssignmentsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  let rows = await db.select().from(assignmentsTable).orderBy(desc(assignmentsTable.assignedAt));

  if (params.data.subId) rows = rows.filter((a) => a.subId === params.data.subId);
  if (params.data.positionId) rows = rows.filter((a) => a.positionId === params.data.positionId);
  if (params.data.status) rows = rows.filter((a) => a.status === params.data.status);

  const built = await Promise.all(rows.map(buildAssignment));
  res.json(ListAssignmentsResponse.parse(built));
});

// POST /assignments (admin assigns a sub)
router.post("/assignments", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateAssignmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = getUserId(req);

  const [pos] = await db.select().from(positionsTable).where(eq(positionsTable.id, parsed.data.positionId));
  if (!pos) {
    res.status(404).json({ error: "Position not found" });
    return;
  }
  if (pos.status !== "open") {
    res.status(400).json({ error: "Position is not open" });
    return;
  }

  const [sub] = await db.select().from(subsTable).where(eq(subsTable.id, parsed.data.subId));
  if (!sub) {
    res.status(404).json({ error: "Sub not found" });
    return;
  }

  const [assignment] = await db.insert(assignmentsTable).values({
    positionId: parsed.data.positionId,
    subId: parsed.data.subId,
    status: "active",
    assignedBy: userId,
    notes: parsed.data.notes ?? null,
  }).returning();

  await db.update(positionsTable).set({ status: "filled", updatedAt: new Date() }).where(eq(positionsTable.id, pos.id));

  await notifySubAssigned({
    subEmail: sub.email,
    subPhone: sub.phone,
    subName: `${sub.firstName} ${sub.lastName}`,
    school: pos.school,
    subject: pos.subject,
    date: pos.date,
    startTime: pos.startTime,
    endTime: pos.endTime,
  });

  res.status(201).json(GetAssignmentResponse.parse(await buildAssignment(assignment)));
});

// GET /assignments/:id
router.get("/assignments/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetAssignmentParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [a] = await db.select().from(assignmentsTable).where(eq(assignmentsTable.id, params.data.id));
  if (!a) {
    res.status(404).json({ error: "Assignment not found" });
    return;
  }

  res.json(GetAssignmentResponse.parse(await buildAssignment(a)));
});

// PATCH /assignments/:id (admin only)
router.patch("/assignments/:id", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateAssignmentParams.safeParse({ id: rawId });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateAssignmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [a] = await db.update(assignmentsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(assignmentsTable.id, params.data.id))
    .returning();

  if (!a) {
    res.status(404).json({ error: "Assignment not found" });
    return;
  }

  res.json(UpdateAssignmentResponse.parse(await buildAssignment(a)));
});

// DELETE /assignments/:id (admin only — cancel)
router.delete("/assignments/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = CancelAssignmentParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [a] = await db.select().from(assignmentsTable).where(eq(assignmentsTable.id, params.data.id));
  if (!a) {
    res.status(404).json({ error: "Assignment not found" });
    return;
  }

  await db.update(assignmentsTable).set({ status: "cancelled", updatedAt: new Date() }).where(eq(assignmentsTable.id, a.id));
  await db.update(positionsTable).set({ status: "open", updatedAt: new Date() }).where(eq(positionsTable.id, a.positionId));

  res.sendStatus(204);
});

// GET /subs/me/assignments
router.get("/subs/me/assignments", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const [sub] = await db.select().from(subsTable).where(eq(subsTable.clerkUserId, userId));

  if (!sub) {
    res.json(GetMyAssignmentsResponse.parse([]));
    return;
  }

  const rows = await db.select().from(assignmentsTable)
    .where(eq(assignmentsTable.subId, sub.id))
    .orderBy(desc(assignmentsTable.assignedAt));

  const built = await Promise.all(rows.map(buildAssignment));
  res.json(GetMyAssignmentsResponse.parse(built));
});

export default router;
