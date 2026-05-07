import { pgTable, text, serial, timestamp, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const subsTable = pgTable("subs", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull().unique(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  bio: text("bio"),
  imageUrl: text("image_url"),
  subjects: text("subjects").array().notNull().default([]),
  hasSubCredential: boolean("has_sub_credential").notNull().default(false),
  carrier: text("carrier"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertSubSchema = createInsertSchema(subsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSub = z.infer<typeof insertSubSchema>;
export type Sub = typeof subsTable.$inferSelect;
