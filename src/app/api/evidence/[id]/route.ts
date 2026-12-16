import { logger } from "@/core/observability/logger";
import { getPrivateAsset } from "@/core/storage/blob";
import { getCurrentAppUser } from "@/modules/auth/service";
import { getEvidenceWithOrder } from "@/modules/technicians/service";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentAppUser();
    if (!user) {
      return Response.json({ error: "No autenticado" }, { status: 401 });
    }

    const { id } = await context.params;
    const record = await getEvidenceWithOrder(id).catch(() => null);
    if (!record) {
      return Response.json({ error: "Evidencia no encontrada" }, { status: 404 });
    }

    const canView =
      user.role === "admin" ||
      record.orderCustomerId === user.id ||
      (user.role === "tecnico" && record.orderTechnicianId === user.id);

    if (!canView) {
      return Response.json({ error: "Acceso denegado" }, { status: 403 });
    }

    const result = await getPrivateAsset(record.evidence.blobPathname);
    if (!result || result.statusCode !== 200) {
      return Response.json(
        { error: "Archivo no disponible en almacenamiento privado." },
        { status: 404 }
      );
    }

    const filename = (
      record.evidence.fileName ?? `${record.evidence.kind}-${record.orderFolio}.png`
    )
      .replace(/[^a-zA-Z0-9._-]+/g, "_")
      .slice(0, 80);

    return new Response(result.stream, {
      status: 200,
      headers: {
        "Content-Type":
          record.evidence.contentType ??
          result.blob.contentType ??
          "application/octet-stream",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    logger.error("evidence_stream_failed", err);
    return Response.json(
      { error: "No se pudo cargar la evidencia." },
      { status: 500 }
    );
  }
}
