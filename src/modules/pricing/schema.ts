import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export type PricingRuleCategory =
  | "floor"
  | "electrical"
  | "mount"
  | "distance"
  | "extra"
  | "b2b";

export type CouponDiscountType = "fixed" | "percent";

export const serviceTypes = pgTable("service_types", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  basePriceMxn: numeric("base_price_mxn", { precision: 10, scale: 2 }).notNull(),
  estimatedMinutes: integer("estimated_minutes").notNull().default(120),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const pricingRules = pgTable(
  "pricing_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    category: text("category").$type<PricingRuleCategory>().notNull(),
    code: text("code").notNull().unique(),
    label: text("label").notNull(),
    helperText: text("helper_text"),
    amountMxn: numeric("amount_mxn", { precision: 10, scale: 2 }).notNull(),
    isPercentage: boolean("is_percentage").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("pricing_rules_category_idx").on(
      table.category,
      table.isActive,
      table.sortOrder
    ),
  ]
);

export const coupons = pgTable(
  "coupons",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull().unique(),
    description: text("description").notNull().default(""),
    discountType: text("discount_type").$type<CouponDiscountType>().notNull(),
    value: numeric("value", { precision: 10, scale: 2 }).notNull(),
    minOrderMxn: numeric("min_order_mxn", { precision: 10, scale: 2 })
      .notNull()
      .default("0.00"),
    maxUses: integer("max_uses"),
    usedCount: integer("used_count").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("coupons_active_idx").on(table.isActive, table.code)]
);

export type ServiceTypeRecord = typeof serviceTypes.$inferSelect;
export type PricingRuleRecord = typeof pricingRules.$inferSelect;
export type CouponRecord = typeof coupons.$inferSelect;
