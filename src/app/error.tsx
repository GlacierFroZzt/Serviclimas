"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <span className="font-mono text-xs font-extrabold uppercase tracking-widest text-[#dc2626]">
        Inconveniente técnico
      </span>
      <h1 className="mt-2 text-2xl font-black uppercase tracking-tight text-white sm:text-4xl">
        Algo no salió como esperábamos
      </h1>
      <p className="mt-3 max-w-md text-xs leading-relaxed text-zinc-400 sm:text-sm">
        No pudimos completar tu solicitud en este momento. Intenta recargar la
        vista o regresa al inicio.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="btn-rojo-premium rounded-full px-6 py-3 text-xs font-extrabold uppercase tracking-wider"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Reintentar</span>
        </button>
        <Link
          href="/"
          className="rounded-full border border-zinc-700 bg-zinc-900 px-6 py-3 text-xs font-bold uppercase tracking-wider text-zinc-200 transition hover:text-white"
        >
          Ir al inicio
        </Link>
      </div>
    </main>
  );
}
