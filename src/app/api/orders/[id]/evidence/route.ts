import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { EVIDENCE_KINDS, type EvidenceKind } from "@/core/config/constants";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { checkRateLimit } from "@/core/security/rate-limit";
import { uploadPrivateAsset } from "@/core/storage/blob";
import { getCurrentAppUser } from "@/modules/auth/service";
import { orders } from "@/modules/orders/schema";
import { orderEvidence } from "@/modules/technicians/schema";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentAppUser();
    if (!user) {
      return Response.json({ error: "No autenticado" }, { status: 401 });
    }
    if (user.role !== "tecnico" && user.role !== "admin") {
      return Response.json({ error: "Acceso denegado" }, { status: 403 });
    }

    const rl = await checkRateLimit("mutation", `evidence:${user.id}`);
    if (!rl.allowed) {
      return Response.json(
        { error: "Demasiadas cargas seguidas. Espera un momento." },
        { status: 429 }
      );
    }

    const { id } = await context.params;
    const orderId = Number.parseInt(id, 10);
    if (!Number.isFinite(orderId) || orderId <= 0) {
      return Response.json({ error: "ID de orden inválido" }, { status: 400 });
    }

    const db = getDb();
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order) {
      return Response.json({ error: "Orden no encontrada" }, { status: 404 });
    }
    if (user.role !== "admin" && order.technicianId !== user.id) {
      return Response.json({ error: "Orden no asignada a tu usuario" }, { status: 403 });
    }
    if (order.status === "cancelado") {
      return Response.json(
        { error: "No se puede subir evidencia a una orden cancelada." },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const kindRaw = String(formData.get("kind") ?? "");
    const note = String(formData.get("note") ?? "").trim().slice(0, 200);
    const file = formData.get("file");

    if (!(EVIDENCE_KINDS as readonly string[]).includes(kindRaw)) {
      return Response.json({ error: "Tipo de evidencia inválido." }, { status: 400 });
    }
    const kind = kindRaw as EvidenceKind;

    if (!(file instanceof File)) {
      return Response.json({ error: "Adjunta una imagen válida." }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return Response.json(
        { error: "Formato no permitido. Usa JPG, PNG o WEBP." },
        { status: 400 }
      );
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return Response.json(
        { error: "La imagen debe pesar máximo 4 MB." },
        { status: 400 }
      );
    }

    const safeName = (file.name || `${kind}.png`)
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .slice(-60);
    const blob = await uploadPrivateAsset(
      `evidence/${order.folio}/${kind}-${safeName}`,
      file,
      file.type
    );

    const [created] = await db
      .insert(orderEvidence)
      .values({
        orderId: order.id,
        uploadedBy: user.id,
        kind,
        blobPathname: blob.pathname,
        fileName: (file.name || `${kind}.png`).slice(0, 120),
        contentType: file.type,
        note: note || null,
      })
      .returning();

    revalidatePath(`/tecnico/ordenes/${order.id}`);
    revalidatePath(`/admin/ordenes/${order.id}`);
    revalidatePath(`/ordenes/${order.id}`);

    return Response.json({ evidence: created });
  } catch (err) {
    logger.error("evidence_upload_failed", err);
    return Response.json(
      { error: "Error interno al guardar la evidencia." },
      { status: 500 }
    );
  }
}
