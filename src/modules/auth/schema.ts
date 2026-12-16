import {
  boolean,
  doublePrecision,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { UserRole } from "@/core/config/constants";

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    externalAuthId: text("external_auth_id").notNull().unique(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    phone: text("phone").notNull().default(""),
    role: text("role").$type<UserRole>().notNull().default("particular"),
    isActive: boolean("is_active").notNull().default(true),
    companyName: text("company_name"),
    rfc: text("rfc"),
    fiscalRegime: text("fiscal_regime"),
    fiscalZipCode: text("fiscal_zip_code"),
    cfdiUse: text("cfdi_use"),
    billingEmail: text("billing_email"),
    defaultAddress: text("default_address"),
    defaultLat: doublePrecision("default_lat"),
    defaultLng: doublePrecision("default_lng"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("users_role_idx").on(table.role)]
);

export type UserRecord = typeof users.$inferSelect;
export type NewUserRecord = typeof users.$inferInsert;
