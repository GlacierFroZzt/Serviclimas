import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/core/db";
import { toMoneyNumber } from "@/core/utils/format";
import { products, type ProductRecord } from "./schema";

export interface ProductDto {
  id: string;
  slug: string;
  brand: string;
  name: string;
  tonnage: number;
  btu: number;
  voltage: string;
  isInverter: boolean;
  mode: "solo_frio" | "frio_calor";
  badge: string | null;
  description: string;
  priceMxn: number;
  compareAtPriceMxn: number | null;
  stock: number;
  imageUrl: string;
  isFeatured: boolean;
  isActive: boolean;
}

function mapProduct(row: ProductRecord): ProductDto {
  return {
    id: row.id,
    slug: row.slug,
    brand: row.brand,
    name: row.name,
    tonnage: Number.parseFloat(row.tonnage),
    btu: row.btu,
    voltage: row.voltage,
    isInverter: row.isInverter,
    mode: row.mode,
    badge: row.badge,
    description: row.description,
    priceMxn: toMoneyNumber(row.priceMxn),
    compareAtPriceMxn: row.compareAtPriceMxn
      ? toMoneyNumber(row.compareAtPriceMxn)
      : null,
    stock: row.stock,
    imageUrl: row.imageUrl,
    isFeatured: row.isFeatured,
    isActive: row.isActive,
  };
}

export async function listFeaturedProducts(): Promise<ProductDto[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.isActive, true), eq(products.isFeatured, true)))
    .orderBy(asc(products.sortOrder), asc(products.name));
  return rows.map(mapProduct);
}

export async function listActiveProducts(): Promise<ProductDto[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(products)
    .where(eq(products.isActive, true))
    .orderBy(asc(products.sortOrder), asc(products.name));
  return rows.map(mapProduct);
}

export async function getProductBySlug(slug: string): Promise<ProductDto | null> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.isActive, true)))
    .limit(1);
  return row ? mapProduct(row) : null;
}

export async function getProductById(id: string): Promise<ProductDto | null> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(products)
    .where(and(eq(products.id, id), eq(products.isActive, true)))
    .limit(1);
  return row ? mapProduct(row) : null;
}
