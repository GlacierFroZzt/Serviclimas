import { BASE_CENTER, BRAND_CITY } from "@/core/config/constants";

export interface BusinessSettings {
  businessName: string;
  city: string;
  whatsappPhone: string;
  contactEmail: string;
  baseAddress: string;
  businessHours: string;
  instagramUrl: string;
  facebookUrl: string;
  baseLat: number;
  baseLng: number;
  freeRadiusKm: number;
  maxCoverageKm: number;
  extraKmRateMxn: number;
  b2bDiscountPercent: number;
  volumeDiscountMinQty: number;
  volumeDiscountPercent: number;
  bankName: string;
  bankAccountHolder: string;
  bankClabe: string;
  bankAccountNumber: string;
  depositPercent: number;
  paymentInstructions: string;
}

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  businessName: "SERVICLIMAS",
  city: BRAND_CITY,
  whatsappPhone: "528100000000",
  contactEmail: "contacto@serviclimas.mx",
  baseAddress: "Santiago, Nuevo León, México",
  businessHours: "Lunes a Sábado · 8:00 a 19:00 h",
  instagramUrl: "",
  facebookUrl: "",
  baseLat: BASE_CENTER.lat,
  baseLng: BASE_CENTER.lng,
  freeRadiusKm: 15,
  maxCoverageKm: 70,
  extraKmRateMxn: 25,
  b2bDiscountPercent: 5,
  volumeDiscountMinQty: 3,
  volumeDiscountPercent: 10,
  bankName: "",
  bankAccountHolder: "",
  bankClabe: "",
  bankAccountNumber: "",
  depositPercent: 30,
  paymentInstructions:
    "Usa tu número de folio como concepto de transferencia y sube tu comprobante para confirmar tu cita.",
};

export const BUSINESS_SETTINGS_KEY = "business";
