export type SunExposure = "baja" | "media" | "alta";
export type RoofType = "intermedio" | "techo_aislado" | "techo_directo";

export interface BtuInput {
  lengthM: number;
  widthM: number;
  heightM: number;
  people: number;
  appliances: number;
  sunExposure: SunExposure;
  roofType: RoofType;
  isKitchen: boolean;
}

export interface BtuResult {
  areaM2: number;
  estimatedBtu: number;
  recommendedTonnage: number;
  recommendedBtu: number;
  notes: string[];
}

// Clima cálido extremo de Nuevo León (veranos >40 °C en Santiago, AMM y Región Citrícola).
const BASE_BTU_PER_M2_NL = 750;
const STANDARD_HEIGHT_M = 2.7;

const SUN_MULTIPLIER: Record<SunExposure, number> = {
  baja: 0.95,
  media: 1.0,
  alta: 1.15,
};

const ROOF_MULTIPLIER: Record<RoofType, number> = {
  intermedio: 1.0,
  techo_aislado: 1.05,
  techo_directo: 1.15,
};

const STANDARD_TONNAGES = [
  { tonnage: 1.0, btu: 12000 },
  { tonnage: 1.5, btu: 18000 },
  { tonnage: 2.0, btu: 24000 },
  { tonnage: 3.0, btu: 36000 },
] as const;

export function calculateNuevoLeonBtu(input: BtuInput): BtuResult {
  const length = Math.max(1, Math.min(30, input.lengthM));
  const width = Math.max(1, Math.min(30, input.widthM));
  const height = Math.max(2, Math.min(8, input.heightM));
  const people = Math.max(1, Math.min(40, Math.floor(input.people)));
  const appliances = Math.max(0, Math.min(20, Math.floor(input.appliances)));

  const areaM2 = Math.round(length * width * 10) / 10;
  const heightFactor = height > STANDARD_HEIGHT_M ? height / STANDARD_HEIGHT_M : 1;

  let btu = areaM2 * BASE_BTU_PER_M2_NL * heightFactor;
  btu *= SUN_MULTIPLIER[input.sunExposure];
  btu *= ROOF_MULTIPLIER[input.roofType];

  // Primeras 2 personas incluidas en la carga base; adicionales +600 BTU c/u.
  if (people > 2) {
    btu += (people - 2) * 600;
  }
  btu += appliances * 450;
  if (input.isKitchen) {
    btu += 4000;
  }

  const estimatedBtu = Math.ceil(btu / 100) * 100;
  const matched =
    STANDARD_TONNAGES.find((t) => estimatedBtu <= t.btu * 1.05) ??
    STANDARD_TONNAGES[STANDARD_TONNAGES.length - 1];

  const notes: string[] = [];
  if (input.roofType === "techo_directo") {
    notes.push("Se agregó +15% por recibir sol directo en losa/techo sin aislamiento.");
  }
  if (input.sunExposure === "alta") {
    notes.push("Se agregó +15% por alta exposición solar o ventanales orientados al poniente.");
  }
  if (height > STANDARD_HEIGHT_M) {
    notes.push(`Se ajustó por altura de techo superior a ${STANDARD_HEIGHT_M} m.`);
  }
  if (estimatedBtu > 36000) {
    notes.push(
      "El espacio supera 3 toneladas: conviene combinar dos minisplits para distribuir mejor el aire."
    );
  }
  if (matched.tonnage >= 1.5) {
    notes.push("Los equipos de 1.5 Ton en adelante normalmente requieren preparación eléctrica a 220V.");
  }

  return {
    areaM2,
    estimatedBtu,
    recommendedTonnage: matched.tonnage,
    recommendedBtu: matched.btu,
    notes,
  };
}
