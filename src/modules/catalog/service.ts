import { and, asc, desc, eq, ilike, ne, or } from "drizzle-orm";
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
  sortOrder: number;
}

export interface CatalogFilterInput {
  q?: string;
  brand?: string;
  tonnage?: string;
  voltage?: string;
  inverter?: "si" | "no" | "";
  mode?: "solo_frio" | "frio_calor" | "";
  sort?: "destacados" | "precio_asc" | "precio_desc" | "";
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
    sortOrder: row.sortOrder,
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

export async function listAllProductsForAdmin(): Promise<ProductDto[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(products)
    .orderBy(asc(products.sortOrder), desc(products.createdAt));
  return rows.map(mapProduct);
}

export async function searchCatalogProducts(filters: CatalogFilterInput) {
  const db = getDb();
  const conditions = [eq(products.isActive, true)];

  if (filters.q?.trim()) {
    const pattern = `%${filters.q.trim()}%`;
    const searchCond = or(
      ilike(products.name, pattern),
      ilike(products.brand, pattern),
      ilike(products.description, pattern)
    );
    if (searchCond) conditions.push(searchCond);
  }
  if (filters.brand?.trim()) {
    conditions.push(eq(products.brand, filters.brand.trim()));
  }
  if (filters.tonnage?.trim()) {
    const t = Number.parseFloat(filters.tonnage);
    if (Number.isFinite(t)) {
      conditions.push(eq(products.tonnage, t.toFixed(1)));
    }
  }
  if (filters.voltage === "110V" || filters.voltage === "220V") {
    conditions.push(eq(products.voltage, filters.voltage));
  }
  if (filters.inverter === "si") {
    conditions.push(eq(products.isInverter, true));
  } else if (filters.inverter === "no") {
    conditions.push(eq(products.isInverter, false));
  }
  if (filters.mode === "solo_frio" || filters.mode === "frio_calor") {
    conditions.push(eq(products.mode, filters.mode));
  }

  const orderBy =
    filters.sort === "precio_asc"
      ? [asc(products.priceMxn), asc(products.name)]
      : filters.sort === "precio_desc"
        ? [desc(products.priceMxn), asc(products.name)]
        : [desc(products.isFeatured), asc(products.sortOrder), asc(products.name)];

  const [rows, allActive] = await Promise.all([
    db
      .select()
      .from(products)
      .where(and(...conditions))
      .orderBy(...orderBy),
    db
      .select({ brand: products.brand, tonnage: products.tonnage })
      .from(products)
      .where(eq(products.isActive, true)),
  ]);

  const brands = Array.from(new Set(allActive.map((r) => r.brand))).sort();
  const tonnages = Array.from(new Set(allActive.map((r) => Number(r.tonnage))))
    .sort((a, b) => a - b);

  return {
    items: rows.map(mapProduct),
    brands,
    tonnages,
  };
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

export async function getProductForAdminById(id: string): Promise<ProductDto | null> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  return row ? mapProduct(row) : null;
}

export async function listRelatedProducts(
  excludeId: string,
  limit = 3
): Promise<ProductDto[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.isActive, true), ne(products.id, excludeId)))
    .orderBy(desc(products.isFeatured), asc(products.sortOrder))
    .limit(limit);
  return rows.map(mapProduct);
}
