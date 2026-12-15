"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/core/security/guards";
import { logger } from "@/core/observability/logger";
import { recordAuditLog } from "@/modules/admin/audit";
import { DEFAULT_BUSINESS_SETTINGS } from "./defaults";
import { saveBusinessSettings, getBusinessSettings } from "./service";
import { updateBusinessSettingsSchema } from "./validators";

export interface SettingsActionState {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
}

export async function updateBusinessSettingsAction(
  _prev: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const admin = await requireAdmin();

  const parsed = updateBusinessSettingsSchema.safeParse({
    businessName: String(formData.get("businessName") ?? ""),
    city: String(formData.get("city") ?? ""),
    whatsappPhone: String(formData.get("whatsappPhone") ?? ""),
    contactEmail: String(formData.get("contactEmail") ?? ""),
    baseAddress: String(formData.get("baseAddress") ?? ""),
    businessHours: String(formData.get("businessHours") ?? ""),
    instagramUrl: String(formData.get("instagramUrl") ?? ""),
    facebookUrl: String(formData.get("facebookUrl") ?? ""),
    baseLat: formData.get("baseLat") ?? DEFAULT_BUSINESS_SETTINGS.baseLat,
    baseLng: formData.get("baseLng") ?? DEFAULT_BUSINESS_SETTINGS.baseLng,
    freeRadiusKm:
      formData.get("freeRadiusKm") ?? DEFAULT_BUSINESS_SETTINGS.freeRadiusKm,
    maxCoverageKm:
      formData.get("maxCoverageKm") ?? DEFAULT_BUSINESS_SETTINGS.maxCoverageKm,
    extraKmRateMxn: formData.get("extraKmRateMxn") ?? 25,
    b2bDiscountPercent: formData.get("b2bDiscountPercent") ?? 5,
    volumeDiscountMinQty: formData.get("volumeDiscountMinQty") ?? 3,
    volumeDiscountPercent: formData.get("volumeDiscountPercent") ?? 10,
    bankName: String(formData.get("bankName") ?? ""),
    bankAccountHolder: String(formData.get("bankAccountHolder") ?? ""),
    bankClabe: String(formData.get("bankClabe") ?? ""),
    bankAccountNumber: String(formData.get("bankAccountNumber") ?? ""),
    depositPercent: formData.get("depositPercent") ?? 30,
    paymentInstructions: String(formData.get("paymentInstructions") ?? ""),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Revisa los campos marcados antes de guardar.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const previous = await getBusinessSettings();
    await saveBusinessSettings(parsed.data);
    await recordAuditLog({
      actorId: admin.id,
      action: "settings.updated",
      entity: "settings",
      entityId: "business",
      diff: { before: previous, after: parsed.data },
    });

    revalidatePath("/");
    revalidatePath("/admin/configuracion");
    revalidatePath("/ordenes", "layout");
    revalidatePath("/privacidad");
    revalidatePath("/terminos");

    return {
      status: "success",
      message: "Configuración del negocio actualizada correctamente.",
    };
  } catch (err) {
    logger.error("settings_update_failed", err, { adminId: admin.id });
    return {
      status: "error",
      message: "No se pudo guardar la configuración. Intenta nuevamente.",
    };
  }
}
