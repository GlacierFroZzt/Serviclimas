import { describe, expect, it } from "vitest";
import {
  computeSlotAvailability,
  computeSlotCapacity,
  getWeekDatesIso,
} from "./availability";

describe("scheduling availability", () => {
  it("usa mínimo 1 cuadrilla base cuando no hay técnicos registrados", () => {
    expect(computeSlotCapacity(0)).toBe(1);
    expect(computeSlotCapacity(3)).toBe(3);
  });

  it("calcula lugares disponibles por bloque y marca domingo cerrado", () => {
    // 2026-12-19 = Saturday, 2026-12-20 = Sunday
    const days = computeSlotAvailability({
      dates: ["2026-12-19", "2026-12-20"],
      bookings: [
        { date: "2026-12-19", slot: "manana" },
        { date: "2026-12-19", slot: "manana" },
        { date: "2026-12-19", slot: "tarde" },
      ],
      capacityPerSlot: 2,
    });

    expect(days[0]?.manana).toEqual({
      booked: 2,
      capacity: 2,
      remaining: 0,
      available: false,
    });
    expect(days[0]?.tarde).toEqual({
      booked: 1,
      capacity: 2,
      remaining: 1,
      available: true,
    });
    expect(days[1]?.isSunday).toBe(true);
    expect(days[1]?.manana.available).toBe(false);
    expect(days[1]?.tarde.available).toBe(false);
  });

  it("devuelve 7 días de lunes a domingo para cualquier fecha ancla", () => {
    // 2026-12-16 is Wednesday
    const week = getWeekDatesIso("2026-12-16");
    expect(week).toHaveLength(7);
    expect(week[0]).toBe("2026-12-14");
    expect(week[6]).toBe("2026-12-20");
  });
});
