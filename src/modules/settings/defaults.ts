export interface BusinessSettings {
  businessName: string;
  city: string;
  whatsappPhone: string;
  contactEmail: string;
  baseAddress: string;
  businessHours: string;
  instagramUrl: string;
  facebookUrl: string;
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
};

export const BUSINESS_SETTINGS_KEY = "business";
