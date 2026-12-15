import {
  bigint,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "@/modules/auth/schema";
import { orders } from "@/modules/orders/schema";

export type PaymentProvider = "transfer" | "cash";
export type PaymentRecordStatus = "pending" | "succeeded" | "failed" | "refunded";

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: bigint("order_id", { mode: "number" })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    provider: text("provider").$type<PaymentProvider>().notNull(),
    amountMxn: numeric("amount_mxn", { precision: 10, scale: 2 }).notNull(),
    reference: text("reference").notNull().default(""),
    receiptBlobPathname: text("receipt_blob_pathname"),
    receiptFileName: text("receipt_file_name"),
    receiptContentType: text("receipt_content_type"),
    status: text("status")
      .$type<PaymentRecordStatus>()
      .notNull()
      .default("pending"),
    submittedBy: uuid("submitted_by").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewedBy: uuid("reviewed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewNote: text("review_note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("payments_order_idx").on(table.orderId, table.createdAt),
    index("payments_status_idx").on(table.status, table.createdAt),
  ]
);

export type PaymentRecord = typeof payments.$inferSelect;
