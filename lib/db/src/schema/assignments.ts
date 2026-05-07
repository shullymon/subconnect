import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { subsTable } from "./subs";
import { positionsTable } from "./positions";

export const assignmentsTable = pgTable("assignments", {
  id: serial("id").primaryKey(),
  positionId: integer("position_id").notNull().references(() => positionsTable.id, { onDelete: "cascade" }),
  subId: integer("sub_id").notNull().references(() => subsTable.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("active"), // active, completed, cancelled
  assignedBy: text("assigned_by"), // clerk user id or "self"
  notes: text("notes"),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertAssignmentSchema = createInsertSchema(assignmentsTable).omit({ id: true, assignedAt: true, updatedAt: true });
export type InsertAssignment = z.infer<typeof insertAssignmentSchema>;
export type Assignment = typeof assignmentsTable.$inferSelect;
