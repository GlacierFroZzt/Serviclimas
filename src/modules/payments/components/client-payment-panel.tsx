"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  FileText,
  Landmark,
  Loader2,
  MessageCircle,
  Upload,
} from "lucide-react";
import { formatDateTime, formatMxn } from "@/core/utils/format";
import type { PaymentRecordStatus } from "@/modules/payments/schema";
import type { PaymentSummary } from "@/modules/payments/summary";

interface ClientPaymentEntry {
  id: string;
  provider: "transfer" | "cash";
  amountMxn: string;
  reference: string;
  hasReceipt: boolean;
  status: PaymentRecordStatus;
  reviewNote: string | null;
  createdAt: string;
}

interface ClientPaymentPanelProps {
  orderId: number;
  folio: string;
  canUpload: boolean;
  summary: PaymentSummary;
  depositPercent: number;
  bank: {
    bankName: string;
    bankAccountHolder: string;
    bankClabe: string;
    bankAccountNumber: string;
    paymentInstructions: string;
  };
  businessName: string;
  businessWhatsApp: string;
  payments: ClientPaymentEntry[];
}

const RECORD_STATUS_LABEL: Record<
  PaymentRecordStatus,
  { text: string; cls: string }
> = {
  pending: {
    text: "En revisión",
    cls: "border-amber-800 bg-amber-950/50 text-amber-300",
  },
  succeeded: {
    text: "Confirmado",
    cls: "border-emerald-800 bg-emerald-950/50 text-emerald-300",
  },
  failed: {
    text: "Rechazado",
    cls: "border-rose-800 bg-rose-950/50 text-rose-300",
  },
  refunded: {
    text: "Reembolsado",
    cls: "border-purple-800 bg-purple-950/50 text-purple-300",
  },
};

