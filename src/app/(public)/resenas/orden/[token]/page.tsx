import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck } from "lucide-react";
import { getDb } from "@/core/db";
import { users } from "@/modules/auth/schema";
import { orders } from "@/modules/orders/schema";
import { serviceTypes } from "@/modules/pricing/schema";
import { VerifiedReviewForm } from "@/modules/reviews/components/verified-review-form";
import { reviews } from "@/modules/reviews/schema";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Calificar Servicio",
  robots: { index: false, follow: false },
};

export default async function VerifiedOrderReviewPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const clean = token.trim();
  if (clean.length < 16 || clean.length > 100) notFound();

  const db = getDb();
  const [order] = await db
    .select({
      id: orders.id,
      folio: orders.folio,
      status: orders.status,
      serviceName: serviceTypes.name,
      customerName: users.name,
    })
    .from(orders)
    .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
    .innerJoin(users, eq(orders.customerId, users.id))
    .where(eq(orders.trackingToken, clean))
    .limit(1);

  if (!order || order.status !== "completado") notFound();

  const [existing] = await db
    .select({ id: reviews.id })
    .from(reviews)
    .where(eq(reviews.orderId, order.id))
    .limit(1);

  const firstName = order.customerName.trim().split(/\s+/)[0] ?? "";

  return (
    <div className="mx-auto max-w-lg space-y-6 px-4 py-12">
      <div className="space-y-2 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-900 bg-emerald-950/50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-emerald-300">
          <BadgeCheck className="h-3.5 w-3.5" />
          Reseña verificada · {order.folio}
        </span>
        <h1 className="text-2xl font-black uppercase tracking-tight text-white">
          ¿Cómo te fue con tu <span className="text-[#dc2626]">servicio</span>?
        </h1>
        <p className="text-xs text-zinc-400">{order.serviceName}</p>
      </div>

      {existing ? (
        <div className="space-y-3 rounded-2xl border border-[#27272a] bg-[#16161a] p-6 text-center text-xs text-zinc-300">
          <BadgeCheck className="mx-auto h-7 w-7 text-emerald-400" />
          <p>Ya recibimos tu reseña verificada para la orden {order.folio}. ¡Muchas gracias!</p>
          <Link
            href="/resenas"
            className="inline-flex text-red-400 font-bold hover:underline"
          >
            Ver todas las reseñas →
          </Link>
        </div>
      ) : (
        <VerifiedReviewForm orderToken={clean} defaultName={firstName} />
      )}
    </div>
  );
}
