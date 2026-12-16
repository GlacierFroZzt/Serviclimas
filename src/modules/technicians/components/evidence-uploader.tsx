"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, Upload } from "lucide-react";

export function EvidenceUploader({ orderId }: { orderId: number }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [kind, setKind] = useState<"before" | "after">("before");
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setFeedback({ type: "err", text: "Selecciona o toma una foto primero." });
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.set("kind", kind);
      fd.set("note", note);
      fd.set("file", file);

      const res = await fetch(`/api/orders/${orderId}/evidence`, {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error ?? "No se pudo subir la foto." });
      } else {
        setFeedback({ type: "ok", text: "Foto guardada en almacenamiento privado." });
        setNote("");
        if (fileRef.current) fileRef.current.value = "";
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Error de red al subir la evidencia." });
    } finally {
      setUploading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-xl border border-[#27272a] bg-[#09090b] p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-zinc-200">
          <Camera className="h-3.5 w-3.5 text-[#dc2626]" />
          Subir foto de evidencia
        </span>
        <div className="inline-flex rounded-lg border border-zinc-800 bg-[#121215] p-0.5 text-[10px] font-bold">
          <button
            type="button"
            onClick={() => setKind("before")}
            className={`rounded px-2.5 py-1 cursor-pointer ${
              kind === "before" ? "bg-[#dc2626] text-white" : "text-zinc-400"
            }`}
          >
            Antes
          </button>
          <button
            type="button"
            onClick={() => setKind("after")}
            className={`rounded px-2.5 py-1 cursor-pointer ${
              kind === "after" ? "bg-emerald-700 text-white" : "text-zinc-400"
            }`}
          >
            Después
          </button>
        </div>
      </div>

      {feedback && (
        <p
          className={`rounded-lg px-3 py-2 text-[11px] font-medium ${
            feedback.type === "ok"
              ? "border border-emerald-800 bg-emerald-950/50 text-emerald-200"
              : "border border-rose-800 bg-rose-950/50 text-rose-200"
          }`}
        >
          {feedback.text}
        </p>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="block w-full rounded-lg border border-zinc-800 bg-[#121215] px-3 py-2.5 text-xs text-zinc-300 file:mr-3 file:rounded file:border-0 file:bg-zinc-800 file:px-3 file:py-1 file:text-[11px] file:font-bold file:text-white"
      />
      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={200}
        placeholder="Nota breve (ej. Evaporador instalado y drenaje probado)"
        className="input-oscuro w-full text-xs"
      />
      <button
        type="submit"
        disabled={uploading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-800 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#dc2626] disabled:opacity-50 cursor-pointer"
      >
        {uploading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Upload className="h-4 w-4" />
        )}
        <span>{uploading ? "Subiendo..." : `Guardar foto (${kind === "before" ? "Antes" : "Después"})`}</span>
      </button>
    </form>
  );
}
