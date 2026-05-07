import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { subsTable } from "./subs";

export const availabilityTable = pgTable("availability", {
  id: serial("id").primaryKey(),
  subId: integer("sub_id").notNull().references(() => subsTable.id, { onDelete: "cascade" }),
  dayOfWeek: integer("day_of_week"), // 0=Sun...6=Sat, null if specific date
  specificDate: text("specific_date"), // ISO date string
  isAvailable: boolean("is_available").notNull().default(true),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAvailabilitySchema = createInsertSchema(availabilityTable).omit({ id: true, createdAt: true });
export type InsertAvailability = z.infer<typeof insertAvailabilitySchema>;
export type Availability = typeof availabilityTable.$inferSelect;
