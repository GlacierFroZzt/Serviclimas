import type { VercelConfig } from "@vercel/config/v1";

// Se entrega inicialmente en modo Report-Only para auditar Clerk, BotID y Leaflet
// en navegador real antes de cambiar el nombre del header a "Content-Security-Policy".
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://*.clerk.accounts.dev https://challenges.cloudflare.com https://vercel.live",
  "style-src 'self' 'unsafe-inline' https://vercel.live",
  "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com https://*.tile.openstreetmap.org https://img.clerk.com https://vercel.live https://vercel.com",
  "font-src 'self' data: https://assets.vercel.com https://vercel.live",
  "connect-src 'self' https://*.clerk.accounts.dev https://clerk-telemetry.com https://*.tile.openstreetmap.org https://vercel.live wss://ws-us3.pusher.com",
  "frame-src 'self' https://*.clerk.accounts.dev https://challenges.cloudflare.com https://vercel.live",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://*.clerk.accounts.dev",
  "frame-ancestors 'self'",
].join("; ");

export const config: VercelConfig = {
  framework: "nextjs",
  regions: ["pdx1"],
  functions: {
    "src/app/api/schedules/daily-reminders/route.ts": {
      experimentalTriggers: [{ type: "schedule/v1beta" }],
    },
  },
  schedules: {
    "daily-reminders": {
      schedule: "0 9 * * *",
      timezone: "America/Monterrey",
      function: "api/schedules/daily-reminders",
    },
  },
  redirects: [
    { source: "/index.php", destination: "/", permanent: true },
    { source: "/login.php", destination: "/login", permanent: true },
    { source: "/registro.php", destination: "/registro", permanent: true },
    { source: "/perfil.php", destination: "/perfil", permanent: true },
    { source: "/cotizador.php", destination: "/cotizador", permanent: true },
    { source: "/detalle_orden.php", destination: "/perfil", permanent: false },
    {
      source: "/todas_las_rese%C3%B1as.php",
      destination: "/resenas",
      permanent: true,
    },
    {
      source: "/admin_login.php",
      destination: "/login?redirect_url=/admin",
      permanent: false,
    },
    { source: "/admin_dashboard.php", destination: "/admin", permanent: false },
    {
      source: "/admin_editar.php",
      destination: "/admin/ordenes",
      permanent: false,
    },
  ],
  headers: [
    {
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=(self)",
        },
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
        {
          key: "Content-Security-Policy-Report-Only",
          value: CONTENT_SECURITY_POLICY,
        },
      ],
    },
  ],
};
