import { describe, it, expect } from "vitest";
import { connectionError, DEFAULT_SCOPES, isSameOrigin, readScopes, SCOPES } from "./connections";

const form = (...scopes: string[]) => {
  const fd = new FormData();
  scopes.forEach((s) => fd.append("scopes", s));
  return fd;
};

describe("readScopes", () => {
  it("acepta combinaciones coherentes", () => {
    expect(readScopes(form("pedidos:estado", "pedidos:leer"))).toEqual(["pedidos:leer", "pedidos:estado"]);
    expect(readScopes(form("borradores:leer", "articulos:leer"))).toHaveLength(2);
    expect(readScopes(form(...SCOPES.map((s) => s.value)))).toHaveLength(7);
  });
  it.each([[[]], [["pedidos:contacto"]], [["pedidos:alertas", "catalogo:leer"]], [["borradores:leer", "pedidos:leer"]], [["catalogo:leer", "todo"]]])(
    "rechaza %j", (scopes) => { expect(() => readScopes(form(...scopes))).toThrow("invalid_scopes"); });
  it("lo sensible nunca viene marcado", () => {
    for (const s of SCOPES.filter((x) => x.value.startsWith("pedidos:") || x.value === "borradores:leer")) {
      expect(DEFAULT_SCOPES).not.toContain(s.value);
    }
  });
});

describe("isSameOrigin", () => {
  const req = (headers: Record<string, string>) => new Request("http://interno/connections", { method: "POST", headers });
  const cms = "https://cms.example";
  it("acepta el propio CMS", () => {
    expect(isSameOrigin(req({ "sec-fetch-site": "same-origin" }), undefined)).toBe(true);
    expect(isSameOrigin(req({ origin: cms }), cms + "/")).toBe(true);
  });
  it("rechaza otro sitio, otro subdominio o un envío sin señales", () => {
    expect(isSameOrigin(req({ "sec-fetch-site": "cross-site", origin: cms }), cms)).toBe(false);
    expect(isSameOrigin(req({ "sec-fetch-site": "same-site" }), cms)).toBe(false);
    expect(isSameOrigin(req({ origin: "https://malo.example" }), cms)).toBe(false);
    expect(isSameOrigin(req({}), cms)).toBe(false);
    expect(isSameOrigin(req({ origin: "null" }), undefined)).toBe(false);
  });
});

it("connectionError traduce solo códigos propios", () => {
  expect(connectionError({ message: "owner_only" })).toMatch(/owner/);
  expect(connectionError(new Error("toString"))).toBeNull();
  expect(connectionError(null)).toBeNull();
});
