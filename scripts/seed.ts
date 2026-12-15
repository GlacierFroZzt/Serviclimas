import { count } from "drizzle-orm";
import { closeDb, getDb } from "../src/core/db";
import { products } from "../src/modules/catalog/schema";
import { pricingRules, serviceTypes } from "../src/modules/pricing/schema";
import { reviews } from "../src/modules/reviews/schema";
import {
  BUSINESS_SETTINGS_KEY,
  DEFAULT_BUSINESS_SETTINGS,
} from "../src/modules/settings/defaults";
import { settings } from "../src/modules/settings/schema";

async function seed() {
  const db = getDb();

  console.log("1/5 Sembrando configuración del negocio...");
  await db
    .insert(settings)
    .values({
      key: BUSINESS_SETTINGS_KEY,
      value: DEFAULT_BUSINESS_SETTINGS,
    })
    .onConflictDoNothing({ target: settings.key });

  console.log("2/5 Sembrando tipos de servicio...");
  await db
    .insert(serviceTypes)
    .values([
      {
        slug: "instalacion-basica",
        name: "Instalación básica de minisplit",
        description:
          "Montaje de unidad interior y condensador, vacío del sistema, prueba de fugas y puesta en marcha.",
        basePriceMxn: "1200.00",
        estimatedMinutes: 150,
        isActive: true,
        sortOrder: 1,
      },
      {
        slug: "mantenimiento-preventivo",
        name: "Mantenimiento preventivo y limpieza",
        description:
          "Lavado a presión de serpentines, filtros, turbina, charola de desagüe y revisión de consumo eléctrico.",
        basePriceMxn: "650.00",
        estimatedMinutes: 90,
        isActive: true,
        sortOrder: 2,
      },
      {
        slug: "diagnostico-reparacion",
        name: "Diagnóstico técnico y revisión",
        description:
          "Evaluación en sitio de fallas de enfriamiento, fugas de agua, tarjeta o compresor.",
        basePriceMxn: "400.00",
        estimatedMinutes: 60,
        isActive: true,
        sortOrder: 3,
      },
      {
        slug: "recarga-gas",
        name: "Recarga de gas refrigerante",
        description:
          "Verificación de presiones, revisión de fugas visibles y reposición de gas R410A o R32 según equipo.",
        basePriceMxn: "950.00",
        estimatedMinutes: 75,
        isActive: true,
        sortOrder: 4,
      },
      {
        slug: "desinstalacion-reubicacion",
        name: "Desinstalación / reubicación",
        description:
          "Envasado seguro de refrigerante y retiro cuidadoso de evaporador y condensador listos para traslado.",
        basePriceMxn: "800.00",
        estimatedMinutes: 90,
        isActive: true,
        sortOrder: 5,
      },
    ])
    .onConflictDoNothing({ target: serviceTypes.slug });

  console.log("3/5 Sembrando reglas de precio...");
  await db
    .insert(pricingRules)
    .values([
      {
        category: "floor",
        code: "floor_planta_baja",
        label: "Planta baja",
        helperText: "Sin cargo adicional por altura.",
        amountMxn: "0.00",
        sortOrder: 1,
      },
      {
        category: "floor",
        code: "floor_segundo_piso",
        label: "Segundo piso (maniobra con escalera)",
        helperText: "Cargo estándar de maniobra en altura.",
        amountMxn: "250.00",
        sortOrder: 2,
      },
      {
        category: "floor",
        code: "floor_tercer_piso",
        label: "Tercer piso / azotea (requiere andamio)",
        helperText: "Incluye preparación especial de acceso.",
        amountMxn: "600.00",
        sortOrder: 3,
      },
      {
        category: "electrical",
        code: "elec_220v_listo",
        label: "Ya cuenta con pastilla y base a 220V",
        helperText: "Preparación eléctrica lista para conectar.",
        amountMxn: "0.00",
        sortOrder: 1,
      },
      {
        category: "electrical",
        code: "elec_cableado_centro",
        label: "Requiere cableado desde centro de carga",
        helperText: "Sujeto a metros de cable y pastilla térmica.",
        amountMxn: "450.00",
        sortOrder: 2,
      },
      {
        category: "electrical",
        code: "elec_solo_110v",
        label: "Solo cuenta con 110V (bajada completa)",
        helperText: "Requiere línea dedicada desde medidor/centro de carga.",
        amountMxn: "850.00",
        sortOrder: 3,
      },
      {
        category: "mount",
        code: "mount_piso_patio",
        label: "En piso de patio o pasillo libre",
        helperText: "Sin necesidad de ménsulas.",
        amountMxn: "0.00",
        sortOrder: 1,
      },
      {
        category: "mount",
        code: "mount_pared_mensulas",
        label: "Colgado en pared exterior (incluye ménsulas)",
        helperText: "Juego de ménsulas metálicas y taquetes expansivos.",
        amountMxn: "300.00",
        sortOrder: 2,
      },
      {
        category: "mount",
        code: "mount_techo_azotea",
        label: "En techo / azotea del domicilio",
        helperText: "Maniobra y fijación en losa superior.",
        amountMxn: "250.00",
        sortOrder: 3,
      },
      {
        category: "extra",
        code: "extra_tuberia_metro",
        label: "Metro adicional de tubería de cobre aislada",
        helperText: "Precio por metro adicional fuera del kit básico.",
        amountMxn: "420.00",
        sortOrder: 1,
      },
      {
        category: "extra",
        code: "extra_pastilla_termica",
        label: "Pastilla termomagnética y caja",
        helperText: "Protección eléctrica independiente (15A/20A/30A).",
        amountMxn: "380.00",
        sortOrder: 2,
      },
      {
        category: "extra",
        code: "extra_canaleta_metro",
        label: "Metro de canaleta decorativa PVC",
        helperText: "Protege y oculta la tubería exterior.",
        amountMxn: "180.00",
        sortOrder: 3,
      },
      {
        category: "extra",
        code: "extra_retiro_equipo",
        label: "Retiro de equipo anterior descompuesto",
        helperText: "Desmontaje antes de instalar el equipo nuevo.",
        amountMxn: "350.00",
        sortOrder: 4,
      },
    ])
    .onConflictDoNothing({ target: pricingRules.code });

  console.log("4/5 Sembrando catálogo inicial de equipos...");
  await db
    .insert(products)
    .values([
      {
        slug: "mirage-xlife-1ton",
        brand: "Mirage",
        name: "Mirage Xlife 1 Ton",
        tonnage: "1.0",
        btu: 12000,
        voltage: "110V",
        isInverter: false,
        mode: "solo_frio",
        badge: "¡Oferta!",
        description:
          "Solo frío, 110V. Ideal para recámaras chicas. Eficiencia estándar pensada para cuidar el consumo en el recibo de CFE.",
        priceMxn: "6199.00",
        compareAtPriceMxn: "7499.00",
        stock: 8,
        imageUrl: "/img/mirage-xlife-1ton.png",
        isFeatured: true,
        isActive: true,
        sortOrder: 1,
      },
      {
        slug: "magnum-inverter-1-5ton",
        brand: "Magnum",
        name: "Magnum Inverter 1.5 Ton",
        tonnage: "1.5",
        btu: 18000,
        voltage: "220V",
        isInverter: true,
        mode: "frio_calor",
        badge: "Ahorrador",
        description:
          "Frío/Calor, 220V. Perfecto para salas o áreas medianas. Tecnología inverter de última generación para un mayor ahorro de energía.",
        priceMxn: "9950.00",
        compareAtPriceMxn: "11899.00",
        stock: 6,
        imageUrl: "/img/magnum-inverter-1.5ton.jpg",
        isFeatured: true,
        isActive: true,
        sortOrder: 2,
      },
      {
        slug: "carrier-2ton",
        brand: "Carrier",
        name: "Carrier 2 Ton",
        tonnage: "2.0",
        btu: 24000,
        voltage: "220V",
        isInverter: false,
        mode: "solo_frio",
        badge: "Uso Rudo",
        description:
          "Solo frío, 220V. Alto flujo de aire con turbina optimizada, ideal para negocios o espacios amplios que necesitan enfriar rápido.",
        priceMxn: "13200.00",
        compareAtPriceMxn: "15400.00",
        stock: 5,
        imageUrl: "/img/carrier-2ton.jpg",
        isFeatured: true,
        isActive: true,
        sortOrder: 3,
      },
      {
        slug: "trane-inverter-1ton",
        brand: "Trane",
        name: "Trane Inverter 1 Ton",
        tonnage: "1.0",
        btu: 12000,
        voltage: "220V",
        isInverter: true,
        mode: "solo_frio",
        badge: "Premium",
        description:
          "Solo frío, 220V. Alta durabilidad con componentes de grado industrial y operación ultra silenciosa.",
        priceMxn: "8890.00",
        compareAtPriceMxn: "10999.00",
        stock: 4,
        imageUrl: "/img/trane-inverter.jpg",
        isFeatured: true,
        isActive: true,
        sortOrder: 4,
      },
    ])
    .onConflictDoNothing({ target: products.slug });

  console.log("5/5 Verificando reseñas iniciales...");
  const [existingReviews] = await db.select({ total: count() }).from(reviews);
  if (Number(existingReviews?.total ?? 0) === 0) {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    await db.insert(reviews).values([
      {
        authorName: "Juan Carlos M.",
        rating: 5,
        comment:
          "Instalaron mi minisplit de 1.5 toneladas muy rápido y quedó funcionando perfecto. Llegaron puntuales y muy atentos.",
        status: "approved",
        isVerified: true,
        createdAt: new Date(now - 2 * day),
      },
      {
        authorName: "Sergio R.",
        rating: 5,
        comment:
          "Muy profesionales. El equipo quedó súper silencioso y la instalación fue limpia, sin dejar polvo. Excelente precio.",
        status: "approved",
        isVerified: true,
        createdAt: new Date(now - 7 * day),
      },
      {
        authorName: "Luis Alberto G.",
        rating: 5,
        comment:
          "El cotizador en línea es muy práctico para marcar la ubicación. Vinieron al día siguiente a instalar el Mirage.",
        status: "approved",
        isVerified: true,
        createdAt: new Date(now - 18 * day),
      },
      {
        authorName: "Ramón A.",
        rating: 4,
        comment:
          "Buen trabajo, llegaron a la hora acordada y traían toda su herramienta. El aire enfría excelente.",
        status: "approved",
        isVerified: true,
        createdAt: new Date(now - 28 * day),
      },
      {
        authorName: "Sergio Verdugo",
        rating: 5,
        comment:
          "Excelente servicio, le dieron mantenimiento a tres minisplits que ya tiraban agua y quedaron como nuevos.",
        status: "approved",
        isVerified: true,
        createdAt: new Date(now - 35 * day),
      },
      {
        authorName: "María José L.",
        rating: 5,
        comment:
          "La cotización fue justa, clara desde el inicio y rápida. Muy recomendados en Santiago, N.L.",
        status: "approved",
        isVerified: true,
        createdAt: new Date(now - 50 * day),
      },
    ]);
  }

  console.log("Seed completado con éxito.");
}

seed()
  .catch((err) => {
    console.error("Error al ejecutar seed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
