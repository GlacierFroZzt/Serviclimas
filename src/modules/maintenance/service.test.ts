import { describe, expect, it } from "vitest";
import { addMonthsIso } from "@/core/utils/format";
import { classifyUnitHealth } from "./service";

describe("maintenance unit health & date helpers", () => {
  it("suma meses respetando fin de mes", () => {
    expect(addMonthsIso("2026-08-31", 6)).toBe("2027-02-28");
    expect(addMonthsIso("2026-01-15", 12)).toBe("2027-01-15");
  });

  it("clasifica al_dia, proximo (<= 15 días) y vencido", () => {
    expect(classifyUnitHealth("2026-07-10", "2026-06-01")).toBe("al_dia");
    expect(classifyUnitHealth("2026-06-15", "2026-06-01")).toBe("proximo");
    expect(classifyUnitHealth("2026-05-31", "2026-06-01")).toBe("vencido");
  });
});
