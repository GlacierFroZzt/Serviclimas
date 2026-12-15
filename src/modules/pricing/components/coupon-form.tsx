"use client";

import { useActionState } from "react";
import { Plus } from "lucide-react";
import {
  createCouponAction,
  type PricingActionState,
} from "@/modules/pricing/actions";

const initialState: PricingActionState = { status: "idle" };

export function CouponForm() {
  const [state, action, pending] = useActionState(
    createCouponAction,
    initialState
  );

  return (
    <form
      action={action}
      className="space-y-4 rounded-xl border border-[#27272a] bg-[#121215] p-6"
    >
      <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-300">
        Crear cupón promocional
      </h2>
      {state.message && (
        <div
          className={`rounded-lg border px-3 py-2 text-xs ${
            state.status === "success"
              ? "border-emerald-700 bg-emerald-950/60 text-emerald-200"
              : "border-rose-700 bg-rose-950/60 text-rose-200"
          }`}
        >
          {state.message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="c-code" className="label-formulario mb-1.5">
            Código
          </label>
          <input
            id="c-code"
            name="code"
            required
            placeholder="VERANO10"
            className="input-oscuro w-full font-mono text-sm uppercase"
          />
        </div>
        <div>
          <label htmlFor="c-type" className="label-formulario mb-1.5">
            Tipo de descuento
          </label>
          <select
            id="c-type"
            name="discountType"
            defaultValue="percent"
            className="input-oscuro w-full text-sm"
          >
            <option value="percent">Porcentaje (%)</option>
            <option value="fixed">Monto fijo ($ MXN)</option>
          </select>
        </div>
        <div>
          <label htmlFor="c-val" className="label-formulario mb-1.5">
            Valor
          </label>
          <input
            id="c-val"
            name="value"
            type="number"
            step="0.01"
            min="1"
            required
            placeholder="10"
            className="input-oscuro w-full font-mono text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div>
          <label htmlFor="c-min" className="label-formulario mb-1.5">
            Mínimo orden ($ MXN)
          </label>
          <input
            id="c-min"
            name="minOrderMxn"
            type="number"
            step="1"
            min="0"
            defaultValue="0"
            className="input-oscuro w-full font-mono text-sm"
          />
        </div>
        <div>
          <label htmlFor="c-max" className="label-formulario mb-1.5">
            Límite de usos (opc.)
          </label>
          <input
            id="c-max"
            name="maxUses"
            type="number"
            min="1"
            placeholder="Ilimitado"
            className="input-oscuro w-full font-mono text-sm"
          />
        </div>
        <div>
          <label htmlFor="c-exp" className="label-formulario mb-1.5">
            Vencimiento (opc.)
          </label>
          <input
            id="c-exp"
            name="expiresAt"
            type="date"
            className="input-oscuro w-full text-sm"
          />
        </div>
        <div>
          <label htmlFor="c-desc" className="label-formulario mb-1.5">
            Descripción
          </label>
          <input
            id="c-desc"
            name="description"
            maxLength={140}
            placeholder="Promo temporada"
            className="input-oscuro w-full text-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="btn-rojo-premium rounded-lg px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>{pending ? "Creando..." : "Crear cupón"}</span>
      </button>
    </form>
  );
}
