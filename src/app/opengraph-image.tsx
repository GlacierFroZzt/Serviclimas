import { ImageResponse } from "next/og";

export const alt =
  "SERVICLIMAS — Venta, instalación y mantenimiento de aires acondicionados en Santiago y Monterrey, Nuevo León";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "radial-gradient(circle at 80% 20%, #450a0a 0%, #16161a 45%, #0c0c0e 100%)",
          color: "#f4f4f5",
          fontFamily: "sans-serif",
          border: "8px solid #27272a",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", fontSize: 44, fontWeight: 900, letterSpacing: 4 }}>
            <span>SERVI</span>
            <span style={{ color: "#dc2626" }}>CLIMAS</span>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 20,
              fontWeight: 700,
              color: "#fca5a5",
              background: "rgba(127, 29, 29, 0.45)",
              border: "2px solid rgba(185, 28, 28, 0.8)",
              borderRadius: 999,
              padding: "10px 24px",
              letterSpacing: 2,
            }}
          >
            SANTIAGO, NUEVO LEÓN
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 960 }}>
          <div
            style={{
              display: "flex",
              fontSize: 64,
              fontWeight: 900,
              lineHeight: 1.08,
              letterSpacing: -1,
              color: "#ffffff",
            }}
          >
            Venta, instalación y mantenimiento de minisplits
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#a1a1aa", lineHeight: 1.35 }}>
            Cotiza en línea al instante con ubicación GPS, calculadora de BTU y
            precios transparentes.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #27272a",
            paddingTop: 28,
            fontSize: 22,
            color: "#d4d4d8",
            fontWeight: 700,
          }}
        >
          <span>Santiago · Allende · Montemorelos · Área Metropolitana de Monterrey</span>
          <span style={{ color: "#dc2626" }}>Cotizador 24/7</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
