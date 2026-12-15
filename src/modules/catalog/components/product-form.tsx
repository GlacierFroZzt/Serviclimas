"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Loader2, Save, Upload } from "lucide-react";
import {
  upsertProductAction,
  type CatalogActionState,
} from "@/modules/catalog/actions";
import type { ProductDto } from "@/modules/catalog/service";

const initialState: CatalogActionState = { status: "idle" };

function toSlug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

export function ProductForm({ initial }: { initial?: ProductDto | null }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [imageUrl, setImageUrl] = useState(
    initial?.imageUrl ?? "/img/mirage-xlife-1ton.png"
  );
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [state, action, pending] = useActionState(
    upsertProductAction,
    initialState
  );

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setUploadError(data.error ?? "No se pudo subir la imagen.");
      } else {
        setImageUrl(data.url);
      }
    } catch {
      setUploadError("Error de red al subir la imagen.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form
      action={action}
      className="space-y-5 rounded-xl border border-[#27272a] bg-[#121215] p-6"
    >
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="imageUrl" value={imageUrl} />

      {state.status === "error" && state.message && (
        <div className="rounded-lg border border-rose-700 bg-rose-950/60 px-4 py-3 text-xs text-rose-200">
          {state.message}
        </div>
      )}

      {/* Image uploader */}
      <div className="flex flex-col gap-4 rounded-xl border border-[#27272a] bg-[#09090b] p-4 sm:flex-row sm:items-center">
        <div className="relative h-28 w-44 shrink-0 overflow-hidden rounded-lg border border-zinc-800 bg-[#121215]">
          {imageUrl && (
            <Image
              src={imageUrl}
              alt={name || "Vista previa"}
              fill
              sizes="176px"
              className="object-contain p-2"
            />
          )}
        </div>
        <div className="space-y-2">
          <span className="label-formulario">Imagen del equipo (Vercel Blob)</span>
          <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-white transition hover:border-[#dc2626] cursor-pointer">
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            <span>{uploading ? "Subiendo..." : "Subir JPG / PNG / WEBP"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFileChange}
              disabled={uploading}
              className="hidden"
            />
          </label>
          <p className="text-[10px] text-zinc-500">Máximo 4 MB.</p>
          {uploadError && (
            <p className="text-[11px] text-rose-400">{uploadError}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="p-name" className="label-formulario mb-1.5">
            Nombre del equipo
          </label>
          <input
            id="p-name"
            name="name"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched) setSlug(toSlug(e.target.value));
            }}
            placeholder="Ej. Mirage Magnum 22 1.5 Ton"
            className="input-oscuro w-full text-sm"
          />
        </div>
        <div>
          <label htmlFor="p-slug" className="label-formulario mb-1.5">
            Slug (URL)
          </label>
          <input
            id="p-slug"
            name="slug"
            required
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value.toLowerCase());
            }}
            placeholder="mirage-magnum-22-1-5ton"
            className="input-oscuro w-full font-mono text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div>
          <label htmlFor="p-brand" className="label-formulario mb-1.5">
            Marca
          </label>
          <input
            id="p-brand"
            name="brand"
            required
            defaultValue={initial?.brand ?? ""}
            placeholder="Mirage"
            className="input-oscuro w-full text-sm"
          />
        </div>
        <div>
          <label htmlFor="p-ton" className="label-formulario mb-1.5">
            Toneladas
          </label>
          <input
            id="p-ton"
            name="tonnage"
            type="number"
            step="0.5"
            min="0.5"
            max="10"
            required
            defaultValue={initial?.tonnage ?? 1}
            className="input-oscuro w-full font-mono text-sm"
          />
        </div>
        <div>
          <label htmlFor="p-btu" className="label-formulario mb-1.5">
            BTU/h
          </label>
          <input
            id="p-btu"
            name="btu"
            type="number"
            step="1000"
            min="6000"
            required
            defaultValue={initial?.btu ?? 12000}
            className="input-oscuro w-full font-mono text-sm"
          />
        </div>
        <div>
          <label htmlFor="p-volt" className="label-formulario mb-1.5">
            Voltaje
          </label>
          <select
            id="p-volt"
            name="voltage"
            defaultValue={initial?.voltage ?? "220V"}
            className="input-oscuro w-full text-sm"
          >
            <option value="110V">110V</option>
            <option value="220V">220V</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="p-mode" className="label-formulario mb-1.5">
            Modo
          </label>
          <select
            id="p-mode"
            name="mode"
            defaultValue={initial?.mode ?? "solo_frio"}
            className="input-oscuro w-full text-sm"
          >
            <option value="solo_frio">Solo Frío</option>
            <option value="frio_calor">Frío / Calor</option>
          </select>
        </div>
        <div>
          <label htmlFor="p-badge" className="label-formulario mb-1.5">
            Etiqueta (opcional)
          </label>
          <input
            id="p-badge"
            name="badge"
            maxLength={30}
            defaultValue={initial?.badge ?? ""}
            placeholder="Ej. ¡Oferta!, Ahorrador"
            className="input-oscuro w-full text-sm"
          />
        </div>
        <div>
          <label htmlFor="p-sort" className="label-formulario mb-1.5">
            Orden
          </label>
          <input
            id="p-sort"
            name="sortOrder"
            type="number"
            min="0"
            defaultValue={initial?.sortOrder ?? 10}
            className="input-oscuro w-full font-mono text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="p-price" className="label-formulario mb-1.5">
            Precio venta ($ MXN)
          </label>
          <input
            id="p-price"
            name="priceMxn"
            type="number"
            step="0.01"
            min="1"
            required
            defaultValue={initial?.priceMxn ?? ""}
            className="input-oscuro w-full font-mono text-sm font-bold text-white"
          />
        </div>
        <div>
          <label htmlFor="p-cmp" className="label-formulario mb-1.5">
            Precio anterior tachado (opc.)
          </label>
          <input
            id="p-cmp"
            name="compareAtPriceMxn"
            type="number"
            step="0.01"
            min="1"
            defaultValue={initial?.compareAtPriceMxn ?? ""}
            className="input-oscuro w-full font-mono text-sm"
          />
        </div>
        <div>
          <label htmlFor="p-stock" className="label-formulario mb-1.5">
            Existencias (stock)
          </label>
          <input
            id="p-stock"
            name="stock"
            type="number"
            min="0"
            required
            defaultValue={initial?.stock ?? 5}
            className="input-oscuro w-full font-mono text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="p-desc" className="label-formulario mb-1.5">
          Descripción
        </label>
        <textarea
          id="p-desc"
          name="description"
          required
          rows={3}
          maxLength={600}
          defaultValue={initial?.description ?? ""}
          className="input-oscuro w-full text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-6 rounded-lg border border-[#27272a] bg-[#09090b] px-4 py-3 text-xs text-zinc-200">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            name="isInverter"
            defaultChecked={initial?.isInverter ?? false}
            className="h-4 w-4 accent-[#dc2626]"
          />
          <span>Tecnología Inverter</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            name="isFeatured"
            defaultChecked={initial?.isFeatured ?? false}
            className="h-4 w-4 accent-[#dc2626]"
          />
          <span>Destacar en carrusel 3D</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={initial?.isActive ?? true}
            className="h-4 w-4 accent-[#dc2626]"
          />
          <span>Activo (visible al público)</span>
        </label>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-[#27272a] pt-4">
        <Link
          href="/admin/catalogo"
          className="rounded-lg border border-zinc-700 px-4 py-2.5 text-xs font-bold text-zinc-300 hover:text-white"
        >
          Cancelar
        </Link>
        <button
          type="submit"
          disabled={pending || uploading}
          className="btn-rojo-premium rounded-lg px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider"
        >
          <Save className="h-4 w-4" />
          <span>{pending ? "Guardando..." : "Guardar equipo"}</span>
        </button>
      </div>
    </form>
  );
}
