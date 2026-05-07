import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, positionsTable, subsTable, assignmentsTable } from "@workspace/db";
import {
  ListPositionsQueryParams,
  ListPositionsResponse,
  CreatePositionBody,
  GetPositionParams,
  GetPositionResponse,
  UpdatePositionParams,
  UpdatePositionBody,
  UpdatePositionResponse,
  DeletePositionParams,
  SelfAssignPositionParams,
  SelfAssignPositionResponse,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin, getUserId } from "../lib/auth";
import { notifySubAssigned } from "../lib/notifications";

const router: IRouter = Router();

async function positionWithAssignedSub(pos: typeof positionsTable.$inferSelect) {
  if (!pos) return null;
  let assignedSubId: number | null = null;
  let assignedSubName: string | null = null;

  const [assignment] = await db
    .select()
    .from(assignmentsTable)
    .where(and(eq(assignmentsTable.positionId, pos.id), eq(assignmentsTable.status, "active")));

  if (assignment) {
    const [sub] = await db
      .select()
      .from(subsTable)
      .where(eq(subsTable.id, assignment.subId));
    if (sub) {
      assignedSubId = sub.id;
      assignedSubName = `${sub.firstName} ${sub.lastName}`;
    }
  }

  return {
    ...pos,
    gradeLevel: pos.gradeLevel ?? null,
    description: pos.description ?? null,
    createdAt: pos.createdAt.toISOString(),
    assignedSubId,
    assignedSubName,
  };
}

// GET /positions
router.get("/positions", requireAuth, async (req, res): Promise<void> => {
  const params = ListPositionsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  let rows = await db.select().from(positionsTable);

  if (params.data.status) {
    rows = rows.filter((p) => p.status === params.data.status);
  }
  if (params.data.subject) {
    rows = rows.filter((p) =>
      p.subject.toLowerCase().includes(params.data.subject!.toLowerCase()),
    );
  }
  if (params.data.date) {
    rows = rows.filter((p) => p.date === params.data.date);
  }

  const withSubs = await Promise.all(rows.map(positionWithAssignedSub));
  res.json(ListPositionsResponse.parse(withSubs));
});

// POST /positions (admin only)
router.post("/positions", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreatePositionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = getUserId(req);
  const [pos] = await db
    .insert(positionsTable)
    .values({ ...parsed.data, createdByClerkId: userId })
    .returning();

  res.status(201).json(GetPositionResponse.parse(await positionWithAssignedSub(pos)));
});

// GET /positions/:id
router.get("/positions/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetPositionParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [pos] = await db
    .select()
    .from(positionsTable)
    .where(eq(positionsTable.id, params.data.id));

  if (!pos) {
    res.status(404).json({ error: "Position not found" });
    return;
  }

  res.json(GetPositionResponse.parse(await positionWithAssignedSub(pos)));
});

// PATCH /positions/:id (admin only)
router.patch("/positions/:id", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdatePositionParams.safeParse({ id: rawId });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdatePositionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [pos] = await db
    .update(positionsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(positionsTable.id, params.data.id))
    .returning();

  if (!pos) {
    res.status(404).json({ error: "Position not found" });
    return;
  }

  res.json(UpdatePositionResponse.parse(await positionWithAssignedSub(pos)));
});

// DELETE /positions/:id (admin only)
router.delete("/positions/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeletePositionParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(positionsTable).where(eq(positionsTable.id, params.data.id));
  res.sendStatus(204);
});

// POST /positions/:id/self-assign (sub self-assigns)
router.post("/positions/:id/self-assign", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = SelfAssignPositionParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const userId = getUserId(req);
  const [sub] = await db
    .select()
    .from(subsTable)
    .where(eq(subsTable.clerkUserId, userId));

  if (!sub) {
    res.status(400).json({ error: "Create your sub profile first" });
    return;
  }

  let pos: typeof positionsTable.$inferSelect;
  let assignment: typeof assignmentsTable.$inferSelect;

  try {
    ({ pos, assignment } = await db.transaction(async (tx) => {
      const [locked] = await tx
        .select()
        .from(positionsTable)
        .where(eq(positionsTable.id, params.data.id))
        .for("update");
      if (!locked) throw Object.assign(new Error("Position not found"), { status: 404 });
      if (locked.status !== "open") throw Object.assign(new Error("Position is not open"), { status: 400 });

      const [ins] = await tx
        .insert(assignmentsTable)
        .values({ positionId: locked.id, subId: sub.id, status: "active", assignedBy: "self" })
        .returning();

      await tx
        .update(positionsTable)
        .set({ status: "filled", updatedAt: new Date() })
        .where(eq(positionsTable.id, locked.id));

      return { pos: locked, assignment: ins };
    }));
  } catch (err: any) {
    res.status(err.status ?? 500).json({ error: err.message });
    return;
  }

  await notifySubAssigned({
    subEmail: sub.email,
    subPhone: sub.phone,
    subCarrier: sub.carrier,
    subName: `${sub.firstName} ${sub.lastName}`,
    school: pos.school,
    subject: pos.subject,
    date: pos.date,
    startTime: pos.startTime,
    endTime: pos.endTime,
  });

  const fullPos = await positionWithAssignedSub({ ...pos, status: "filled" });
  const fullSub = {
    ...sub,
    averageRating: null,
    totalRatings: 0,
    createdAt: sub.createdAt.toISOString(),
    updatedAt: sub.updatedAt.toISOString(),
  };

  res.json(
    SelfAssignPositionResponse.parse({
      ...assignment,
      assignedAt: assignment.assignedAt.toISOString(),
      notes: assignment.notes ?? null,
      assignedBy: assignment.assignedBy ?? null,
      position: fullPos,
      sub: fullSub,
    }),
  );
});

export default router;
