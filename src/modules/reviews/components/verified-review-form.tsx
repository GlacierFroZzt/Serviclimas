"use client";

import { useActionState, useState } from "react";
import { BadgeCheck, Send, Star } from "lucide-react";
import {
  createReviewAction,
  type ReviewActionState,
} from "@/modules/reviews/actions";

const initialState: ReviewActionState = { status: "idle" };

export function VerifiedReviewForm({
  orderToken,
  defaultName,
}: {
  orderToken: string;
  defaultName: string;
}) {
  const [rating, setRating] = useState(5);
  const [state, action, pending] = useActionState(
    createReviewAction,
    initialState
  );

  if (state.status === "success") {
    return (
      <div className="space-y-2 rounded-2xl border border-emerald-800 bg-emerald-950/40 p-6 text-center">
        <BadgeCheck className="mx-auto h-8 w-8 text-emerald-400" />
        <h2 className="text-base font-black text-white">
          ¡Reseña verificada enviada!
        </h2>
        <p className="text-xs text-emerald-200">{state.message}</p>
      </div>
    );
  }

  return (
    <form
      action={action}
      className="space-y-5 rounded-2xl border border-[#27272a] bg-[#16161a] p-6"
    >
      <input type="hidden" name="orderToken" value={orderToken} />
      <input type="hidden" name="rating" value={rating} />

      {state.status === "error" && state.message && (
        <p className="rounded-lg border border-rose-800 bg-rose-950/50 px-4 py-2.5 text-xs text-rose-200">
          {state.message}
        </p>
      )}

      <div>
        <span className="label-formulario mb-2 block">Tu calificación</span>
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`${value} estrellas`}
              className="p-1 transition hover:scale-110 cursor-pointer"
            >
              <Star
                className={`h-8 w-8 ${
                  value <= rating
                    ? "fill-amber-400 text-amber-400"
                    : "text-zinc-600"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="vr-name" className="label-formulario mb-1.5">
          Tu nombre (como aparecerá)
        </label>
        <input
          id="vr-name"
          type="text"
          name="authorName"
          required
          minLength={2}
          maxLength={60}
          defaultValue={defaultName}
          className="input-oscuro w-full text-sm"
        />
      </div>

      <div>
        <label htmlFor="vr-comment" className="label-formulario mb-1.5">
          Cuéntanos cómo fue tu servicio
        </label>
        <textarea
          id="vr-comment"
          name="comment"
          required
          minLength={10}
          maxLength={400}
          rows={4}
          placeholder="Puntualidad, limpieza de la instalación, atención del técnico..."
          className="input-oscuro w-full text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="btn-rojo-premium w-full rounded-xl py-3.5 text-xs font-extrabold uppercase tracking-wider"
      >
        <Send className="h-4 w-4" />
        <span>{pending ? "Enviando..." : "Enviar reseña verificada"}</span>
      </button>
    </form>
  );
}
