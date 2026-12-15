"use client";

import { useActionState, useState } from "react";
import { Ban } from "lucide-react";
import {
  cancelOwnOrderAction,
  type OrderActionState,
} from "@/modules/orders/actions";

const initialState: OrderActionState = { status: "idle" };

export function CancelOrderForm({ orderId }: { orderId: number }) {
  const [expanded, setExpanded] = useState(false);
  const [state, action, pending] = useActionState(
    cancelOwnOrderAction,
    initialState
  );

  if (state.status === "success") {
    return (
      <div className="rounded-lg border border-emerald-800 bg-emerald-950/50 px-4 py-3 text-xs text-emerald-200">
        {state.message}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-rose-950/80 bg-[#16161a] p-5">
      {!expanded ? (
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              ¿Cambió tu plan?
            </h3>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              Puedes cancelar esta solicitud mientras siga en estado Pendiente o
              Cotizado.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-900 bg-rose-950/40 px-3.5 py-2 text-[11px] font-bold text-rose-300 transition hover:bg-rose-900/60 hover:text-white cursor-pointer"
          >
            <Ban className="h-3.5 w-3.5" />
            Cancelar solicitud
          </button>
        </div>
      ) : (
        <form action={action} className="space-y-3">
          <input type="hidden" name="orderId" value={orderId} />
          <p className="text-xs font-bold text-rose-300">
            Confirma la cancelación de esta orden
          </p>
          {state.status === "error" && state.message && (
            <p className="text-xs text-rose-400">{state.message}</p>
          )}
          <div>
            <label htmlFor="cancel-reason" className="label-formulario mb-1">
              Motivo (opcional)
            </label>
            <input
              id="cancel-reason"
              name="reason"
              type="text"
              maxLength={250}
              placeholder="Ej. Reprogramaré para la próxima semana"
              className="input-oscuro w-full text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={pending}
              className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-600 disabled:opacity-60 cursor-pointer"
            >
              {pending ? "Cancelando..." : "Sí, cancelar solicitud"}
            </button>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:text-white cursor-pointer"
            >
              Volver
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
