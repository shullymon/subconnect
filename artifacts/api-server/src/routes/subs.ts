import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, subsTable, ratingsTable } from "@workspace/db";
import {
  GetMyProfileResponse,
  UpsertMyProfileBody,
  UpsertMyProfileResponse,
  ListSubsQueryParams,
  ListSubsResponseItem,
  ListSubsResponse,
  GetSubByIdParams,
  GetSubByIdResponse,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin, getUserId } from "../lib/auth";

const router: IRouter = Router();

// Helper: get sub with average rating
async function getSubWithRating(sub: typeof subsTable.$inferSelect) {
  const ratingRows = await db
    .select({ stars: ratingsTable.stars })
    .from(ratingsTable)
    .where(eq(ratingsTable.subId, sub.id));

  const totalRatings = ratingRows.length;
  const averageRating =
    totalRatings > 0
      ? ratingRows.reduce((acc, r) => acc + r.stars, 0) / totalRatings
      : null;

  return {
    ...sub,
    averageRating,
    totalRatings,
    createdAt: sub.createdAt.toISOString(),
    updatedAt: sub.updatedAt.toISOString(),
  };
}

// GET /subs/me
router.get("/subs/me", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const [sub] = await db
    .select()
    .from(subsTable)
    .where(eq(subsTable.clerkUserId, userId));

  if (!sub) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }

  res.json(GetMyProfileResponse.parse(await getSubWithRating(sub)));
});

// PUT /subs/me
router.put("/subs/me", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const parsed = UpsertMyProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(subsTable)
    .where(eq(subsTable.clerkUserId, userId));

  let sub: typeof subsTable.$inferSelect;
  if (existing) {
    const [updated] = await db
      .update(subsTable)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(subsTable.clerkUserId, userId))
      .returning();
    sub = updated;
  } else {
    const [created] = await db
      .insert(subsTable)
      .values({ clerkUserId: userId, ...parsed.data })
      .returning();
    sub = created;
  }

  res.json(UpsertMyProfileResponse.parse(await getSubWithRating(sub)));
});

// GET /subs (admin only)
router.get("/subs", requireAdmin, async (req, res): Promise<void> => {
  const params = ListSubsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  let rows = await db.select().from(subsTable);

  if (params.data.subject) {
    rows = rows.filter((s) =>
      s.subjects.some((sub) =>
        sub.toLowerCase().includes(params.data.subject!.toLowerCase()),
      ),
    );
  }

  const withRatings = await Promise.all(rows.map(getSubWithRating));

  if (params.data.available !== undefined) {
    // Filter by availability based on isActive flag
    // More detailed filtering would require joining availability table
    const active = params.data.available;
    res.json(
      ListSubsResponse.parse(
        withRatings.filter((s) => s.isActive === active),
      ),
    );
    return;
  }

  res.json(ListSubsResponse.parse(withRatings));
});

// GET /subs/:id (admin only)
router.get("/subs/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetSubByIdParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [sub] = await db
    .select()
    .from(subsTable)
    .where(eq(subsTable.id, params.data.id));

  if (!sub) {
    res.status(404).json({ error: "Sub not found" });
    return;
  }

  res.json(GetSubByIdResponse.parse(await getSubWithRating(sub)));
});

export default router;
