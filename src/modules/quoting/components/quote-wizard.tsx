"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar,
  Crosshair,
  FileText,
  Loader2,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  Search,
  Send,
  Tag,
  X,
} from "lucide-react";
import {
  FAULT_SYMPTOMS,
  SCHEDULED_SLOT_LABELS,
  type ScheduledSlot,
} from "@/core/config/constants";
import { LeafletMap } from "@/core/ui/leaflet-map";
import { formatMxn } from "@/core/utils/format";
import type { ProductDto } from "@/modules/catalog/service";
import { validateCouponAction } from "@/modules/pricing/actions";
import {
  calculateQuote,
  type AppliedCouponInput,
} from "@/modules/pricing/calculator";
import { evaluateCoverage, type CoveragePolicy } from "@/modules/pricing/geo";
import type { PricingCatalog } from "@/modules/pricing/service";
import {
  createQuoteAction,
  type QuoteActionState,
} from "@/modules/quoting/actions";
import type { DayAvailability } from "@/modules/scheduling/availability";

interface QuoteWizardProps {
  pricing: PricingCatalog;
  products: ProductDto[];
  initialServiceId: string;
  initialProductId: string;
  defaultAddress: string;
  coveragePolicy: CoveragePolicy;
  isBusinessCustomer: boolean;
  b2bDiscountPercent: number;
  volumeDiscountMinQty: number;
  volumeDiscountPercent: number;
  availabilityDays: DayAvailability[];
  hasFiscalProfile: boolean;
  linkedUnit?: { id: string; label: string } | null;
}

interface GeocodeSuggestion {
  label: string;
  lat: number;
  lng: number;
}

const initialState: QuoteActionState = { status: "idle" };

