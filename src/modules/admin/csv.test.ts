import { describe, expect, it } from "vitest";
import { buildCsvDocument, escapeCsvCell } from "./csv";

describe("CSV export helpers", () => {
  it("escapa comas, comillas y neutraliza fórmulas de Excel", () => {
    expect(escapeCsvCell('Calle "A", Col. Centro')).toBe('"Calle ""A"", Col. Centro"');
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(escapeCsvCell("+528112345678")).toBe("'+528112345678");
    expect(escapeCsvCell(null)).toBe("");
  });

  it("incluye BOM UTF-8 y CRLF", () => {
    const csv = buildCsvDocument(["Folio", "Cliente"], [["SC-2026-0001", "José"]]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Folio,Cliente\r\nSC-2026-0001,José\r\n");
  });
});
