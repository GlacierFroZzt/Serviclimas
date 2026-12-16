import {
  NextResponse,
  type NextFetchEvent,
  type NextRequest,
} from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher([
  "/perfil(.*)",
  "/cotizador(.*)",
  "/ordenes(.*)",
  "/mis-equipos(.*)",
  "/tecnico(.*)",
  "/admin(.*)",
  "/api/private(.*)",
  "/api/admin(.*)",
  "/api/orders(.*)",
  "/api/payments(.*)",
  "/api/evidence(.*)",
]);

const isPublicBypassRoute = createRouteMatcher([
  "/api/health",
  "/api/geocode",
  "/api/schedules(.*)",
]);

const withClerk = clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  if (isPublicBypassRoute(req)) {
    return NextResponse.next();
  }
  return withClerk(req, event);
}

export const config = {
  matcher: [
    "/((?!_next|_vercel|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
