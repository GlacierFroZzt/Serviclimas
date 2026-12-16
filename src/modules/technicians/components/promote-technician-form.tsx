"use client";

import { useActionState } from "react";
import { UserPlus } from "lucide-react";
import {
  adminPromoteTechnicianAction,
  type TechActionState,
} from "@/modules/technicians/actions";

const initialState: TechActionState = { status: "idle" };

export function PromoteTechnicianForm() {
  const [state, action, pending] = useActionState(
    adminPromoteTechnicianAction,
    initialState
  );

  return (
    <form
      action={action}
      className="space-y-3 rounded-xl border border-[#27272a] bg-[#121215] p-5"
    >
      <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-200">
        Dar de alta técnico
      </h2>
      <p className="text-[11px] text-zinc-400">
        Pide a tu técnico que cree su cuenta en{" "}
        <code className="rounded bg-black/50 px-1 py-0.5 text-zinc-200">
          /registro
        </code>{" "}
        e ingresa aquí su correo para habilitarle el portal{" "}
        <code className="rounded bg-black/50 px-1 py-0.5 text-zinc-200">
          /tecnico
        </code>
        .
      </p>

      {state.status === "success" && state.message && (
        <p className="rounded-lg border border-emerald-800 bg-emerald-950/50 px-3 py-2 text-xs text-emerald-200">
          {state.message}
        </p>
      )}
      {state.status === "error" && state.message && (
        <p className="rounded-lg border border-rose-800 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
          {state.message}
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          name="email"
          required
          placeholder="tecnico@ejemplo.com"
          className="input-oscuro flex-1 text-xs"
        />
        <button
          type="submit"
          disabled={pending}
          className="btn-rojo-premium rounded-lg px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider"
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>{pending ? "Asignando..." : "Promover a técnico"}</span>
        </button>
      </div>
    </form>
  );
}
