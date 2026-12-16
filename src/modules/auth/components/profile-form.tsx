"use client";

import { useActionState, useState } from "react";
import { Building2, FileText, Save, User } from "lucide-react";
import { SAT_CFDI_USES, SAT_FISCAL_REGIMES } from "@/core/config/constants";
import { cn } from "@/core/utils/cn";
import {
  updateProfileAction,
  type ProfileActionState,
} from "@/modules/auth/actions";

interface ProfileFormProps {
  initial: {
    name: string;
    email: string;
    phone: string;
    role: string;
    companyName: string | null;
    rfc: string | null;
    fiscalRegime: string | null;
    fiscalZipCode: string | null;
    cfdiUse: string | null;
    billingEmail: string | null;
    defaultAddress: string | null;
  };
}

const initialState: ProfileActionState = { status: "idle" };

export function ProfileForm({ initial }: ProfileFormProps) {
  const [accountType, setAccountType] = useState<"particular" | "empresa">(
    initial.role === "empresa" ? "empresa" : "particular"
  );
  const [state, action, pending] = useActionState(
    updateProfileAction,
    initialState
  );

  const isStaff = initial.role === "admin" || initial.role === "tecnico";

  return (
    <form action={action} className="space-y-5">
      {state.status === "success" && state.message && (
        <div className="rounded-lg border border-emerald-700 bg-emerald-950/60 px-4 py-2.5 text-xs font-medium text-emerald-200">
          {state.message}
        </div>
      )}
      {state.status === "error" && state.message && (
        <div className="rounded-lg border border-rose-700 bg-rose-950/60 px-4 py-2.5 text-xs font-medium text-rose-200">
          {state.message}
        </div>
      )}

      {!isStaff && (
        <div>
          <span className="label-formulario mb-2">Tipo de cuenta</span>
          <input type="hidden" name="accountType" value={accountType} />
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAccountType("particular")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-bold transition cursor-pointer",
                accountType === "particular"
                  ? "border-[#dc2626] bg-red-950/40 text-white"
                  : "border-[#27272a] bg-[#111115] text-zinc-400 hover:text-white"
              )}
            >
              <User className="h-3.5 w-3.5" />
              Particular
            </button>
            <button
              type="button"
              onClick={() => setAccountType("empresa")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-bold transition cursor-pointer",
                accountType === "empresa"
                  ? "border-[#dc2626] bg-red-950/40 text-white"
                  : "border-[#27272a] bg-[#111115] text-zinc-400 hover:text-white"
              )}
            >
              <Building2 className="h-3.5 w-3.5" />
              Empresa / Negocio
            </button>
          </div>
        </div>
      )}
      {isStaff && <input type="hidden" name="accountType" value="particular" />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-name" className="label-formulario mb-1.5">
            Nombre completo
          </label>
          <input
            id="profile-name"
            name="name"
            type="text"
            required
            defaultValue={initial.name}
            className="input-oscuro w-full text-sm"
          />
          {state.fieldErrors?.name?.[0] && (
            <p className="mt-1 text-[11px] text-rose-400">
              {state.fieldErrors.name[0]}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="profile-phone" className="label-formulario mb-1.5">
            Teléfono celular (10 dígitos)
          </label>
          <input
            id="profile-phone"
            name="phone"
            type="tel"
            defaultValue={initial.phone}
            placeholder="8112345678"
            className="input-oscuro w-full text-sm"
          />
          {state.fieldErrors?.phone?.[0] && (
            <p className="mt-1 text-[11px] text-rose-400">
              {state.fieldErrors.phone[0]}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="profile-email" className="label-formulario mb-1.5">
          Correo electrónico
        </label>
        <input
          id="profile-email"
          type="email"
          value={initial.email}
          disabled
          className="input-oscuro w-full cursor-not-allowed text-sm opacity-60"
        />
      </div>

      <div className="space-y-4 rounded-xl border border-[#27272a] bg-[#0c0c0e]/70 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
            <FileText className="h-3.5 w-3.5 text-[#dc2626]" />
            Datos de facturación CFDI (opcional)
          </span>
          <span className="text-[10px] text-zinc-500">
            {accountType === "empresa" && !isStaff
              ? "Razón social requerida para empresa"
              : "Solo si solicitas factura"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-company" className="label-formulario mb-1.5">
              Nombre o razón social
            </label>
            <input
              id="profile-company"
              name="companyName"
              type="text"
              defaultValue={initial.companyName ?? ""}
              placeholder="Ej. Abarrotes del Norte S.A."
              className="input-oscuro w-full text-sm"
            />
            {state.fieldErrors?.companyName?.[0] && (
              <p className="mt-1 text-[11px] text-rose-400">
                {state.fieldErrors.companyName[0]}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="profile-rfc" className="label-formulario mb-1.5">
              RFC
            </label>
            <input
              id="profile-rfc"
              name="rfc"
              type="text"
              maxLength={13}
              defaultValue={initial.rfc ?? ""}
              placeholder="XAXX010101000"
              className="input-oscuro w-full uppercase text-sm"
            />
            {state.fieldErrors?.rfc?.[0] && (
              <p className="mt-1 text-[11px] text-rose-400">
                {state.fieldErrors.rfc[0]}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="profile-regime" className="label-formulario mb-1.5">
              Régimen fiscal
            </label>
            <select
              id="profile-regime"
              name="fiscalRegime"
              defaultValue={initial.fiscalRegime ?? ""}
              className="input-oscuro w-full text-xs"
            >
              <option value="">Sin especificar</option>
              {SAT_FISCAL_REGIMES.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="profile-cfdi" className="label-formulario mb-1.5">
              Uso CFDI
            </label>
            <select
              id="profile-cfdi"
              name="cfdiUse"
              defaultValue={initial.cfdiUse ?? ""}
              className="input-oscuro w-full text-xs"
            >
              <option value="">Sin especificar</option>
              {SAT_CFDI_USES.map((u) => (
                <option key={u.code} value={u.code}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="profile-zip" className="label-formulario mb-1.5">
              Código postal fiscal
            </label>
            <input
              id="profile-zip"
              name="fiscalZipCode"
              type="text"
              inputMode="numeric"
              maxLength={5}
              defaultValue={initial.fiscalZipCode ?? ""}
              placeholder="67300"
              className="input-oscuro w-full font-mono text-sm"
            />
            {state.fieldErrors?.fiscalZipCode?.[0] && (
              <p className="mt-1 text-[11px] text-rose-400">
                {state.fieldErrors.fiscalZipCode[0]}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="profile-bmail" className="label-formulario mb-1.5">
              Correo para factura (opcional)
            </label>
            <input
              id="profile-bmail"
              name="billingEmail"
              type="email"
              defaultValue={initial.billingEmail ?? ""}
              placeholder={initial.email}
              className="input-oscuro w-full text-sm"
            />
            {state.fieldErrors?.billingEmail?.[0] && (
              <p className="mt-1 text-[11px] text-rose-400">
                {state.fieldErrors.billingEmail[0]}
              </p>
            )}
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="profile-address" className="label-formulario mb-1.5">
          Dirección frecuente (opcional)
        </label>
        <input
          id="profile-address"
          name="defaultAddress"
          type="text"
          defaultValue={initial.defaultAddress ?? ""}
          placeholder="Ej. Carr. Nacional Km 248, El Cercado, Santiago, N.L."
          className="input-oscuro w-full text-sm"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="btn-rojo-premium rounded-lg px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{pending ? "Guardando..." : "Guardar cambios"}</span>
        </button>
      </div>
    </form>
  );
}
