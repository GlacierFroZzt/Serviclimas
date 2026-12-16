"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eraser, Loader2, PenTool } from "lucide-react";

export function SignaturePad({ orderId }: { orderId: number }) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [hasStroke, setHasStroke] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, []);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    drawingRef.current = true;
    setHasStroke(true);
    setFeedback(null);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  }

  function handlePointerUp() {
    drawingRef.current = false;
  }

  function handleClear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
    setFeedback(null);
  }

  async function handleSave() {
    const canvas = canvasRef.current;
    if (!canvas || !hasStroke) {
      setFeedback({ type: "err", text: "Pide al cliente firmar antes de guardar." });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (!blob) {
        setFeedback({ type: "err", text: "No se pudo generar la imagen de la firma." });
        setSaving(false);
        return;
      }

      const fd = new FormData();
      fd.set("kind", "signature");
      fd.set("note", "Firma digital de conformidad del cliente");
      fd.set("file", new File([blob], "firma-cliente.png", { type: "image/png" }));

      const res = await fetch(`/api/orders/${orderId}/evidence`, {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error ?? "No se pudo guardar la firma." });
      } else {
        setFeedback({ type: "ok", text: "Firma guardada correctamente." });
        handleClear();
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Error de red al guardar la firma." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-[#27272a] bg-[#09090b] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-zinc-200">
          <PenTool className="h-3.5 w-3.5 text-[#dc2626]" />
          Firma digital de conformidad
        </span>
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-1 rounded border border-zinc-700 px-2 py-1 text-[10px] font-bold text-zinc-300 hover:text-white cursor-pointer"
        >
          <Eraser className="h-3 w-3" />
          Limpiar
        </button>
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

      <canvas
        ref={canvasRef}
        width={600}
        height={220}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="w-full touch-none rounded-lg border border-zinc-700 bg-white cursor-crosshair"
      />
      <p className="text-[10px] text-zinc-500">
        Traza con el dedo o puntero dentro del recuadro blanco.
      </p>

      <button
        type="button"
        onClick={handleSave}
        disabled={saving || !hasStroke}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-emerald-600 disabled:opacity-50 cursor-pointer"
      >
        {saving ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Check className="h-4 w-4" />
        )}
        <span>{saving ? "Guardando firma..." : "Guardar firma"}</span>
      </button>
    </div>
  );
}
