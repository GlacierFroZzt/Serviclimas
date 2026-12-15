import { logger } from "@/core/observability/logger";
import { checkRateLimit } from "@/core/security/rate-limit";

export const dynamic = "force-dynamic";

const NOMINATIM_HEADERS = {
  "User-Agent": "ServiclimasWeb/1.0 (https://serviclimas.vercel.app)",
  "Accept-Language": "es-MX,es;q=0.9",
};

// Caja aproximada de Nuevo León (AMM, Santiago, Allende y Montemorelos) para priorizar resultados
const NUEVO_LEON_VIEWBOX = "-100.75,26.05,-99.55,25.05";

export async function GET(req: Request) {
  const rl = await checkRateLimit("geocode");
  if (!rl.allowed) {
    return Response.json(
      { error: "Demasiadas búsquedas de dirección. Espera un momento." },
      { status: 429 }
    );
  }

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim();
  const latParam = url.searchParams.get("lat")?.trim();
  const lngParam = url.searchParams.get("lng")?.trim();

  try {
    if (q && q.length >= 3) {
      const target = new URL("https://nominatim.openstreetmap.org/search");
      target.searchParams.set("q", q);
      target.searchParams.set("format", "jsonv2");
      target.searchParams.set("addressdetails", "1");
      target.searchParams.set("limit", "5");
      target.searchParams.set("countrycodes", "mx");
      target.searchParams.set("viewbox", NUEVO_LEON_VIEWBOX);

      const res = await fetch(target.toString(), {
        headers: NOMINATIM_HEADERS,
        cache: "no-store",
      });
      if (!res.ok) {
        return Response.json({ results: [] });
      }
      const data = (await res.json()) as Array<{
        display_name?: string;
        lat?: string;
        lon?: string;
      }>;
      const results = data
        .map((item) => ({
          label: item.display_name ?? "",
          lat: Number.parseFloat(item.lat ?? ""),
          lng: Number.parseFloat(item.lon ?? ""),
        }))
        .filter(
          (r) => r.label && Number.isFinite(r.lat) && Number.isFinite(r.lng)
        );

      return Response.json({ results });
    }

    if (latParam && lngParam) {
      const lat = Number.parseFloat(latParam);
      const lng = Number.parseFloat(lngParam);
      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        return Response.json({ error: "Coordenadas inválidas" }, { status: 400 });
      }

      const target = new URL("https://nominatim.openstreetmap.org/reverse");
      target.searchParams.set("lat", lat.toFixed(6));
      target.searchParams.set("lon", lng.toFixed(6));
      target.searchParams.set("format", "jsonv2");
      target.searchParams.set("zoom", "18");

      const res = await fetch(target.toString(), {
        headers: NOMINATIM_HEADERS,
        cache: "no-store",
      });
      if (!res.ok) {
        return Response.json({ address: null });
      }
      const data = (await res.json()) as { display_name?: string };
      return Response.json({ address: data.display_name ?? null });
    }

    return Response.json({ error: "Parámetros faltantes" }, { status: 400 });
  } catch (err) {
    logger.error("geocode_proxy_failed", err);
    return Response.json(
      { error: "No se pudo consultar el servicio de mapas." },
      { status: 502 }
    );
  }
}
