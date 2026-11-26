import { describe, expect, it } from "vitest";
import { filtrarMovimientos, movimientosCsv, stockResultante, validarMovimiento, type MovRow } from "./movimientos";

const base = { codigo: 1, tipo: "Salida" as const, cantidad: "5", responsable: "Ana", orden_compra: "", stockActual: 10 };

describe("movimientos", () => {
  it("entrada suma y salida resta", () => {
    expect(stockResultante(10, "Entrada", 3)).toBe(13);
    expect(stockResultante(10, "Salida", 3)).toBe(7);
  });
  it("bloquea salidas mayores al stock", () => {
    expect(validarMovimiento({ ...base, cantidad: "11" }).some((e) => e.includes("Stock insuficiente"))).toBe(true);
    expect(validarMovimiento(base)).toEqual([]);
  });
  it("cantidad debe ser mayor que cero", () => {
    expect(validarMovimiento({ ...base, cantidad: "0" }).length).toBe(1);
    expect(validarMovimiento({ ...base, cantidad: "abc" }).length).toBe(1);
  });
  it("responsable obligatorio", () => {
    expect(validarMovimiento({ ...base, responsable: " " }).length).toBe(1);
  });
  it("orden de compra obligatoria solo en entradas", () => {
    expect(validarMovimiento({ ...base, tipo: "Entrada" }).length).toBe(1);
    expect(validarMovimiento({ ...base, tipo: "Entrada", orden_compra: "OC-1" })).toEqual([]);
  });
  const rows = [
    { id_movimiento: "a", fecha: "2026-11-01", tipo: "Entrada", codigo: 1, cantidad: 5, responsable: "Ana", orden_compra: "OC1", observaciones: null, id_tablero: null, productos: { descripcion: "Breaker", unidad: "und" }, tableros: null },
    { id_movimiento: "b", fecha: "2026-11-20", tipo: "Salida", codigo: 2, cantidad: 1, responsable: "Luis", orden_compra: null, observaciones: "x;y", id_tablero: null, productos: { descripcion: "Cable", unidad: "m" }, tableros: null },
  ] as MovRow[];
  it("filtros combinables", () => {
    expect(filtrarMovimientos(rows, { tipo: "Salida", desde: "", hasta: "", responsable: "", q: "" }).map((r) => r.id_movimiento)).toEqual(["b"]);
    expect(filtrarMovimientos(rows, { tipo: "todos", desde: "2026-11-10", hasta: "", responsable: "ana", q: "" })).toEqual([]);
    expect(filtrarMovimientos(rows, { tipo: "todos", desde: "", hasta: "", responsable: "", q: "breaker" }).length).toBe(1);
  });
  it("CSV escapa separadores", () => {
    expect(movimientosCsv(rows)).toContain('"x;y"');
  });
});
