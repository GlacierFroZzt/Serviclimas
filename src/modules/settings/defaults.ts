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
}

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  businessName: "SERVICLIMAS",
  city: "Culiacán, Sinaloa",
  whatsappPhone: "526670000000",
  contactEmail: "contacto@serviclimas.mx",
  baseAddress: "Culiacán Rosales, Sinaloa, México",
  businessHours: "Lunes a Sábado · 8:00 a 19:00 h",
  instagramUrl: "",
  facebookUrl: "",
  baseLat: 24.8053,
  baseLng: -107.3944,
  freeRadiusKm: 12,
  maxCoverageKm: 40,
  extraKmRateMxn: 25,
  b2bDiscountPercent: 5,
  volumeDiscountMinQty: 3,
  volumeDiscountPercent: 10,
};

export const BUSINESS_SETTINGS_KEY = "business";
