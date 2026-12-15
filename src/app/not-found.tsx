import Link from "next/link";
import { Home } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <span className="font-mono text-xs font-extrabold uppercase tracking-widest text-[#dc2626]">
        Error 404
      </span>
      <h1 className="mt-2 text-3xl font-black uppercase tracking-tight text-white sm:text-5xl">
        Página no encontrada
      </h1>
      <p className="mt-3 max-w-md text-xs leading-relaxed text-zinc-400 sm:text-sm">
        La ruta que buscas no existe o fue movida durante la actualización de
        SERVICLIMAS.
      </p>
      <Link
        href="/"
        className="btn-rojo-premium mt-8 rounded-full px-6 py-3 text-xs font-extrabold uppercase tracking-wider"
      >
        <Home className="h-4 w-4" />
        <span>Volver al inicio</span>
      </Link>
    </main>
  );
}
