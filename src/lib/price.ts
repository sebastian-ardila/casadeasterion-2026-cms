/**
 * Precios en COP: siempre enteros. El formato con puntos de miles
 * («$ 50.000») es solo para mostrar.
 *
 * Antes el campo «Precio» era <input type="number"> y se leía con
 * Number(): si alguien escribía «50.000» el navegador lo tomaba como
 * el decimal 50.000 y se guardaba 50. Este parser lee el texto como
 * lo escribe una persona en Colombia y rechaza lo que no sea un
 * entero razonable.
 */

/** Precio mínimo aceptado para un libro en COP. Por debajo de esto es casi seguro un error de tipeo. */
export const MIN_PRICE_COP = 1000;

export type PriceParse =
  | { ok: true; value: number | null }
  | { ok: false; error: string };

/**
 * Lee un precio en COP escrito a mano.
 * Acepta: «50000», «50.000», «$ 50.000», «50 000», «50,000», «$50.000,00».
 * Devuelve null si está vacío (libro sin precio = «Consultar precio»).
 */
export function parsePriceCOP(raw: string | null | undefined): PriceParse {
  if (raw == null) return { ok: true, value: null };
  let s = String(raw)
    .replace(/[\s  ]/g, "")
    .replace(/^\$|^COP|COP$/gi, "")
    .replace(/^\$/, "");
  if (s === "") return { ok: true, value: null };
  if (s.startsWith("-")) return { ok: false, error: "El precio no puede ser negativo." };

  // Centavos explícitos en cero («50.000,00» o «50,000.00»): se quitan.
  s = s.replace(/[.,]00$/, "");

  let digits: string;
  if (/^\d+$/.test(s)) {
    digits = s;
  } else if (/^\d{1,3}([.,]\d{3})+$/.test(s)) {
    // Separador de miles (punto o coma) en grupos de 3.
    digits = s.replace(/[.,]/g, "");
  } else {
    return {
      ok: false,
      error: `Precio no válido: «${raw}». Escríbelo en pesos sin centavos, por ejemplo 50000 o 50.000.`,
    };
  }

  const value = Number(digits);
  if (!Number.isSafeInteger(value)) {
    return { ok: false, error: `Precio no válido: «${raw}».` };
  }
  if (value === 0) return { ok: false, error: "El precio no puede ser 0. Déjalo vacío para «Consultar precio»." };
  if (value < MIN_PRICE_COP) {
    return {
      ok: false,
      error: `El precio ${value} es menor a ${MIN_PRICE_COP} COP. ¿Querías escribir ${value * 1000}?`,
    };
  }
  return { ok: true, value };
}

/** Lee el campo de precio de un FormData o lanza un Error con mensaje para el editor. */
export function priceFromForm(fd: FormData, key: string): number | null {
  const v = fd.get(key);
  const r = parsePriceCOP(typeof v === "string" ? v : null);
  if (!r.ok) throw new Error(r.error);
  return r.value;
}

/** «$ 50.000» para mostrar. */
export function formatPriceCOP(amount: number | string | null | undefined): string {
  if (amount == null || amount === "") return "";
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

/** Valor inicial del input: entero sin decimales («50000.00» de Postgres → «50000»). */
export function priceInputValue(amount: number | string | null | undefined): string {
  if (amount == null || amount === "") return "";
  const n = Number(amount);
  return Number.isFinite(n) ? String(Math.round(n)) : "";
}
