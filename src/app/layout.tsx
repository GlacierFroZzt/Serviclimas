import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { esMX } from "@clerk/localizations";
import { Analytics } from "@vercel/analytics/next";
import { getSiteUrl } from "@/core/config/env";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const siteUrl = getSiteUrl();
const defaultDescription =
  "Cotiza en línea la instalación, mantenimiento y compra de tu minisplit en Santiago, Allende, Montemorelos y el Área Metropolitana de Monterrey, N.L. Ubicación GPS, precios transparentes y atención profesional.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "SERVICLIMAS | Venta e Instalación de Aires Acondicionados en Santiago, N.L.",
    template: "%s | SERVICLIMAS",
  },
  description: defaultDescription,
  keywords: [
    "instalación de minisplits en Santiago Nuevo León",
    "mantenimiento de aires acondicionados Nuevo León",
    "climas Santiago N.L.",
    "minisplits Allende Nuevo León",
    "aire acondicionado Montemorelos",
    "instalación de climas Monterrey",
    "reparación de minisplits Área Metropolitana de Monterrey",
    "recarga de gas minisplit",
    "SERVICLIMAS",
  ],
  openGraph: {
    type: "website",
    locale: "es_MX",
    url: siteUrl,
    siteName: "SERVICLIMAS",
    title: "SERVICLIMAS | Aires Acondicionados en Santiago y Monterrey, N.L.",
    description: defaultDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: "SERVICLIMAS | Aires Acondicionados en Santiago y Monterrey, N.L.",
    description: defaultDescription,
  },
  alternates: {
    canonical: "/",
  },
};

const clerkAppearance = {
  variables: {
    colorPrimary: "#dc2626",
    colorBackground: "#16161a",
    colorInputBackground: "#0c0c0e",
    colorInputText: "#f4f4f5",
    colorText: "#f4f4f5",
    colorTextSecondary: "#a1a1aa",
    colorNeutral: "#f4f4f5",
    colorDanger: "#f43f5e",
    borderRadius: "0.65rem",
  },
  elements: {
    card: "bg-[#16161a] border border-[#27272a] shadow-2xl",
    headerTitle: "text-white font-black uppercase tracking-tight",
    headerSubtitle: "text-zinc-400 text-xs",
    socialButtonsBlockButton:
      "bg-[#111115] border border-[#27272a] text-white hover:bg-zinc-800",
    formButtonPrimary:
      "bg-[#dc2626] hover:bg-[#b91c1c] text-white font-bold uppercase tracking-wider text-xs",
    footerActionLink: "text-red-400 hover:text-red-300 font-bold",
    formFieldInput:
      "bg-[#0c0c0e] border border-[#27272a] text-white focus:border-[#dc2626]",
    formFieldLabel:
      "text-[10px] font-extrabold uppercase tracking-widest text-zinc-400",
    dividerLine: "bg-[#27272a]",
    dividerText: "text-zinc-500 text-xs",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  return (
    <html lang="es" className={`dark ${inter.variable}`}>
      <body className="min-h-screen bg-[#0c0c0e] font-sans text-[#f4f4f5] antialiased">
        <ClerkProvider
          publishableKey={publishableKey}
          localization={esMX}
          appearance={clerkAppearance}
        >
          <div className="glow-bg" aria-hidden="true" />
          <div className="relative z-10 flex min-h-screen flex-col">
            {children}
          </div>
          <Analytics />
        </ClerkProvider>
      </body>
    </html>
  );
}
