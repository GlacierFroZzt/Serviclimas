import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";

export default function RegistroPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Volver al inicio</span>
        </Link>
        <span className="text-sm font-black tracking-wider text-white">
          SERVI<span className="text-[#dc2626]">CLIMAS</span>
        </span>
      </div>
      <SignUp routing="path" path="/registro" signInUrl="/login" />
    </main>
  );
}
