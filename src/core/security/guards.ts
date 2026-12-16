import { redirect } from "next/navigation";
import type { UserRole } from "@/core/config/constants";
import { getCurrentAppUser } from "@/modules/auth/service";
import type { UserRecord } from "@/modules/auth/schema";

export async function requireUser(redirectTo = "/login"): Promise<UserRecord> {
  const user = await getCurrentAppUser();
  if (!user) {
    redirect(redirectTo);
  }
  return user;
}

export async function requireRole(
  allowed: readonly UserRole[],
  fallbackPath = "/perfil"
): Promise<UserRecord> {
  const user = await requireUser("/login");
  if (!allowed.includes(user.role)) {
    redirect(fallbackPath);
  }
  return user;
}

export async function requireAdmin(): Promise<UserRecord> {
  return requireRole(["admin"], "/perfil");
}

export async function requireTechnician(): Promise<UserRecord> {
  return requireRole(["tecnico", "admin"], "/perfil");
}
