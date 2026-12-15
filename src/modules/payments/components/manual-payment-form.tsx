"use client";

import { useActionState } from "react";
import { PlusCircle } from "lucide-react";
import {
  recordManualPaymentAction,
  type PaymentActionState,
} from "@/modules/payments/actions";

const initialState: PaymentActionState = { status: "idle" };

export function ManualPaymentForm({
  orderId,
  suggestedAmount,
}: {
  orderId: number;
  suggestedAmount: number;
}) {
  const [state, action, pending] = useActionState(
    recordManualPaymentAction,
    initialState
  );

  return (
    <form
      action={action}
      className="space-y-3 rounded-xl border border-dashed border-zinc-700 bg-[#09090b] p-4"
    >
      <input type="hidden" name="orderId" value={orderId} />
      <span className="label-formulario">
        Registrar cobro manual (efectivo o SPEI directo)
      </span>
      {state.message && (
        <p
          className={`text-xs ${
            state.status === "success" ? "text-emerald-400" : "text-rose-400"
          }`}
        >
          {state.message}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2.5">
        <select name="provider" defaultValue="cash" className="input-oscuro text-xs">
          <option value="cash">Efectivo</option>
          <option value="transfer">Transferencia SPEI</option>
        </select>
        <input
          name="amountMxn"
          type="number"
          step="0.01"
          min="1"
          required
          defaultValue={suggestedAmount > 0 ? suggestedAmount.toFixed(2) : ""}
          placeholder="$ MXN"
          className="input-oscuro font-mono text-xs font-bold text-white"
        />
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <input
          name="reference"
          maxLength={80}
          placeholder="Referencia / folio (opc.)"
          className="input-oscuro text-xs"
        />
        <input
          name="reviewNote"
          maxLength={240}
          placeholder="Nota (ej. cobrado al instalar)"
          className="input-oscuro text-xs"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 py-2 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-emerald-600 disabled:opacity-60 cursor-pointer"
      >
        <PlusCircle className="h-3.5 w-3.5" />
        <span>{pending ? "Registrando..." : "Registrar pago confirmado"}</span>
      </button>
    </form>
  );
}
