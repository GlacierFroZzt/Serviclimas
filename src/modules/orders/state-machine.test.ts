import { describe, expect, it } from "vitest";
import {
  canClientCancelOrder,
  canTransitionOrderStatus,
} from "./state-machine";

describe("order state machine", () => {
  it("permite transiciones válidas del ciclo operativo", () => {
    expect(canTransitionOrderStatus("pendiente", "cotizado")).toBe(true);
    expect(canTransitionOrderStatus("cotizado", "agendado")).toBe(true);
    expect(canTransitionOrderStatus("agendado", "en_camino")).toBe(true);
    expect(canTransitionOrderStatus("en_camino", "en_proceso")).toBe(true);
    expect(canTransitionOrderStatus("en_proceso", "completado")).toBe(true);
  });

  it("bloquea retrocesos o modificaciones desde estados terminales", () => {
    expect(canTransitionOrderStatus("completado", "pendiente")).toBe(false);
    expect(canTransitionOrderStatus("cancelado", "cotizado")).toBe(false);
    expect(canTransitionOrderStatus("completado", "cancelado")).toBe(false);
    expect(canTransitionOrderStatus("pendiente", "completado")).toBe(false);
  });

  it("permite al cliente cancelar solo en pendiente o cotizado", () => {
    expect(canClientCancelOrder("pendiente")).toBe(true);
    expect(canClientCancelOrder("cotizado")).toBe(true);
    expect(canClientCancelOrder("agendado")).toBe(false);
    expect(canClientCancelOrder("en_camino")).toBe(false);
    expect(canClientCancelOrder("completado")).toBe(false);
    expect(canClientCancelOrder("cancelado")).toBe(false);
  });
});
