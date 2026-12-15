"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { requireAdmin } from "@/core/security/guards";
import { deletePublicAsset } from "@/core/storage/blob";
import { toMoneyString } from "@/core/utils/format";
import { recordAuditLog } from "@/modules/admin/audit";
import { products } from "./schema";
import { upsertProductSchema } from "./validators";

export interface CatalogActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

function isBlobUrl(url: string): boolean {
  return /^https:\/\/.+\.public\.blob\.vercel-storage\.com\//.test(url);
}

export async function upsertProductAction(
  _prev: CatalogActionState,
  formData: FormData
): Promise<CatalogActionState> {
  const admin = await requireAdmin();

  const parsed = upsertProductSchema.safeParse({
    id: String(formData.get("id") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    brand: String(formData.get("brand") ?? ""),
    name: String(formData.get("name") ?? ""),
    tonnage: formData.get("tonnage"),
    btu: formData.get("btu"),
    voltage: String(formData.get("voltage") ?? "220V"),
    isInverter: formData.get("isInverter") === "on",
    mode: String(formData.get("mode") ?? "solo_frio"),
    badge: String(formData.get("badge") ?? ""),
    description: String(formData.get("description") ?? ""),
    priceMxn: formData.get("priceMxn"),
    compareAtPriceMxn: String(formData.get("compareAtPriceMxn") ?? ""),
    stock: formData.get("stock") ?? 0,
    imageUrl: String(formData.get("imageUrl") ?? ""),
    isFeatured: formData.get("isFeatured") === "on",
    isActive: formData.get("isActive") === "on",
    sortOrder: formData.get("sortOrder") ?? 10,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Revisa los campos del equipo.",
    };
  }

  const data = parsed.data;
  const db = getDb();

  try {
    if (data.id) {
      const [existing] = await db
        .select({ imageUrl: products.imageUrl })
        .from(products)
        .where(eq(products.id, data.id))
        .limit(1);

      await db
        .update(products)
        .set({
          slug: data.slug,
          brand: data.brand,
          name: data.name,
          tonnage: data.tonnage.toFixed(1),
          btu: data.btu,
          voltage: data.voltage,
          isInverter: data.isInverter,
          mode: data.mode,
          badge: data.badge,
          description: data.description,
          priceMxn: toMoneyString(data.priceMxn),
          compareAtPriceMxn: data.compareAtPriceMxn
            ? toMoneyString(data.compareAtPriceMxn)
            : null,
          stock: data.stock,
          imageUrl: data.imageUrl,
          isFeatured: data.isFeatured,
          isActive: data.isActive,
          sortOrder: data.sortOrder,
          updatedAt: new Date(),
        })
        .where(eq(products.id, data.id));

      if (
        existing?.imageUrl &&
        existing.imageUrl !== data.imageUrl &&
        isBlobUrl(existing.imageUrl)
      ) {
        await deletePublicAsset(existing.imageUrl).catch((e) =>
          logger.warn("blob_cleanup_failed", { error: String(e) })
        );
      }

      await recordAuditLog({
        actorId: admin.id,
        action: "product.updated",
        entity: "products",
        entityId: data.id,
        diff: { name: data.name, priceMxn: data.priceMxn, stock: data.stock },
      });
    } else {
      const [created] = await db
        .insert(products)
        .values({
          slug: data.slug,
          brand: data.brand,
          name: data.name,
          tonnage: data.tonnage.toFixed(1),
          btu: data.btu,
          voltage: data.voltage,
          isInverter: data.isInverter,
          mode: data.mode,
          badge: data.badge,
          description: data.description,
          priceMxn: toMoneyString(data.priceMxn),
          compareAtPriceMxn: data.compareAtPriceMxn
            ? toMoneyString(data.compareAtPriceMxn)
            : null,
          stock: data.stock,
          imageUrl: data.imageUrl,
          isFeatured: data.isFeatured,
          isActive: data.isActive,
          sortOrder: data.sortOrder,
        })
        .returning({ id: products.id });

      await recordAuditLog({
        actorId: admin.id,
        action: "product.created",
        entity: "products",
        entityId: created?.id ?? data.slug,
        diff: { name: data.name, priceMxn: data.priceMxn },
      });
    }

    revalidatePath("/");
    revalidatePath("/catalogo");
    revalidatePath(`/catalogo/${data.slug}`);
    revalidatePath("/cotizador");
    revalidatePath("/calculadora-btu");
    revalidatePath("/admin/catalogo");
  } catch (err) {
    logger.error("product_upsert_failed", err);
    return {
      status: "error",
      message: "No se pudo guardar el equipo (verifica que el slug no esté repetido).",
    };
  }

  redirect("/admin/catalogo");
}

export async function toggleProductActiveAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const nextActive = formData.get("nextActive") === "true";
  if (!id) return;

  try {
    const db = getDb();
    await db
      .update(products)
      .set({ isActive: nextActive, updatedAt: new Date() })
      .where(eq(products.id, id));

    await recordAuditLog({
      actorId: admin.id,
      action: nextActive ? "product.enabled" : "product.disabled",
      entity: "products",
      entityId: id,
    });

    revalidatePath("/");
    revalidatePath("/catalogo");
    revalidatePath("/cotizador");
    revalidatePath("/admin/catalogo");
  } catch (err) {
    logger.error("product_toggle_failed", err);
  }
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  try {
    const db = getDb();
    const [existing] = await db
      .select({ imageUrl: products.imageUrl, name: products.name })
      .from(products)
      .where(eq(products.id, id))
      .limit(1);

    await db.delete(products).where(eq(products.id, id));

    if (existing?.imageUrl && isBlobUrl(existing.imageUrl)) {
      await deletePublicAsset(existing.imageUrl).catch((e) =>
        logger.warn("blob_delete_failed", { error: String(e) })
      );
    }

    await recordAuditLog({
      actorId: admin.id,
      action: "product.deleted",
      entity: "products",
      entityId: id,
      diff: { name: existing?.name },
    });

    revalidatePath("/");
    revalidatePath("/catalogo");
    revalidatePath("/cotizador");
    revalidatePath("/admin/catalogo");
  } catch (err) {
    logger.error("product_delete_failed", err);
  }
}