export function QuoteWizard({
  pricing,
  products,
  initialServiceId,
  initialProductId,
  defaultAddress,
  coveragePolicy,
  isBusinessCustomer,
  b2bDiscountPercent,
  volumeDiscountMinQty,
  volumeDiscountPercent,
  availabilityDays,
  hasFiscalProfile,
  linkedUnit,
}: QuoteWizardProps) {
  const defaultService =
    pricing.services.find((s) => s.id === initialServiceId) ??
    pricing.services[0];
  const defaultFloor = pricing.floorRules[0];
  const defaultElectrical = pricing.electricalRules[0];
  const defaultMount = pricing.mountRules[0];

  const [serviceTypeId, setServiceTypeId] = useState(defaultService?.id ?? "");
  const [unitQuantity, setUnitQuantity] = useState(1);
  const [productId, setProductId] = useState(initialProductId);
  const [floorCode, setFloorCode] = useState(defaultFloor?.code ?? "");
  const [electricalCode, setElectricalCode] = useState(
    defaultElectrical?.code ?? ""
  );
  const [mountCode, setMountCode] = useState(defaultMount?.code ?? "");
  const [faultSymptom, setFaultSymptom] = useState<string>(FAULT_SYMPTOMS[0]);
  const [extraQuantities, setExtraQuantities] = useState<Record<string, number>>(
    {}
  );

  const [address, setAddress] = useState(defaultAddress);
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: coveragePolicy.baseLat,
    lng: coveragePolicy.baseLng,
  });
  const [locating, setLocating] = useState(false);
  const [reversing, setReversing] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponInput | null>(
    null
  );
  const [couponFeedback, setCouponFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredSlot, setPreferredSlot] = useState<ScheduledSlot | "">("");

  const selectedDayAvailability = useMemo(
    () => availabilityDays.find((d) => d.date === preferredDate) ?? null,
    [availabilityDays, preferredDate]
  );

  const [state, action, pending] = useActionState(
    createQuoteAction,
    initialState
  );

  const activeService = useMemo(
    () => pricing.services.find((s) => s.id === serviceTypeId) ?? defaultService,
    [pricing.services, serviceTypeId, defaultService]
  );
  const isDiagnosis = activeService?.slug === "diagnostico-reparacion";

  const coverage = useMemo(
    () => evaluateCoverage(coords, coveragePolicy),
    [coords, coveragePolicy]
  );

  const extraItems = useMemo(
    () =>
      pricing.extraRules
        .map((rule) => ({ rule, quantity: extraQuantities[rule.code] ?? 0 }))
        .filter((e) => e.quantity > 0),
    [pricing.extraRules, extraQuantities]
  );

  const extrasJson = useMemo(
    () =>
      JSON.stringify(
        extraItems.map((e) => ({ code: e.rule.code, quantity: e.quantity }))
      ),
    [extraItems]
  );

  const estimate = useMemo(() => {
    const product = products.find((p) => p.id === productId) ?? null;
    const selectedRules = [
      pricing.floorRules.find((r) => r.code === floorCode),
      pricing.electricalRules.find((r) => r.code === electricalCode),
      pricing.mountRules.find((r) => r.code === mountCode),
    ].filter((r): r is NonNullable<typeof r> => Boolean(r));

    return calculateQuote({
      serviceBasePriceMxn: activeService?.basePriceMxn ?? 0,
      serviceName: activeService?.name ?? "Instalación básica",
      unitQuantity,
      product: product
        ? {
            id: product.id,
            name: product.name,
            unitPriceMxn: product.priceMxn,
            quantity: unitQuantity,
          }
        : null,
      selectedRules,
      extraItems,
      distanceSurchargeMxn: coverage.surchargeMxn,
      distanceKm: coverage.distanceKm,
      isBusinessCustomer,
      b2bDiscountPercent,
      volumeDiscountMinQty,
      volumeDiscountPercent,
      coupon: appliedCoupon,
    });
  }, [
    pricing,
    products,
    activeService,
    unitQuantity,
    productId,
    floorCode,
    electricalCode,
    mountCode,
    extraItems,
    coverage,
    isBusinessCustomer,
    b2bDiscountPercent,
    volumeDiscountMinQty,
    volumeDiscountPercent,
    appliedCoupon,
  ]);

  function setExtraQty(code: string, delta: number) {
    setExtraQuantities((prev) => {
      const next = Math.max(0, Math.min(50, (prev[code] ?? 0) + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[code];
        return copy;
      }
      return { ...prev, [code]: next };
    });
  }

  async function handleSearchAddress() {
    const q = searchQuery.trim();
    if (q.length < 3) return;
    setGeoError(null);
    setSearching(true);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      if (!res.ok) {
        setGeoError("No se pudo buscar la dirección en este momento.");
        setSuggestions([]);
      } else {
        const data = (await res.json()) as { results?: GeocodeSuggestion[] };
        setSuggestions(data.results ?? []);
        if ((data.results ?? []).length === 0) {
          setGeoError("Sin resultados. Intenta incluir colonia y ciudad.");
        }
      }
    } catch {
      setGeoError("Error de red al buscar la dirección.");
    } finally {
      setSearching(false);
    }
  }

  async function handleReverseGeocode() {
    setGeoError(null);
    setReversing(true);
    try {
      const res = await fetch(
        `/api/geocode?lat=${coords.lat.toFixed(6)}&lng=${coords.lng.toFixed(6)}`
      );
      if (res.ok) {
        const data = (await res.json()) as { address?: string | null };
        if (data.address) {
          setAddress(data.address);
        } else {
          setGeoError("No pudimos obtener la calle exacta de ese punto.");
        }
      }
    } catch {
      setGeoError("Error al consultar la dirección del pin.");
    } finally {
      setReversing(false);
    }
  }

  function handleLocateMe() {
    setGeoError(null);
    if (!("geolocation" in navigator)) {
      setGeoError("Tu navegador no soporta geolocalización.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setLocating(false);
      },
      () => {
        setGeoError(
          "No pudimos acceder a tu ubicación. Mueve el marcador rojo manualmente."
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleApplyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCheckingCoupon(true);
    setCouponFeedback(null);
    try {
      const gross =
        estimate.productsSubtotalMxn +
        estimate.serviceSubtotalMxn +
        estimate.extrasSubtotalMxn;
      const res = await validateCouponAction(code, gross);
      if (!res.valid) {
        setAppliedCoupon(null);
        setCouponFeedback({ type: "err", text: res.reason });
      } else {
        setAppliedCoupon(res.coupon);
        setCouponInput(res.coupon.code);
        setCouponFeedback({
          type: "ok",
          text:
            res.coupon.discountType === "percent"
              ? `Cupón ${res.coupon.code} aplicado (${res.coupon.value}% de descuento).`
              : `Cupón ${res.coupon.code} aplicado (-${formatMxn(res.coupon.value)}).`,
        });
      }
    } catch {
      setCouponFeedback({ type: "err", text: "No se pudo validar el cupón." });
    } finally {
      setCheckingCoupon(false);
    }
  }

  return (
    <form action={action} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <input type="hidden" name="lat" value={coords.lat.toFixed(6)} />
      <input type="hidden" name="lng" value={coords.lng.toFixed(6)} />
      <input type="hidden" name="unitQuantity" value={unitQuantity} />
      <input type="hidden" name="extrasJson" value={extrasJson} />
      <input type="hidden" name="couponCode" value={appliedCoupon?.code ?? ""} />
      <input type="hidden" name="scheduledDate" value={preferredDate} />
      <input type="hidden" name="scheduledSlot" value={preferredSlot} />
      {linkedUnit && (
        <input type="hidden" name="customerUnitId" value={linkedUnit.id} />
      )}

      {/* Left column: service, units, specs, extras, address */}
      <div className="space-y-5 rounded-xl border border-[#27272a] bg-[#16161a] p-6 lg:col-span-5">
        {state.status === "error" && state.message && (
          <div className="rounded-lg border border-rose-700 bg-rose-950/60 px-4 py-3 text-xs font-medium text-rose-200">
            {state.message}
          </div>
        )}

        <div>
          <label htmlFor="quote-service" className="label-formulario mb-1.5">
            Tipo de servicio
          </label>
          <select
            id="quote-service"
            name="serviceTypeId"
            value={serviceTypeId}
            onChange={(e) => setServiceTypeId(e.target.value)}
            required
            className="input-oscuro w-full text-sm"
          >
            {pricing.services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({formatMxn(s.basePriceMxn)})
              </option>
            ))}
          </select>
          {activeService?.description && (
            <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
              {activeService.description}
            </p>
          )}
        </div>

        {/* Unit quantity */}
        <div className="flex items-center justify-between rounded-lg border border-[#27272a] bg-[#111115] px-4 py-3">
          <div>
            <span className="label-formulario">Cantidad de equipos</span>
            {volumeDiscountPercent > 0 && (
              <span className="text-[10px] text-emerald-400">
                {volumeDiscountPercent}% dto. en servicio desde{" "}
                {volumeDiscountMinQty} equipos
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUnitQuantity((q) => Math.max(1, q - 1))}
              aria-label="Restar equipo"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-500 cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-7 text-center font-mono text-sm font-black text-white">
              {unitQuantity}
            </span>
            <button
              type="button"
              onClick={() => setUnitQuantity((q) => Math.min(20, q + 1))}
              aria-label="Sumar equipo"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-500 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {isDiagnosis && (
          <div>
            <label htmlFor="quote-symptom" className="label-formulario mb-1.5">
              Síntoma o falla principal
            </label>
            <select
              id="quote-symptom"
              name="faultSymptom"
              value={faultSymptom}
              onChange={(e) => setFaultSymptom(e.target.value)}
              className="input-oscuro w-full text-sm"
            >
              {FAULT_SYMPTOMS.map((sym) => (
                <option key={sym} value={sym}>
                  {sym}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="quote-product" className="label-formulario mb-1.5">
            ¿Deseas incluir equipo nuevo? (opcional)
          </label>
          <select
            id="quote-product"
            name="productId"
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="input-oscuro w-full text-sm"
          >
            <option value="">Ya cuento con mi propio equipo (solo servicio)</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {formatMxn(p.priceMxn)} ({p.voltage})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <div>
            <label htmlFor="quote-floor" className="label-formulario mb-1.5">
              Piso del inmueble
            </label>
            <select
              id="quote-floor"
              name="floorCode"
              value={floorCode}
              onChange={(e) => setFloorCode(e.target.value)}
              required
              className="input-oscuro w-full text-sm"
            >
              {pricing.floorRules.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.label}
                  {r.amountMxn > 0
                    ? ` (+${formatMxn(r.amountMxn)} c/u)`
                    : " (Incluido)"}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="quote-elec" className="label-formulario mb-1.5">
              Preparación eléctrica
            </label>
            <select
              id="quote-elec"
              name="electricalCode"
              value={electricalCode}
              onChange={(e) => setElectricalCode(e.target.value)}
              required
              className="input-oscuro w-full text-sm"
            >
              {pricing.electricalRules.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.label}
                  {r.amountMxn > 0
                    ? ` (+${formatMxn(r.amountMxn)} c/u)`
                    : " (Incluido)"}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="quote-mount" className="label-formulario mb-1.5">
              Ubicación del condensador
            </label>
            <select
              id="quote-mount"
              name="mountCode"
              value={mountCode}
              onChange={(e) => setMountCode(e.target.value)}
              required
              className="input-oscuro w-full text-sm"
            >
              {pricing.mountRules.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.label}
                  {r.amountMxn > 0
                    ? ` (+${formatMxn(r.amountMxn)} c/u)`
                    : " (Incluido)"}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Optional extras */}
        {pricing.extraRules.length > 0 && (
          <div className="space-y-2.5 border-t border-[#27272a] pt-4">
            <span className="label-formulario">
              Materiales o trabajos extras (opcional)
            </span>
            <div className="space-y-2">
              {pricing.extraRules.map((rule) => {
                const qty = extraQuantities[rule.code] ?? 0;
                return (
                  <div
                    key={rule.code}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#27272a] bg-[#111115] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-zinc-200">
                        {rule.label}
                      </p>
                      <span className="font-mono text-[10px] text-zinc-500">
                        {formatMxn(rule.amountMxn)} c/u
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setExtraQty(rule.code, -1)}
                        disabled={qty === 0}
                        aria-label={`Quitar ${rule.label}`}
                        className="flex h-7 w-7 items-center justify-center rounded border border-zinc-700 bg-zinc-900 text-zinc-300 disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center font-mono text-xs font-bold text-white">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExtraQty(rule.code, 1)}
                        aria-label={`Agregar ${rule.label}`}
                        className="flex h-7 w-7 items-center justify-center rounded border border-zinc-700 bg-zinc-900 text-zinc-300 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="quote-address" className="label-formulario">
              Dirección del domicilio
            </label>
            <button
              type="button"
              onClick={handleReverseGeocode}
              disabled={reversing}
              className="text-[10px] font-bold text-red-400 hover:underline disabled:opacity-50 cursor-pointer"
            >
              {reversing ? "Consultando..." : "Usar dirección del pin"}
            </button>
          </div>
          <input
            id="quote-address"
            name="address"
            type="text"
            required
            minLength={6}
            maxLength={240}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Ej. Calle Juárez #120, Col. Centro, Santiago, N.L."
            className="input-oscuro w-full text-sm"
          />
          {state.fieldErrors?.address?.[0] && (
            <p className="mt-1 text-[11px] text-rose-400">
              {state.fieldErrors.address[0]}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="quote-notes" className="label-formulario mb-1.5">
            Notas adicionales para la cuadrilla
          </label>
          <textarea
            id="quote-notes"
            name="additionalNotes"
            rows={2}
            maxLength={300}
            defaultValue={
              linkedUnit ? `Servicio para equipo: ${linkedUnit.label}.` : ""
            }
            placeholder="Ej. Hay reja alta, llevar escalera de extensión..."
            className="input-oscuro w-full text-sm"
          />
        </div>

        {/* Preferred date & slot (optional, live availability) */}
        <div className="space-y-3 rounded-xl border border-[#27272a] bg-[#16161a] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="label-formulario flex items-center gap-1.5">
              <Calendar className="h-3 w-3 text-[#dc2626]" />
              Fecha y horario preferido (opcional)
            </span>
            {(preferredDate || preferredSlot) && (
              <button
                type="button"
                onClick={() => {
                  setPreferredDate("");
                  setPreferredSlot("");
                }}
                className="text-[10px] font-bold text-zinc-400 hover:text-white cursor-pointer"
              >
                Limpiar
              </button>
            )}
          </div>
          <select
            aria-label="Fecha preferida de visita"
            value={preferredDate}
            onChange={(e) => {
              setPreferredDate(e.target.value);
              setPreferredSlot("");
            }}
            className="input-oscuro w-full text-xs"
          >
            <option value="">Coordinar fecha después por WhatsApp</option>
            {availabilityDays
              .filter((d) => !d.isSunday)
              .map((day) => {
                const anyOpen = day.manana.available || day.tarde.available;
                return (
                  <option key={day.date} value={day.date} disabled={!anyOpen}>
                    {day.label} {anyOpen ? "" : "(Sin disponibilidad)"}
                  </option>
                );
              })}
          </select>

          {selectedDayAvailability && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(["manana", "tarde"] as const).map((slotKey) => {
                const info = selectedDayAvailability[slotKey];
                const isSelected = preferredSlot === slotKey;
                return (
                  <button
                    key={slotKey}
                    type="button"
                    disabled={!info.available}
                    onClick={() => setPreferredSlot(slotKey)}
                    className={`rounded-lg border px-3 py-2 text-left text-[11px] transition ${
                      !info.available
                        ? "cursor-not-allowed border-zinc-800 bg-zinc-950/60 text-zinc-600"
                        : isSelected
                          ? "border-[#dc2626] bg-red-950/50 text-white cursor-pointer"
                          : "border-zinc-800 bg-[#0c0c0e] text-zinc-300 hover:border-zinc-600 cursor-pointer"
                    }`}
                  >
                    <span className="block font-bold">
                      {SCHEDULED_SLOT_LABELS[slotKey]}
                    </span>
                    <span className="text-[10px] text-zinc-400">
                      {info.available
                        ? `Disponible (${info.remaining} ${
                            info.remaining === 1 ? "lugar" : "lugares"
                          })`
                        : "Lleno"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <p className="text-[10px] text-zinc-500">
            La cita queda sujeta a confirmación final con nuestro equipo.
          </p>
        </div>

        {/* Optional CFDI invoice request */}
        <label className="flex items-start gap-2.5 rounded-xl border border-[#27272a] bg-[#16161a] p-3.5 text-xs text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            name="requiresInvoice"
            className="mt-0.5 h-4 w-4 accent-[#dc2626]"
          />
          <span>
            <span className="inline-flex items-center gap-1 font-bold text-white">
              <FileText className="h-3.5 w-3.5 text-[#dc2626]" />
              Requiero factura CFDI
            </span>
            <span className="mt-0.5 block text-[10px] text-zinc-400">
              {hasFiscalProfile
                ? "Usaremos los datos fiscales guardados en tu perfil."
                : (
                  <>
                    Recuerda completar tu RFC y régimen fiscal en{" "}
                    <Link href="/perfil" className="text-red-400 hover:underline">
                      Mi Perfil
                    </Link>
                    .
                  </>
                )}
            </span>
          </span>
        </label>
      </div>

      {/* Right column: map + geocoding + coupon + live breakdown */}
      <div className="space-y-5 lg:col-span-7">
        <div className="space-y-3">
          {/* Geocoding search box */}
          <div className="relative">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleSearchAddress();
                    }
                  }}
                  placeholder="Buscar calle o colonia en el mapa (ej. El Cercado Santiago, Allende o Monterrey)"
                  className="input-oscuro w-full pl-9 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={handleSearchAddress}
                disabled={searching || searchQuery.trim().length < 3}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-white transition hover:border-zinc-500 disabled:opacity-50 cursor-pointer"
              >
                {searching ? "..." : "Buscar"}
              </button>
            </div>

            {suggestions.length > 0 && (
              <ul className="absolute z-30 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-zinc-700 bg-[#16161a] shadow-2xl">
                {suggestions.map((s, idx) => (
                  <li key={`${s.lat}-${s.lng}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setCoords({
                          lat: Number(s.lat.toFixed(6)),
                          lng: Number(s.lng.toFixed(6)),
                        });
                        setAddress(s.label);
                        setSuggestions([]);
                        setSearchQuery("");
                      }}
                      className="flex w-full items-start gap-2 border-b border-zinc-800/80 px-3 py-2 text-left text-xs text-zinc-200 transition hover:bg-zinc-800 cursor-pointer"
                    >
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#dc2626]" />
                      <span className="line-clamp-2">{s.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              <Crosshair className="h-3.5 w-3.5 text-[#dc2626]" />
              Arrastra o haz clic para fijar tu domicilio
            </span>
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={locating}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-[11px] font-bold text-zinc-200 transition hover:border-[#dc2626] hover:text-white disabled:opacity-60 cursor-pointer"
            >
              {locating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LocateFixed className="h-3.5 w-3.5 text-[#dc2626]" />
              )}
              <span>Usar mi ubicación GPS</span>
            </button>
          </div>

          {geoError && <p className="text-[11px] text-amber-300">{geoError}</p>}

          <div className="h-[340px] w-full overflow-hidden rounded-xl border border-[#27272a] bg-[#111115] lg:h-[380px]">
            <LeafletMap
              lat={coords.lat}
              lng={coords.lng}
              zoom={14}
              interactive
              onChange={setCoords}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-mono text-zinc-500">
              GPS: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
            </span>
            <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 font-semibold text-zinc-300">
              Distancia estimada: {coverage.distanceKm.toFixed(1)} km{" "}
              {coverage.surchargeMxn === 0
                ? "(sin recargo)"
                : `(+${formatMxn(coverage.surchargeMxn)})`}
            </span>
          </div>

          {coverage.outOfStandardCoverage && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-800 bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                Esta ubicación está a {coverage.distanceKm.toFixed(1)} km (fuera
                de nuestro radio estándar de {coveragePolicy.maxCoverageKm} km).
                Puedes enviar tu solicitud y confirmaremos viabilidad y traslado.
              </span>
            </div>
          )}
        </div>

        {/* Coupon box */}
        <div className="rounded-xl border border-[#27272a] bg-[#16161a] p-4">
          <span className="label-formulario mb-2 flex items-center gap-1.5">
            <Tag className="h-3 w-3 text-[#dc2626]" />
            ¿Tienes un cupón promocional?
          </span>
          <div className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Ej. VERANO10"
              maxLength={30}
              className="input-oscuro flex-1 font-mono text-xs uppercase"
            />
            {appliedCoupon ? (
              <button
                type="button"
                onClick={() => {
                  setAppliedCoupon(null);
                  setCouponInput("");
                  setCouponFeedback(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Quitar
              </button>
            ) : (
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={checkingCoupon || couponInput.trim().length < 3}
                className="rounded-lg bg-zinc-800 px-4 py-2 text-xs font-bold text-white transition hover:bg-zinc-700 disabled:opacity-50 cursor-pointer"
              >
                {checkingCoupon ? "Validando..." : "Aplicar"}
              </button>
            )}
          </div>
          {couponFeedback && (
            <p
              className={`mt-1.5 text-[11px] font-medium ${
                couponFeedback.type === "ok"
                  ? "text-emerald-400"
                  : "text-rose-400"
              }`}
            >
              {couponFeedback.text}
            </p>
          )}
          {appliedCoupon && !estimate.couponEligible && (
            <p className="mt-1 text-[11px] text-amber-300">
              El cupón requiere un monto mínimo de{" "}
              {formatMxn(appliedCoupon.minOrderMxn)}.
            </p>
          )}
        </div>

        {/* Live breakdown */}
        <div className="space-y-4 rounded-xl border border-[#27272a] bg-[#16161a] p-6">
          <div className="flex items-center justify-between border-b border-[#27272a] pb-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-300">
              Desglose estimado en vivo
            </h2>
            {isBusinessCustomer && (
              <span className="rounded bg-emerald-950/60 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                Tarifa Empresa ({b2bDiscountPercent}% dto.)
              </span>
            )}
          </div>

          <ul className="space-y-2 text-xs">
            {estimate.items.map((item) => (
              <li
                key={item.code}
                className="flex items-center justify-between gap-4 text-zinc-300"
              >
                <span className="truncate">
                  {item.name}
                  {item.quantity > 1 ? ` × ${item.quantity}` : ""}
                </span>
                <span className="shrink-0 font-mono font-semibold text-white">
                  {formatMxn(item.lineTotalMxn)}
                </span>
              </li>
            ))}
          </ul>

          {estimate.discountMxn > 0 && (
            <div className="space-y-1 border-t border-[#27272a] pt-2 text-xs text-emerald-400">
              {estimate.volumeDiscountMxn > 0 && (
                <div className="flex justify-between">
                  <span>Descuento por volumen ({volumeDiscountPercent}%)</span>
                  <span className="font-mono">
                    -{formatMxn(estimate.volumeDiscountMxn)}
                  </span>
                </div>
              )}
              {estimate.b2bDiscountMxn > 0 && (
                <div className="flex justify-between">
                  <span>Descuento Empresa ({b2bDiscountPercent}%)</span>
                  <span className="font-mono">
                    -{formatMxn(estimate.b2bDiscountMxn)}
                  </span>
                </div>
              )}
              {estimate.couponDiscountMxn > 0 && appliedCoupon && (
                <div className="flex justify-between">
                  <span>Cupón {appliedCoupon.code}</span>
                  <span className="font-mono">
                    -{formatMxn(estimate.couponDiscountMxn)}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="flex items-baseline justify-between border-t border-[#27272a] pt-4">
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Total estimado
              </span>
              <span className="text-[10px] text-zinc-500">
                *Sujeto a validación final según materiales en obra.
              </span>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-white">
                {formatMxn(estimate.totalMxn)}
              </span>
              <span className="ml-1 font-mono text-[10px] font-bold text-zinc-500">
                MXN
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={pending}
            className="btn-rojo-premium w-full rounded-lg py-4 text-xs font-extrabold uppercase tracking-wider shadow-lg shadow-red-950/30"
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>
              {pending
                ? "Registrando solicitud..."
                : "Confirmar y enviar cotización"}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}
