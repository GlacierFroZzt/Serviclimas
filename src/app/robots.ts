import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/core/config/env";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/catalogo",
          "/servicios",
          "/calculadora-btu",
          "/resenas",
          "/faq",
          "/privacidad",
          "/terminos",
        ],
        disallow: [
          "/admin",
          "/admin/",
          "/tecnico",
          "/tecnico/",
          "/perfil",
          "/cotizador",
          "/ordenes/",
          "/mis-equipos",
          "/rastreo/",
          "/resenas/orden/",
          "/login",
          "/registro",
          "/api/",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
