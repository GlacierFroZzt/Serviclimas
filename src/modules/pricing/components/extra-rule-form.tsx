"use client";

import { useActionState } from "react";
import { Plus } from "lucide-react";
import {
  createExtraRuleAction,
  type PricingActionState,
} from "@/modules/pricing/actions";

const initialState: PricingActionState = { status: "idle" };

export function ExtraRuleForm() {
  const [state, action, pending] = useActionState(
    createExtraRuleAction,
    initialState
  );

  return (
    <form
      action={action}
      className="space-y-4 rounded-xl border border-dashed border-zinc-700 bg-[#121215] p-5"
    >
      <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-300">
        Agregar nuevo material o concepto extra
      </h3>
      {state.message && (
        <p
          className={`text-xs ${
            state.status === "success" ? "text-emerald-400" : "text-rose-400"
          }`}
        >
          {state.message}
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <input
          name="label"
          required
          minLength={3}
          maxLength={120}
          placeholder="Ej. Base de plástico para condensador"
          className="input-oscuro text-xs sm:col-span-5"
        />
        <input
          name="helperText"
          maxLength={180}
          placeholder="Descripción corta (opcional)"
          className="input-oscuro text-xs sm:col-span-4"
        />
        <input
          name="amountMxn"
          type="number"
          step="0.01"
          min="0"
          required
          placeholder="$ MXN"
          className="input-oscuro font-mono text-xs sm:col-span-3"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="btn-rojo-premium rounded-lg px-4 py-2 text-xs font-extrabold uppercase tracking-wider"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>{pending ? "Agregando..." : "Agregar concepto"}</span>
      </button>
    </form>
  );
}
