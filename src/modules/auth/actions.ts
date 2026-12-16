"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/core/security/guards";
import { checkRateLimit } from "@/core/security/rate-limit";
import { logger } from "@/core/observability/logger";
import { updateUserProfile } from "./service";
import { updateProfileSchema } from "./validators";

export interface ProfileActionState {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
}

export async function updateProfileAction(
  _prev: ProfileActionState,
  formData: FormData
): Promise<ProfileActionState> {
  const user = await requireUser();

  const rl = await checkRateLimit("mutation", `profile:${user.id}`);
  if (!rl.allowed) {
    return {
      status: "error",
      message: "Demasiados intentos seguidos. Espera un momento.",
    };
  }

  const parsed = updateProfileSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    accountType: String(formData.get("accountType") ?? "particular"),
    companyName: String(formData.get("companyName") ?? ""),
    rfc: String(formData.get("rfc") ?? ""),
    fiscalRegime: String(formData.get("fiscalRegime") ?? ""),
    fiscalZipCode: String(formData.get("fiscalZipCode") ?? ""),
    cfdiUse: String(formData.get("cfdiUse") ?? ""),
    billingEmail: String(formData.get("billingEmail") ?? ""),
    defaultAddress: String(formData.get("defaultAddress") ?? ""),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Revisa los campos marcados.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await updateUserProfile(user, parsed.data);
    revalidatePath("/perfil");
    revalidatePath("/cotizador");
    return {
      status: "success",
      message: "Tus datos de perfil fueron actualizados.",
    };
  } catch (err) {
    logger.error("profile_update_failed", err, { userId: user.id });
    return {
      status: "error",
      message: "Ocurrió un error al guardar tu perfil.",
    };
  }
}
