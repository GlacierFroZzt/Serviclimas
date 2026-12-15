import {
  PAYMENT_STATUS_META,
  type PaymentStatus,
} from "@/core/config/constants";
import { cn } from "@/core/utils/cn";

export function PaymentStatusBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  const meta = PAYMENT_STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider",
        meta.badgeClass,
        className
      )}
    >
      {meta.label}
    </span>
  );
}
