import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, subsTable, availabilityTable } from "@workspace/db";
import {
  GetMyAvailabilityResponse,
  SetMyAvailabilityBody,
  SetMyAvailabilityResponse,
  GetSubAvailabilityParams,
  GetSubAvailabilityResponse,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin, getUserId } from "../lib/auth";

const router: IRouter = Router();

function formatAvailability(row: typeof availabilityTable.$inferSelect) {
  return {
    ...row,
    dayOfWeek: row.dayOfWeek ?? null,
    specificDate: row.specificDate ?? null,
    notes: row.notes ?? null,
  };
}

// GET /subs/me/availability
router.get("/subs/me/availability", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const [sub] = await db
    .select()
    .from(subsTable)
    .where(eq(subsTable.clerkUserId, userId));

  if (!sub) {
    res.json(GetMyAvailabilityResponse.parse([]));
    return;
  }

  const rows = await db
    .select()
    .from(availabilityTable)
    .where(eq(availabilityTable.subId, sub.id));

  res.json(GetMyAvailabilityResponse.parse(rows.map(formatAvailability)));
});

// POST /subs/me/availability
router.post("/subs/me/availability", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const parsed = SetMyAvailabilityBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [sub] = await db
    .select()
    .from(subsTable)
    .where(eq(subsTable.clerkUserId, userId));

  if (!sub) {
    res.status(404).json({ error: "Profile not found. Create your profile first." });
    return;
  }

  // Replace all availability entries
  await db.delete(availabilityTable).where(eq(availabilityTable.subId, sub.id));

  const entries = parsed.data.entries;
  if (entries.length > 0) {
    await db.insert(availabilityTable).values(
      entries.map((e) => ({
        subId: sub.id,
        dayOfWeek: e.dayOfWeek ?? null,
        specificDate: e.specificDate ?? null,
        isAvailable: e.isAvailable,
        notes: e.notes ?? null,
      })),
    );
  }

  const rows = await db
    .select()
    .from(availabilityTable)
    .where(eq(availabilityTable.subId, sub.id));

  res.json(SetMyAvailabilityResponse.parse(rows.map(formatAvailability)));
});

// GET /subs/:id/availability (admin only)
router.get("/subs/:id/availability", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetSubAvailabilityParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(availabilityTable)
    .where(eq(availabilityTable.subId, params.data.id));

  res.json(GetSubAvailabilityResponse.parse(rows.map(formatAvailability)));
});

export default router;
