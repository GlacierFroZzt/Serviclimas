"use client";

import { useActionState, useMemo, useState } from "react";
import { Crosshair, Loader2, LocateFixed, Send } from "lucide-react";
import { CULIACAN_CENTER } from "@/core/config/constants";
import { LeafletMap } from "@/core/ui/leaflet-map";
import { formatMxn } from "@/core/utils/format";
import type { ProductDto } from "@/modules/catalog/service";
import { calculateQuote } from "@/modules/pricing/calculator";
import type { PricingCatalog } from "@/modules/pricing/service";
import {
  createQuoteAction,
  type QuoteActionState,
} from "@/modules/quoting/actions";

interface QuoteWizardProps {
  pricing: PricingCatalog;
  products: ProductDto[];
  initialProductId: string;
  defaultAddress: string;
}

const initialState: QuoteActionState = { status: "idle" };

export function QuoteWizard({
  pricing,
  products,
  initialProductId,
  defaultAddress,
}: QuoteWizardProps) {
  const defaultService = pricing.services[0];
  const defaultFloor = pricing.floorRules[0];
  const defaultElectrical = pricing.electricalRules[0];
  const defaultMount = pricing.mountRules[0];

  const [serviceTypeId, setServiceTypeId] = useState(defaultService?.id ?? "");
  const [productId, setProductId] = useState(initialProductId);
  const [floorCode, setFloorCode] = useState(defaultFloor?.code ?? "");
  const [electricalCode, setElectricalCode] = useState(
    defaultElectrical?.code ?? ""
  );
  const [mountCode, setMountCode] = useState(defaultMount?.code ?? "");
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: CULIACAN_CENTER.lat,
    lng: CULIACAN_CENTER.lng,
  });
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [state, action, pending] = useActionState(
    createQuoteAction,
    initialState
  );

  const estimate = useMemo(() => {
    const service =
      pricing.services.find((s) => s.id === serviceTypeId) ?? defaultService;
    const product = products.find((p) => p.id === productId) ?? null;
    const selectedRules = [
      pricing.floorRules.find((r) => r.code === floorCode),
      pricing.electricalRules.find((r) => r.code === electricalCode),
      pricing.mountRules.find((r) => r.code === mountCode),
    ].filter((r): r is NonNullable<typeof r> => Boolean(r));

    return calculateQuote({
      serviceBasePriceMxn: service?.basePriceMxn ?? 0,
      serviceName: service?.name ?? "Instalación básica",
      product: product
        ? {
            id: product.id,
            name: product.name,
            unitPriceMxn: product.priceMxn,
          }
        : null,
      selectedRules,
    });
  }, [
    pricing,
    products,
    serviceTypeId,
    productId,
    floorCode,
    electricalCode,
    mountCode,
    defaultService,
  ]);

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

  return (
    <form action={action} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <input type="hidden" name="lat" value={coords.lat.toFixed(6)} />
      <input type="hidden" name="lng" value={coords.lng.toFixed(6)} />

      {/* Left column: configuration */}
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
        </div>

        <div>
          <label htmlFor="quote-product" className="label-formulario mb-1.5">
            ¿Deseas incluir un equipo? (opcional)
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

        <div>
          <label htmlFor="quote-floor" className="label-formulario mb-1.5">
            ¿En qué piso se instalará el equipo?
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
                {r.amountMxn > 0 ? ` (+${formatMxn(r.amountMxn)})` : " (Incluido)"}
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
                {r.amountMxn > 0 ? ` (+${formatMxn(r.amountMxn)})` : " (Incluido)"}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="quote-mount" className="label-formulario mb-1.5">
            Ubicación del condensador (motor exterior)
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
                {r.amountMxn > 0 ? ` (+${formatMxn(r.amountMxn)})` : " (Incluido)"}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="quote-address" className="label-formulario mb-1.5">
            Dirección del domicilio
          </label>
          <input
            id="quote-address"
            name="address"
            type="text"
            required
            minLength={6}
            maxLength={240}
            defaultValue={defaultAddress}
            placeholder="Ej. Av. Álvaro Obregón #450, Col. Centro"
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
            rows={3}
            maxLength={300}
            placeholder="Ej. Hay reja alta, llevar escalera de extensión, tocar timbre..."
            className="input-oscuro w-full text-sm"
          />
        </div>
      </div>

      {/* Right column: map + live estimate */}
      <div className="space-y-5 lg:col-span-7">
        <div className="space-y-3">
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

          {geoError && (
            <p className="text-[11px] text-amber-300">{geoError}</p>
          )}

          <div className="h-[340px] w-full overflow-hidden rounded-xl border border-[#27272a] bg-[#111115] lg:h-[380px]">
            <LeafletMap
              lat={coords.lat}
              lng={coords.lng}
              zoom={14}
              interactive
              onChange={setCoords}
            />
          </div>

          <p className="font-mono text-[11px] text-zinc-500">
            Coordenadas seleccionadas: {coords.lat.toFixed(6)},{" "}
            {coords.lng.toFixed(6)}
          </p>
        </div>

        {/* Live breakdown card */}
        <div className="space-y-4 rounded-xl border border-[#27272a] bg-[#16161a] p-6">
          <h2 className="border-b border-[#27272a] pb-2 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
            Desglose estimado en vivo
          </h2>

          <ul className="space-y-2 text-xs">
            {estimate.items.map((item) => (
              <li
                key={item.code}
                className="flex items-center justify-between gap-4 text-zinc-300"
              >
                <span className="truncate">{item.name}</span>
                <span className="shrink-0 font-mono font-semibold text-white">
                  {formatMxn(item.lineTotalMxn)}
                </span>
              </li>
            ))}
          </ul>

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
              {pending ? "Registrando solicitud..." : "Confirmar y enviar cotización"}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}
