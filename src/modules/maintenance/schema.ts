import {
  bigint,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { ReminderKind, ReminderStatus } from "@/core/config/constants";
import { users } from "@/modules/auth/schema";
import { products } from "@/modules/catalog/schema";
import { orders } from "@/modules/orders/schema";

export const customerUnits = pgTable(
  "customer_units",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    originOrderId: bigint("origin_order_id", { mode: "number" }).references(
      () => orders.id,
      { onDelete: "set null" }
    ),
    customLabel: text("custom_label").notNull(),
    locationLabel: text("location_label"),
    serialNumber: text("serial_number"),
    installedAt: date("installed_at").notNull(),
    warrantyUntil: date("warranty_until").notNull(),
    lastMaintenanceAt: date("last_maintenance_at"),
    nextMaintenanceAt: date("next_maintenance_at").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("customer_units_customer_idx").on(table.customerId),
    index("customer_units_next_maint_idx").on(table.nextMaintenanceAt),
    index("customer_units_origin_order_idx").on(table.originOrderId),
  ]
);

export const reminders = pgTable(
  "reminders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    kind: text("kind").$type<ReminderKind>().notNull(),
    dedupeKey: text("dedupe_key").notNull().unique(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    orderId: bigint("order_id", { mode: "number" }).references(() => orders.id, {
      onDelete: "cascade",
    }),
    customerUnitId: uuid("customer_unit_id").references(() => customerUnits.id, {
      onDelete: "cascade",
    }),
    dueDate: date("due_date").notNull(),
    status: text("status").$type<ReminderStatus>().notNull().default("pending"),
    messagePreview: text("message_preview").notNull(),
    executionId: text("execution_id"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    sentBy: uuid("sent_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("reminders_status_due_idx").on(table.status, table.dueDate)]
);

export const scheduleRuns = pgTable("schedule_runs", {
  executionId: text("execution_id").primaryKey(),
  scheduleName: text("schedule_name").notNull(),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
  createdCount: integer("created_count").notNull().default(0),
  ranAt: timestamp("ran_at", { withTimezone: true }).defaultNow().notNull(),
});

export type CustomerUnitRecord = typeof customerUnits.$inferSelect;
export type ReminderRecord = typeof reminders.$inferSelect;
export type ScheduleRunRecord = typeof scheduleRuns.$inferSelect;
