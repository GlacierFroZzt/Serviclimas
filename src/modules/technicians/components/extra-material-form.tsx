"use client";

import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
import { formatMxn, toMoneyNumber } from "@/core/utils/format";
import {
  technicianAddExtraItemAction,
  type TechActionState,
} from "@/modules/technicians/actions";

interface ExtraPreset {
  code: string;
  label: string;
  amountMxn: number | string;
}

const initialState: TechActionState = { status: "idle" };

export function ExtraMaterialForm({
  orderId,
  presets,
}: {
  orderId: number;
  presets: ExtraPreset[];
}) {
  const [name, setName] = useState("");
  const [unitPrice, setUnitPrice] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [state, action, pending] = useActionState(
    technicianAddExtraItemAction,
    initialState
  );

  function applyPreset(code: string) {
    const found = presets.find((p) => p.code === code);
    if (!found) return;
    setName(found.label);
    setUnitPrice(String(toMoneyNumber(found.amountMxn)));
    setQuantity("1");
  }

  return (
    <form
      action={action}
      className="space-y-3 rounded-xl border border-[#27272a] bg-[#09090b] p-4"
    >
      <input type="hidden" name="orderId" value={orderId} />
      <span className="block text-xs font-extrabold uppercase tracking-wider text-zinc-200">
        Registrar material extra en obra
      </span>

      {state.status === "success" && state.message && (
        <p className="rounded-lg border border-emerald-800 bg-emerald-950/50 px-3 py-2 text-[11px] text-emerald-200">
          {state.message}
        </p>
      )}
      {state.status === "error" && state.message && (
        <p className="rounded-lg border border-rose-800 bg-rose-950/50 px-3 py-2 text-[11px] text-rose-200">
          {state.message}
        </p>
      )}

      {presets.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button
              key={p.code}
              type="button"
              onClick={() => applyPreset(p.code)}
              className="rounded-full border border-zinc-800 bg-[#121215] px-2.5 py-1 text-[10px] font-semibold text-zinc-300 transition hover:border-[#dc2626] hover:text-white cursor-pointer"
            >
              + {p.label} ({formatMxn(p.amountMxn)})
            </button>
          ))}
        </div>
      )}

      <input
        type="text"
        name="name"
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Concepto (ej. Metro adicional tubería de cobre)"
        className="input-oscuro w-full text-xs"
      />

      <div className="grid grid-cols-2 gap-2">
        <input
          type="number"
          name="unitPriceMxn"
          required
          min="1"
          step="0.01"
          value={unitPrice}
          onChange={(e) => setUnitPrice(e.target.value)}
          placeholder="Precio unit. MXN"
          className="input-oscuro w-full font-mono text-xs"
        />
        <input
          type="number"
          name="quantity"
          required
          min="1"
          max="100"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="Cant."
          className="input-oscuro w-full font-mono text-xs"
        />
      </div>

      <label className="flex items-start gap-2 text-[11px] text-zinc-300 cursor-pointer">
        <input
          type="checkbox"
          name="clientAuthorized"
          required
          className="mt-0.5 h-3.5 w-3.5 accent-[#dc2626]"
        />
        <span>Confirmo que el cliente autorizó este material adicional.</span>
      </label>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#dc2626] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-red-700 disabled:opacity-50 cursor-pointer"
      >
        <Plus className="h-4 w-4" />
        <span>{pending ? "Agregando..." : "Agregar y recalcular saldo"}</span>
      </button>
    </form>
  );
}
