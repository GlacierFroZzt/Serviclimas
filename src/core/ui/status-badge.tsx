import {
  ORDER_STATUS_META,
  type OrderStatus,
} from "@/core/config/constants";
import { cn } from "@/core/utils/cn";

export function OrderStatusBadge({
  status,
  compact = false,
  className,
}: {
  status: OrderStatus;
  compact?: boolean;
  className?: string;
}) {
  const meta = ORDER_STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider",
        meta.badgeClass,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotClass)} />
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}