export function ClientPaymentPanel({
  orderId,
  folio,
  canUpload,
  summary,
  depositPercent,
  bank,
  businessName,
  businessWhatsApp,
  payments,
}: ClientPaymentPanelProps) {
  const router = useRouter();
  const [copiedClabe, setCopiedClabe] = useState(false);
  const [amount, setAmount] = useState(
    summary.suggestedDepositMxn > 0
      ? summary.suggestedDepositMxn.toFixed(2)
      : summary.remainingMxn.toFixed(2)
  );
  const [reference, setReference] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const hasBankData = Boolean(bank.bankName || bank.bankClabe || bank.bankAccountNumber);

  async function copyClabe() {
    if (!bank.bankClabe) return;
    try {
      await navigator.clipboard.writeText(bank.bankClabe);
      setCopiedClabe(true);
      window.setTimeout(() => setCopiedClabe(false), 2000);
    } catch {
      window.prompt("CLABE interbancaria:", bank.bankClabe);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setFeedback({ type: "err", text: "Selecciona la imagen o PDF de tu comprobante." });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("amountMxn", amount);
      fd.append("reference", reference);
      fd.append("file", file);

      const res = await fetch(`/api/orders/${orderId}/receipt`, {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error ?? "No se pudo subir el comprobante.",
        });
      } else {
        setFeedback({
          type: "ok",
          text:
            data.message ??
            "Comprobante enviado correctamente. Queda pendiente de validación.",
        });
        setReference("");
        setFile(null);
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Error de red al subir el comprobante." });
    } finally {
      setSubmitting(false);
    }
  }

  const digits = businessWhatsApp.replace(/\D/g, "");
  const notifyWaUrl = `https://api.whatsapp.com/send?phone=${encodeURIComponent(
    digits
  )}&text=${encodeURIComponent(
    `Hola ${businessName}, acabo de subir mi comprobante SPEI del folio *${folio}* por ${formatMxn(
      Number(amount) || summary.suggestedDepositMxn
    )} MXN${reference ? ` (ref. ${reference})` : ""}.`
  )}`;

  return (
    <section className="space-y-5 rounded-xl border border-[#27272a] bg-[#16161a] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272a] pb-2">
        <h2 className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
          <Landmark className="h-3.5 w-3.5 text-[#dc2626]" />
          Pagos y comprobantes (SPEI / Efectivo)
        </h2>
        {summary.pendingMxn > 0 && (
          <span className="text-[10px] font-bold text-amber-300">
            {formatMxn(summary.pendingMxn)} en revisión
          </span>
        )}
      </div>

      {/* Balance strip */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-lg border border-[#27272a] bg-[#0c0c0e] p-3">
          <span className="block text-[9px] font-bold uppercase text-zinc-500">
            Total orden
          </span>
          <span className="mt-0.5 block font-mono text-xs font-black text-white sm:text-sm">
            {formatMxn(summary.totalMxn)}
          </span>
        </div>
        <div className="rounded-lg border border-emerald-950 bg-emerald-950/20 p-3">
          <span className="block text-[9px] font-bold uppercase text-emerald-400">
            Pagado
          </span>
          <span className="mt-0.5 block font-mono text-xs font-black text-emerald-300 sm:text-sm">
            {formatMxn(summary.paidMxn)}
          </span>
        </div>
        <div className="rounded-lg border border-[#27272a] bg-[#0c0c0e] p-3">
          <span className="block text-[9px] font-bold uppercase text-zinc-500">
            Saldo pendiente
          </span>
          <span className="mt-0.5 block font-mono text-xs font-black text-white sm:text-sm">
            {formatMxn(summary.remainingMxn)}
          </span>
        </div>
      </div>

      {/* Bank details & upload */}
      {canUpload && summary.remainingMxn > 0 && (
        <div className="space-y-4">
          {hasBankData ? (
            <div className="space-y-2 rounded-xl border border-zinc-800 bg-[#101014] p-4 text-xs">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-red-400">
                Datos para transferencia SPEI
                {summary.paidMxn === 0 && depositPercent > 0 && depositPercent < 100
                  ? ` · Anticipo sugerido (${depositPercent}%): ${formatMxn(summary.suggestedDepositMxn)}`
                  : ""}
              </p>
              <dl className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {bank.bankName && (
                  <div>
                    <dt className="text-[10px] text-zinc-500">Banco</dt>
                    <dd className="font-bold text-white">{bank.bankName}</dd>
                  </div>
                )}
                {bank.bankAccountHolder && (
                  <div>
                    <dt className="text-[10px] text-zinc-500">Titular</dt>
                    <dd className="font-bold text-white">
                      {bank.bankAccountHolder}
                    </dd>
                  </div>
                )}
                {bank.bankClabe && (
                  <div className="sm:col-span-2">
                    <dt className="text-[10px] text-zinc-500">CLABE</dt>
                    <dd className="mt-0.5 flex items-center gap-2">
                      <span className="font-mono text-sm font-black tracking-wider text-white">
                        {bank.bankClabe}
                      </span>
                      <button
                        type="button"
                        onClick={copyClabe}
                        className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] font-bold text-zinc-200 hover:border-[#dc2626] cursor-pointer"
                      >
                        {copiedClabe ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            Copiada
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copiar
                          </>
                        )}
                      </button>
                    </dd>
                  </div>
                )}
                {bank.bankAccountNumber && (
                  <div>
                    <dt className="text-[10px] text-zinc-500">Cuenta</dt>
                    <dd className="font-mono font-bold text-white">
                      {bank.bankAccountNumber}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-[10px] text-zinc-500">Concepto</dt>
                  <dd className="font-mono font-bold text-red-400">{folio}</dd>
                </div>
              </dl>
              {bank.paymentInstructions && (
                <p className="pt-1 text-[11px] text-zinc-400">
                  {bank.paymentInstructions}
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-zinc-800 bg-[#101014] px-4 py-3 text-xs text-zinc-400">
              Puedes pagar en efectivo al finalizar o solicitar los datos SPEI por
              WhatsApp y subir aquí tu comprobante.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-dashed border-zinc-700 bg-[#0e0e12] p-4">
            <span className="label-formulario">Subir comprobante de transferencia</span>
            {feedback && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs ${
                  feedback.type === "ok"
                    ? "border-emerald-700 bg-emerald-950/60 text-emerald-200"
                    : "border-rose-700 bg-rose-950/60 text-rose-200"
                }`}
              >
                {feedback.text}
                {feedback.type === "ok" && digits && (
                  <a
                    href={notifyWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-2 inline-flex items-center gap-1 font-bold text-emerald-300 underline"
                  >
                    <MessageCircle className="h-3 w-3" />
                    Avisar por WhatsApp
                  </a>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="pay-amount" className="label-formulario mb-1">
                  Monto transferido ($ MXN)
                </label>
                <input
                  id="pay-amount"
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="input-oscuro w-full font-mono text-xs font-bold text-white"
                />
              </div>
              <div>
                <label htmlFor="pay-ref" className="label-formulario mb-1">
                  Referencia / clave de rastreo (opc.)
                </label>
                <input
                  id="pay-ref"
                  type="text"
                  maxLength={80}
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Ej. 2026121540014..."
                  className="input-oscuro w-full font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-200 hover:border-zinc-500 cursor-pointer">
                <Upload className="h-3.5 w-3.5 text-[#dc2626]" />
                <span className="max-w-[210px] truncate">
                  {file ? file.name : "Elegir JPG / PNG / PDF (máx 4 MB)"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="hidden"
                />
              </label>

              <button
                type="submit"
                disabled={submitting || !file}
                className="btn-rojo-premium rounded-lg px-4 py-2 text-xs font-extrabold uppercase tracking-wider"
              >
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>{submitting ? "Subiendo..." : "Enviar comprobante"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Payment records */}
      {payments.length > 0 && (
        <div className="space-y-2 border-t border-[#27272a] pt-4">
          <span className="label-formulario">Movimientos registrados</span>
          <ul className="space-y-2">
            {payments.map((p) => {
              const badge = RECORD_STATUS_LABEL[p.status];
              return (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-[#0c0c0e] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-white">
                        {formatMxn(p.amountMxn)}
                      </span>
                      <span className="text-[10px] uppercase text-zinc-500">
                        {p.provider === "transfer" ? "SPEI" : "Efectivo"}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase ${badge.cls}`}
                      >
                        {badge.text}
                      </span>
                    </div>
                    <span className="text-[10px] text-zinc-500">
                      {formatDateTime(p.createdAt)}
                      {p.reference ? ` · Ref: ${p.reference}` : ""}
                    </span>
                    {p.reviewNote && (
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        {p.reviewNote}
                      </p>
                    )}
                  </div>
                  {p.hasReceipt && (
                    <a
                      href={`/api/payments/${p.id}/receipt`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-zinc-200 hover:text-white"
                    >
                      <FileText className="h-3 w-3" />
                      Ver archivo
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
