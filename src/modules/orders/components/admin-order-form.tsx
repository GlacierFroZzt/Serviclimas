"use client";

import { useActionState, useState } from "react";
import { Save } from "lucide-react";
import {
  ORDER_STATUS_META,
  SCHEDULED_SLOT_LABELS,
  SCHEDULED_SLOTS,
  type OrderStatus,
  type ScheduledSlot,
} from "@/core/config/constants";
import { formatMxn, toMoneyNumber } from "@/core/utils/format";
import {
  adminUpdateOrderAction,
  type OrderActionState,
} from "@/modules/orders/actions";
import { getAllowedNextStatuses } from "@/modules/orders/state-machine";

interface AdminOrderFormProps {
  order: {
    id: number;
    status: OrderStatus;
    scheduledDate: string | null;
    scheduledSlot: ScheduledSlot | null;
    technicianId: string | null;
    productsSubtotalMxn: string;
    serviceSubtotalMxn: string;
    extrasSubtotalMxn: string;
    discountMxn: string;
    internalNotes: string | null;
  };
  technicians: Array<{ id: string; name: string }>;
}

const initialState: OrderActionState = { status: "idle" };

export function AdminOrderForm({ order, technicians }: AdminOrderFormProps) {
  const [serviceVal, setServiceVal] = useState(
    String(toMoneyNumber(order.serviceSubtotalMxn))
  );
  const [extrasVal, setExtrasVal] = useState(
    String(toMoneyNumber(order.extrasSubtotalMxn))
  );
  const [discountVal, setDiscountVal] = useState(
    String(toMoneyNumber(order.discountMxn))
  );

  const [state, action, pending] = useActionState(
    adminUpdateOrderAction,
    initialState
  );

  const productsNum = toMoneyNumber(order.productsSubtotalMxn);
  const serviceNum = toMoneyNumber(serviceVal);
  const extrasNum = toMoneyNumber(extrasVal);
  const gross = productsNum + serviceNum + extrasNum;
  const discountNum = Math.min(gross, Math.max(0, toMoneyNumber(discountVal)));
  const totalNum = Math.max(0, gross - discountNum);

  const allowedStatuses = getAllowedNextStatuses(order.status);

  return (
    <form
      action={action}
      className="space-y-5 rounded-xl border border-[#27272a] bg-[#121215] p-6"
    >
      <input type="hidden" name="orderId" value={order.id} />

      <h2 className="border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-widest text-zinc-300">
        Gestión de folio
      </h2>

      {state.status === "success" && state.message && (
        <div className="rounded-lg border border-emerald-700 bg-emerald-950/60 px-4 py-3 text-xs font-medium text-emerald-200">
          {state.message}
        </div>
      )}
      {state.status === "error" && state.message && (
        <div className="rounded-lg border border-rose-700 bg-rose-950/60 px-4 py-3 text-xs font-medium text-rose-200">
          {state.message}
        </div>
      )}

      <div>
        <label htmlFor="admin-status" className="label-formulario mb-1.5">
          Estatus de atención
        </label>
        <select
          id="admin-status"
          name="status"
          defaultValue={order.status}
          className="input-oscuro w-full text-sm"
        >
          {allowedStatuses.map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_META[st].label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="admin-date" className="label-formulario mb-1.5">
            Fecha programada
          </label>
          <input
            id="admin-date"
            type="date"
            name="scheduledDate"
            defaultValue={order.scheduledDate ?? ""}
            className="input-oscuro w-full text-sm"
          />
        </div>
        <div>
          <label htmlFor="admin-slot" className="label-formulario mb-1.5">
            Bloque horario
          </label>
          <select
            id="admin-slot"
            name="scheduledSlot"
            defaultValue={order.scheduledSlot ?? ""}
            className="input-oscuro w-full text-sm"
          >
            <option value="">Sin definir</option>
            {SCHEDULED_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {SCHEDULED_SLOT_LABELS[slot]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="admin-tech" className="label-formulario mb-1.5">
          Técnico / cuadrilla asignada
        </label>
        <select
          id="admin-tech"
          name="technicianId"
          defaultValue={order.technicianId ?? ""}
          className="input-oscuro w-full text-sm"
        >
          <option value="">Sin asignar</option>
          {technicians.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="admin-service" className="label-formulario mb-1.5">
            Servicio base ($ MXN)
          </label>
          <input
            id="admin-service"
            type="number"
            step="0.01"
            min="0"
            name="serviceSubtotalMxn"
            value={serviceVal}
            onChange={(e) => setServiceVal(e.target.value)}
            required
            className="input-oscuro w-full font-mono text-sm font-bold text-white"
          />
        </div>
        <div>
          <label htmlFor="admin-extras" className="label-formulario mb-1.5">
            Extras / obra ($ MXN)
          </label>
          <input
            id="admin-extras"
            type="number"
            step="0.01"
            min="0"
            name="extrasSubtotalMxn"
            value={extrasVal}
            onChange={(e) => setExtrasVal(e.target.value)}
            required
            className="input-oscuro w-full font-mono text-sm font-bold text-white"
          />
        </div>
        <div>
          <label htmlFor="admin-discount" className="label-formulario mb-1.5">
            Descuento ($ MXN)
          </label>
          <input
            id="admin-discount"
            type="number"
            step="0.01"
            min="0"
            name="discountMxn"
            value={discountVal}
            onChange={(e) => setDiscountVal(e.target.value)}
            required
            className="input-oscuro w-full font-mono text-sm font-bold text-emerald-400"
          />
        </div>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-[#27272a] bg-[#09090b] px-4 py-3 text-xs">
        <span className="text-zinc-400">
          Subtotal equipos: <strong className="text-white">{formatMxn(productsNum)}</strong>
        </span>
        <span className="font-mono text-base font-black text-red-400">
          Total: {formatMxn(totalNum)} MXN
        </span>
      </div>

      <div>
        <label htmlFor="admin-status-note" className="label-formulario mb-1.5">
          Nota para el historial (opcional)
        </label>
        <input
          id="admin-status-note"
          type="text"
          name="statusNote"
          maxLength={240}
          placeholder="Ej. Confirmado con el cliente por WhatsApp"
          className="input-oscuro w-full text-sm"
        />
      </div>

      <div>
        <label htmlFor="admin-internal" className="label-formulario mb-1.5">
          Notas internas (solo admin)
        </label>
        <textarea
          id="admin-internal"
          name="internalNotes"
          rows={3}
          maxLength={500}
          defaultValue={order.internalNotes ?? ""}
          placeholder="Indicaciones privadas para cuadrilla o administración..."
          className="input-oscuro w-full text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="btn-rojo-premium w-full rounded-lg py-3.5 text-xs font-extrabold uppercase tracking-wider"
      >
        <Save className="h-4 w-4" />
        <span>{pending ? "Guardando..." : "Confirmar y aplicar cambios"}</span>
      </button>
    </form>
  );
}
