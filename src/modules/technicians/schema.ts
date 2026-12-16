import { bigint, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { EvidenceKind } from "@/core/config/constants";
import { users } from "@/modules/auth/schema";
import { orders } from "@/modules/orders/schema";

export const orderEvidence = pgTable(
  "order_evidence",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: bigint("order_id", { mode: "number" })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    uploadedBy: uuid("uploaded_by").references(() => users.id, {
      onDelete: "set null",
    }),
    kind: text("kind").$type<EvidenceKind>().notNull(),
    blobPathname: text("blob_pathname").notNull(),
    fileName: text("file_name"),
    contentType: text("content_type"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("order_evidence_order_idx").on(table.orderId, table.createdAt),
  ]
);

export type OrderEvidenceRecord = typeof orderEvidence.$inferSelect;
