import {
  bigint,
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type {
  OrderStatus,
  PaymentStatus,
  ScheduledSlot,
} from "@/core/config/constants";
import { users } from "@/modules/auth/schema";
import { products } from "@/modules/catalog/schema";
import { coupons, serviceTypes } from "@/modules/pricing/schema";

export interface SelectedExtraSpec {
  code: string;
  label: string;
  quantity: number;
}

export interface SiteSpecs {
  floorCode: string;
  floorLabel: string;
  electricalCode: string;
  electricalLabel: string;
  mountCode: string;
  mountLabel: string;
  additionalNotes: string;
  faultSymptom?: string;
  distanceKm?: number;
  outOfStandardCoverage?: boolean;
  selectedExtras?: SelectedExtraSpec[];
  customerUnitId?: string;
  customerUnitLabel?: string;
}

export const orders = pgTable(
  "orders",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    folio: text("folio").notNull().unique(),
    trackingToken: text("tracking_token").notNull().unique(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    technicianId: uuid("technician_id").references(() => users.id, {
      onDelete: "set null",
    }),
    serviceTypeId: uuid("service_type_id")
      .notNull()
      .references(() => serviceTypes.id, { onDelete: "restrict" }),
    couponId: uuid("coupon_id").references(() => coupons.id, {
      onDelete: "set null",
    }),
    couponCode: text("coupon_code"),
    unitQuantity: integer("unit_quantity").notNull().default(1),
    status: text("status").$type<OrderStatus>().notNull().default("pendiente"),
    paymentStatus: text("payment_status")
      .$type<PaymentStatus>()
      .notNull()
      .default("unpaid"),
    address: text("address").notNull(),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    distanceKm: numeric("distance_km", { precision: 6, scale: 2 }),
    siteSpecs: jsonb("site_specs").$type<SiteSpecs>().notNull(),
    productsSubtotalMxn: numeric("products_subtotal_mxn", {
      precision: 10,
      scale: 2,
    })
      .notNull()
      .default("0.00"),
    serviceSubtotalMxn: numeric("service_subtotal_mxn", {
      precision: 10,
      scale: 2,
    })
      .notNull()
      .default("0.00"),
    extrasSubtotalMxn: numeric("extras_subtotal_mxn", {
      precision: 10,
      scale: 2,
    })
      .notNull()
      .default("0.00"),
    discountMxn: numeric("discount_mxn", { precision: 10, scale: 2 })
      .notNull()
      .default("0.00"),
    totalMxn: numeric("total_mxn", { precision: 10, scale: 2 }).notNull(),
    depositPaidMxn: numeric("deposit_paid_mxn", { precision: 10, scale: 2 })
      .notNull()
      .default("0.00"),
    scheduledDate: date("scheduled_date"),
    scheduledSlot: text("scheduled_slot").$type<ScheduledSlot>(),
    requiresInvoice: boolean("requires_invoice").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    internalNotes: text("internal_notes"),
    cancellationReason: text("cancellation_reason"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("orders_customer_created_idx").on(table.customerId, table.createdAt),
    index("orders_status_created_idx").on(table.status, table.createdAt),
    index("orders_scheduled_date_idx").on(table.scheduledDate),
    index("orders_technician_date_idx").on(table.technicianId, table.scheduledDate),
  ]
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: bigint("order_id", { mode: "number" })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    itemType: text("item_type").$type<"product" | "service" | "extra">().notNull(),
    name: text("name").notNull(),
    unitPriceMxn: numeric("unit_price_mxn", { precision: 10, scale: 2 }).notNull(),
    quantity: integer("quantity").notNull().default(1),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("order_items_order_idx").on(table.orderId)]
);

export const orderStatusHistory = pgTable(
  "order_status_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: bigint("order_id", { mode: "number" })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: text("from_status").$type<OrderStatus | null>(),
    toStatus: text("to_status").$type<OrderStatus>().notNull(),
    changedBy: uuid("changed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("order_status_history_order_idx").on(table.orderId, table.createdAt),
  ]
);

export type OrderRecord = typeof orders.$inferSelect;
export type OrderItemRecord = typeof orderItems.$inferSelect;
export type OrderStatusHistoryRecord = typeof orderStatusHistory.$inferSelect;
