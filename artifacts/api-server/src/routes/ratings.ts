import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, ratingsTable, assignmentsTable, positionsTable } from "@workspace/db";
import {
  CreateRatingBody,
  GetSubRatingsParams,
  GetSubRatingsResponse,
} from "@workspace/api-zod";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

// POST /ratings (admin only)
router.post("/ratings", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateRatingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [assignment] = await db.select().from(assignmentsTable).where(eq(assignmentsTable.id, parsed.data.assignmentId));
  if (!assignment) {
    res.status(404).json({ error: "Assignment not found" });
    return;
  }

  const [pos] = await db.select().from(positionsTable).where(eq(positionsTable.id, assignment.positionId));

  const [rating] = await db.insert(ratingsTable).values({
    assignmentId: parsed.data.assignmentId,
    subId: assignment.subId,
    school: pos?.school ?? "Unknown",
    stars: parsed.data.stars,
    comment: parsed.data.comment ?? null,
  }).returning();

  res.status(201).json({
    ...rating,
    comment: rating.comment ?? null,
    createdAt: rating.createdAt.toISOString(),
  });
});

// GET /ratings/sub/:subId
router.get("/ratings/sub/:subId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.subId) ? req.params.subId[0] : req.params.subId;
  const params = GetSubRatingsParams.safeParse({ subId: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const rows = await db.select().from(ratingsTable).where(eq(ratingsTable.subId, params.data.subId));

  res.json(GetSubRatingsResponse.parse(rows.map((r) => ({
    ...r,
    comment: r.comment ?? null,
    createdAt: r.createdAt.toISOString(),
  }))));
});

export default router;
