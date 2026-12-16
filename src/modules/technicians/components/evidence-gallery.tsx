import { Image as ImageIcon } from "lucide-react";
import { EVIDENCE_KIND_LABELS, type EvidenceKind } from "@/core/config/constants";
import { formatDateTime } from "@/core/utils/format";

export interface EvidenceItemDto {
  id: string;
  kind: EvidenceKind;
  note: string | null;
  createdAt: Date | string;
}

export function EvidenceGallery({ items }: { items: EvidenceItemDto[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-zinc-800 bg-[#09090b] py-6 text-center text-[11px] text-zinc-500">
        <ImageIcon className="mx-auto mb-1.5 h-5 w-5 text-zinc-600" />
        Aún no hay fotos ni firma registradas para esta orden.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <a
          key={item.id}
          href={`/api/evidence/${item.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group overflow-hidden rounded-lg border border-zinc-800 bg-[#09090b] transition hover:border-zinc-600"
        >
          <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-950">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/evidence/${item.id}`}
              alt={EVIDENCE_KIND_LABELS[item.kind]}
              loading="lazy"
              className={`h-full w-full transition group-hover:scale-[1.02] ${
                item.kind === "signature"
                  ? "bg-white object-contain p-2"
                  : "object-cover"
              }`}
            />
          </div>
          <div className="space-y-0.5 p-2.5">
            <span
              className={`inline-block rounded px-1.5 py-0.5 text-[9px] font-black uppercase ${
                item.kind === "after"
                  ? "bg-emerald-950/80 text-emerald-300"
                  : item.kind === "signature"
                    ? "bg-blue-950/80 text-blue-300"
                    : "bg-amber-950/80 text-amber-300"
              }`}
            >
              {EVIDENCE_KIND_LABELS[item.kind]}
            </span>
            {item.note && (
              <p className="truncate text-[11px] text-zinc-300">{item.note}</p>
            )}
            <p className="text-[9px] text-zinc-500">
              {formatDateTime(item.createdAt)}
            </p>
          </div>
        </a>
      ))}
    </div>
  );
}
