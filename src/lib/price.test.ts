import { describe, it, expect } from "vitest";
import { parsePriceCOP, priceFromForm, formatPriceCOP, priceInputValue } from "./price";

describe("parsePriceCOP", () => {
  it.each([
    ["50000", 50000],
    ["50.000", 50000],
    ["$ 50.000", 50000],
    ["$50.000", 50000],
    ["$ 50.000", 50000],
    ["50 000", 50000],
    ["50,000", 50000],
    ["$ 50.000,00", 50000],
    ["1.250.000", 1250000],
  ])("«%s» → %d", (raw, expected) => {
    expect(parsePriceCOP(raw)).toEqual({ ok: true, value: expected });
  });

  it("vacío o null → sin precio", () => {
    expect(parsePriceCOP("")).toEqual({ ok: true, value: null });
    expect(parsePriceCOP("   ")).toEqual({ ok: true, value: null });
    expect(parsePriceCOP(null)).toEqual({ ok: true, value: null });
  });

  it("«50.000» NUNCA queda en 50 (el bug del pedido 2a7a65ce)", () => {
    const r = parsePriceCOP("50.000");
    expect(r.ok && r.value).toBe(50000);
    expect(Number("50.000")).toBe(50); // por qué Number() no sirve
  });

  it.each(["0", "-50000", "50", "999", "50.5", "50,5", "abc", "5.0000"])("rechaza «%s»", (raw) => {
    expect(parsePriceCOP(raw).ok).toBe(false);
  });
});

describe("priceFromForm", () => {
  it("lee el campo y lanza error legible", () => {
    const fd = new FormData();
    fd.set("price_amount", "$ 50.000");
    expect(priceFromForm(fd, "price_amount")).toBe(50000);
    fd.set("price_amount", "50");
    expect(() => priceFromForm(fd, "price_amount")).toThrow(/menor a 1000/);
  });
});

describe("formato", () => {
  it("formatPriceCOP usa punto de miles y sin decimales", () => {
    expect(formatPriceCOP(50000).replace(/\s/g, " ")).toBe("$ 50.000");
    expect(formatPriceCOP("50000.00").replace(/\s/g, " ")).toBe("$ 50.000");
  });
  it("priceInputValue quita los decimales de Postgres", () => {
    expect(priceInputValue("50000.00")).toBe("50000");
    expect(priceInputValue(null)).toBe("");
  });
  it("ida y vuelta: formato → parse → mismo entero", () => {
    const r = parsePriceCOP(formatPriceCOP(50000));
    expect(r).toEqual({ ok: true, value: 50000 });
  });
});
