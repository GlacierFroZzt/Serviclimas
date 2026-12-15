"use client";

import { useActionState, useEffect, useState } from "react";
import { CheckCircle2, PenSquare, X } from "lucide-react";
import {
  createReviewAction,
  type ReviewActionState,
} from "@/modules/reviews/actions";

const initialState: ReviewActionState = { status: "idle" };

export function ReviewModal({ defaultName = "" }: { defaultName?: string }) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [state, action, pending] = useActionState(
    createReviewAction,
    initialState
  );

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function handleOpen() {
    setFormKey((k) => k + 1);
    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-zinc-700 active:scale-95 cursor-pointer"
      >
        <PenSquare className="h-3.5 w-3.5" />
        <span>Dejar mi reseña</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-md overflow-hidden rounded-xl border border-[#27272a] bg-[#16161a] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#27272a] bg-[#1a1a20] px-6 py-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Dejar testimonio
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar ventana"
                className="text-zinc-400 transition hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {state.status === "success" ? (
              <div className="space-y-4 p-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                <p className="text-sm font-semibold text-white">
                  {state.message}
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="btn-rojo-premium w-full rounded-lg py-3 text-xs font-bold uppercase tracking-wider"
                >
                  Entendido
                </button>
              </div>
            ) : (
              <form key={formKey} action={action} className="space-y-4 p-6">
                {state.status === "error" && state.message && (
                  <div className="rounded-lg border border-rose-800 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
                    {state.message}
                  </div>
                )}

                <div>
                  <label htmlFor="review-author" className="label-formulario mb-1.5">
                    Tu nombre o apodo
                  </label>
                  <input
                    id="review-author"
                    type="text"
                    name="authorName"
                    required
                    minLength={2}
                    maxLength={60}
                    defaultValue={defaultName}
                    placeholder="Ej. Carlos Mendoza"
                    className="input-oscuro w-full text-sm"
                  />
                  {state.fieldErrors?.authorName?.[0] && (
                    <p className="mt-1 text-[11px] text-rose-400">
                      {state.fieldErrors.authorName[0]}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="review-rating" className="label-formulario mb-1.5">
                    Calificación del servicio
                  </label>
                  <select
                    id="review-rating"
                    name="rating"
                    defaultValue="5"
                    required
                    className="input-oscuro w-full text-sm"
                  >
                    <option value="5">5 estrellas — Excelente servicio</option>
                    <option value="4">4 estrellas — Muy bueno</option>
                    <option value="3">3 estrellas — Regular</option>
                    <option value="2">2 estrellas — Malo</option>
                    <option value="1">1 estrella — Deficiente</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="review-comment" className="label-formulario mb-1.5">
                    Tu comentario
                  </label>
                  <textarea
                    id="review-comment"
                    name="comment"
                    required
                    minLength={10}
                    maxLength={400}
                    rows={4}
                    placeholder="¿Cómo te pareció la atención y la instalación?"
                    className="input-oscuro w-full text-sm"
                  />
                  {state.fieldErrors?.comment?.[0] && (
                    <p className="mt-1 text-[11px] text-rose-400">
                      {state.fieldErrors.comment[0]}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={pending}
                  className="btn-rojo-premium mt-2 w-full rounded-lg py-3.5 text-xs font-extrabold uppercase tracking-wider shadow-lg shadow-red-950/40"
                >
                  {pending ? "Enviando..." : "Enviar reseña a revisión"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
