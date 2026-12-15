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

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    brand: text("brand").notNull(),
    name: text("name").notNull(),
    tonnage: numeric("tonnage", { precision: 3, scale: 1 }).notNull(),
    btu: integer("btu").notNull(),
    voltage: text("voltage").notNull(),
    isInverter: boolean("is_inverter").notNull().default(false),
    mode: text("mode").$type<"solo_frio" | "frio_calor">().notNull().default("solo_frio"),
    badge: text("badge"),
    description: text("description").notNull(),
    priceMxn: numeric("price_mxn", { precision: 10, scale: 2 }).notNull(),
    compareAtPriceMxn: numeric("compare_at_price_mxn", { precision: 10, scale: 2 }),
    stock: integer("stock").notNull().default(0),
    imageUrl: text("image_url").notNull(),
    isFeatured: boolean("is_featured").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("products_featured_active_idx").on(table.isFeatured, table.isActive, table.sortOrder),
  ]
);

export type ProductRecord = typeof products.$inferSelect;
export type NewProductRecord = typeof products.$inferInsert;
