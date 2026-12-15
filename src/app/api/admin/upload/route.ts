import { logger } from "@/core/observability/logger";
import { uploadPublicAsset } from "@/core/storage/blob";
import { getCurrentAppUser } from "@/modules/auth/service";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_BYTES = 4 * 1024 * 1024; // 4 MB (debajo del límite de 4.5 MB de Vercel Functions)

export async function POST(req: Request) {
  try {
    const user = await getCurrentAppUser();
    if (!user) {
      return Response.json({ error: "No autenticado" }, { status: 401 });
    }
    if (user.role !== "admin") {
      return Response.json({ error: "Acceso denegado" }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return Response.json(
        { error: "Adjunta un archivo de imagen válido." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return Response.json(
        { error: "Formato no permitido. Usa JPG, PNG, WEBP o AVIF." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_BYTES) {
      return Response.json(
        { error: "La imagen debe pesar máximo 4 MB." },
        { status: 400 }
      );
    }

    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .slice(-60);
    const blob = await uploadPublicAsset(
      `catalog/${safeName || "equipo.jpg"}`,
      file,
      file.type
    );

    logger.info("catalog_image_uploaded", {
      adminId: user.id,
      pathname: blob.pathname,
      size: file.size,
    });

    return Response.json({ url: blob.url, pathname: blob.pathname });
  } catch (err) {
    logger.error("catalog_image_upload_failed", err);
    return Response.json(
      { error: "Error interno al subir la imagen." },
      { status: 500 }
    );
  }
}
