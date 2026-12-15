"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";
import {
  updateBusinessSettingsAction,
  type SettingsActionState,
} from "@/modules/settings/actions";
import type { BusinessSettings } from "@/modules/settings/defaults";

const initialState: SettingsActionState = { status: "idle" };

export function SettingsForm({ initial }: { initial: BusinessSettings }) {
  const [state, action, pending] = useActionState(
    updateBusinessSettingsAction,
    initialState
  );

  return (
    <form
      action={action}
      className="space-y-5 rounded-xl border border-[#27272a] bg-[#121215] p-6"
    >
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="set-name" className="label-formulario mb-1.5">
            Nombre comercial
          </label>
          <input
            id="set-name"
            name="businessName"
            required
            defaultValue={initial.businessName}
            className="input-oscuro w-full text-sm"
          />
          {state.fieldErrors?.businessName?.[0] && (
            <p className="mt-1 text-[11px] text-rose-400">
              {state.fieldErrors.businessName[0]}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="set-city" className="label-formulario mb-1.5">
            Ciudad / Zona
          </label>
          <input
            id="set-city"
            name="city"
            required
            defaultValue={initial.city}
            className="input-oscuro w-full text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="set-wa" className="label-formulario mb-1.5">
            Teléfono WhatsApp (con código 52)
          </label>
          <input
            id="set-wa"
            name="whatsappPhone"
            required
            defaultValue={initial.whatsappPhone}
            placeholder="526671234567"
            className="input-oscuro w-full font-mono text-sm"
          />
          <p className="mt-1 text-[10px] text-zinc-500">
            Se usa en los enlaces de confirmación de órdenes y el botón flotante.
          </p>
          {state.fieldErrors?.whatsappPhone?.[0] && (
            <p className="mt-1 text-[11px] text-rose-400">
              {state.fieldErrors.whatsappPhone[0]}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="set-email" className="label-formulario mb-1.5">
            Correo de contacto
          </label>
          <input
            id="set-email"
            name="contactEmail"
            type="email"
            required
            defaultValue={initial.contactEmail}
            className="input-oscuro w-full text-sm"
          />
          {state.fieldErrors?.contactEmail?.[0] && (
            <p className="mt-1 text-[11px] text-rose-400">
              {state.fieldErrors.contactEmail[0]}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="set-addr" className="label-formulario mb-1.5">
          Dirección base
        </label>
        <input
          id="set-addr"
          name="baseAddress"
          required
          defaultValue={initial.baseAddress}
          className="input-oscuro w-full text-sm"
        />
      </div>

      <div>
        <label htmlFor="set-hours" className="label-formulario mb-1.5">
          Horario de atención
        </label>
        <input
          id="set-hours"
          name="businessHours"
          required
          defaultValue={initial.businessHours}
          className="input-oscuro w-full text-sm"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="set-fb" className="label-formulario mb-1.5">
            Facebook (URL opcional)
          </label>
          <input
            id="set-fb"
            name="facebookUrl"
            type="url"
            defaultValue={initial.facebookUrl}
            placeholder="https://facebook.com/..."
            className="input-oscuro w-full text-sm"
          />
        </div>
        <div>
          <label htmlFor="set-ig" className="label-formulario mb-1.5">
            Instagram (URL opcional)
          </label>
          <input
            id="set-ig"
            name="instagramUrl"
            type="url"
            defaultValue={initial.instagramUrl}
            placeholder="https://instagram.com/..."
            className="input-oscuro w-full text-sm"
          />
        </div>
      </div>

      <div className="flex justify-end border-t border-[#27272a] pt-4">
        <button
          type="submit"
          disabled={pending}
          className="btn-rojo-premium rounded-lg px-6 py-3 text-xs font-extrabold uppercase tracking-wider"
        >
          <Save className="h-4 w-4" />
          <span>{pending ? "Guardando..." : "Guardar configuración"}</span>
        </button>
      </div>
    </form>
  );
}
