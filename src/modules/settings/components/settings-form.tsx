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
            placeholder="528112345678"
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

      <div className="space-y-4 border-t border-[#27272a] pt-5">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-300">
          Cobertura y recargo por distancia
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="set-lat" className="label-formulario mb-1.5">
              Latitud base (taller/oficina)
            </label>
            <input
              id="set-lat"
              name="baseLat"
              type="number"
              step="0.000001"
              defaultValue={initial.baseLat}
              className="input-oscuro w-full font-mono text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-lng" className="label-formulario mb-1.5">
              Longitud base
            </label>
            <input
              id="set-lng"
              name="baseLng"
              type="number"
              step="0.000001"
              defaultValue={initial.baseLng}
              className="input-oscuro w-full font-mono text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="set-free-km" className="label-formulario mb-1.5">
              Radio sin cargo (km)
            </label>
            <input
              id="set-free-km"
              name="freeRadiusKm"
              type="number"
              step="0.5"
              min="0"
              defaultValue={initial.freeRadiusKm}
              className="input-oscuro w-full font-mono text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-max-km" className="label-formulario mb-1.5">
              Cobertura estándar máx. (km)
            </label>
            <input
              id="set-max-km"
              name="maxCoverageKm"
              type="number"
              step="1"
              min="1"
              defaultValue={initial.maxCoverageKm}
              className="input-oscuro w-full font-mono text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-km-rate" className="label-formulario mb-1.5">
              Costo por km extra ($ MXN)
            </label>
            <input
              id="set-km-rate"
              name="extraKmRateMxn"
              type="number"
              step="1"
              min="0"
              defaultValue={initial.extraKmRateMxn}
              className="input-oscuro w-full font-mono text-sm"
            />
          </div>
        </div>
      </div>

      <div className="space-y-4 border-t border-[#27272a] pt-5">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-300">
          Descuentos automáticos (volumen y B2B)
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="set-b2b" className="label-formulario mb-1.5">
              Descuento cuentas Empresa (%)
            </label>
            <input
              id="set-b2b"
              name="b2bDiscountPercent"
              type="number"
              step="0.5"
              min="0"
              max="50"
              defaultValue={initial.b2bDiscountPercent}
              className="input-oscuro w-full font-mono text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-vol-min" className="label-formulario mb-1.5">
              Mínimo equipos (volumen)
            </label>
            <input
              id="set-vol-min"
              name="volumeDiscountMinQty"
              type="number"
              min="2"
              max="50"
              defaultValue={initial.volumeDiscountMinQty}
              className="input-oscuro w-full font-mono text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-vol-pct" className="label-formulario mb-1.5">
              Descuento volumen (%)
            </label>
            <input
              id="set-vol-pct"
              name="volumeDiscountPercent"
              type="number"
              step="0.5"
              min="0"
              max="50"
              defaultValue={initial.volumeDiscountPercent}
              className="input-oscuro w-full font-mono text-sm"
            />
          </div>
        </div>
      </div>

      <div className="space-y-4 border-t border-[#27272a] pt-5">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-300">
          Datos bancarios (transferencia SPEI / anticipo)
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="set-bank" className="label-formulario mb-1.5">
              Banco
            </label>
            <input
              id="set-bank"
              name="bankName"
              defaultValue={initial.bankName}
              placeholder="Ej. BBVA, Banorte, Santander"
              className="input-oscuro w-full text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-holder" className="label-formulario mb-1.5">
              Titular / Beneficiario
            </label>
            <input
              id="set-holder"
              name="bankAccountHolder"
              defaultValue={initial.bankAccountHolder}
              placeholder="Nombre completo o razón social"
              className="input-oscuro w-full text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="set-clabe" className="label-formulario mb-1.5">
              CLABE interbancaria (18 dígitos)
            </label>
            <input
              id="set-clabe"
              name="bankClabe"
              maxLength={22}
              defaultValue={initial.bankClabe}
              placeholder="012730001234567890"
              className="input-oscuro w-full font-mono text-sm"
            />
            {state.fieldErrors?.bankClabe?.[0] && (
              <p className="mt-1 text-[11px] text-rose-400">
                {state.fieldErrors.bankClabe[0]}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="set-acct" className="label-formulario mb-1.5">
              Número de cuenta (opcional)
            </label>
            <input
              id="set-acct"
              name="bankAccountNumber"
              maxLength={20}
              defaultValue={initial.bankAccountNumber}
              className="input-oscuro w-full font-mono text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-dep" className="label-formulario mb-1.5">
              Anticipo sugerido (%)
            </label>
            <input
              id="set-dep"
              name="depositPercent"
              type="number"
              min="0"
              max="100"
              step="5"
              defaultValue={initial.depositPercent}
              className="input-oscuro w-full font-mono text-sm"
            />
          </div>
        </div>
        <div>
          <label htmlFor="set-pay-inst" className="label-formulario mb-1.5">
            Instrucciones para el cliente
          </label>
          <textarea
            id="set-pay-inst"
            name="paymentInstructions"
            rows={2}
            maxLength={320}
            defaultValue={initial.paymentInstructions}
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
