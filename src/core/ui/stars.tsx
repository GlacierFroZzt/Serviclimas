import { Star } from "lucide-react";
import { cn } from "@/core/utils/cn";

export function StarRating({
  rating,
  size = 12,
  className,
}: {
  rating: number;
  size?: number;
  className?: string;
}) {
  const clamped = Math.min(5, Math.max(0, Math.round(rating)));
  return (
    <div
      className={cn("inline-flex items-center gap-0.5", className)}
      aria-label={`${clamped} de 5 estrellas`}
    >
      {Array.from({ length: 5 }).map((_, idx) => (
        <Star
          key={idx}
          size={size}
          className={
            idx < clamped
              ? "fill-amber-400 text-amber-400"
              : "fill-zinc-800 text-zinc-700"
          }
        />
      ))}
    </div>
  );
}
