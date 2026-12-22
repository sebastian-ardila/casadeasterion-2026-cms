// Permisos de las conexiones MCP. La lista que manda es mcp.valid_scopes() en
// la base (repo casadeasterion-2026, migración 0050); aquí van sus textos.

export type Scope =
  | "catalogo:leer"
  | "articulos:leer"
  | "borradores:leer"
  | "pedidos:leer"
  | "pedidos:contacto"
  | "pedidos:estado"
  | "pedidos:alertas";

type ScopeInfo = {
  value: Scope;
  label: string;
  hint: string;
  /** Hace falta al menos uno de estos. */
  needs?: Scope[];
  /** Se avisa en pantalla: datos personales o cambios reales. */
  sensitive?: boolean;
};

export const SCOPES: ScopeInfo[] = [
  { value: "catalogo:leer", label: "Ver el catálogo", hint: "Libros publicados, precios, autores y colecciones." },
  { value: "articulos:leer", label: "Ver los artículos", hint: "Publicaciones del sitio, con su texto." },
  { value: "borradores:leer", label: "Ver borradores", hint: "Libros y artículos sin publicar. Requiere ver el catálogo o los artículos.", needs: ["catalogo:leer", "articulos:leer"] },
  { value: "pedidos:leer", label: "Ver pedidos", hint: "Libros, totales, estado y nombre de pila. Sin datos de contacto." },
  { value: "pedidos:alertas", label: "Recibir alertas de pedidos nuevos", hint: "La otra aplicación tiene que saber consultarlas. Requiere ver pedidos.", needs: ["pedidos:leer"] },
  { value: "pedidos:contacto", label: "Ver datos de contacto de clientes", hint: "Nombre completo, email, teléfono y notas. Requiere ver pedidos.", needs: ["pedidos:leer"], sensitive: true },
  { value: "pedidos:estado", label: "Cambiar el estado de los pedidos", hint: "Modifica pedidos reales. Requiere ver pedidos.", needs: ["pedidos:leer"], sensitive: true },
];

/** Lo que se marca al crear una conexión: solo lo que ya es público. */
export const DEFAULT_SCOPES: Scope[] = ["catalogo:leer", "articulos:leer"];

export const scopeLabel = (s: string) => SCOPES.find((x) => x.value === s)?.label ?? s;

/** Lee los permisos del formulario. Falla en vez de corregir en silencio. */
export function readScopes(fd: FormData): Scope[] {
  const sent = new Set(fd.getAll("scopes"));
  const scopes = SCOPES.filter((s) => sent.has(s.value));
  const known = new Set(scopes.map((s) => s.value));
  const orphan = scopes.some((s) => s.needs && !s.needs.some((n) => known.has(n)));
  if (scopes.length === 0 || scopes.length !== sent.size || orphan) throw new Error("invalid_scopes");
  return scopes.map((s) => s.value);
}

/** ¿El envío salió de esta misma página? `checkOrigin` de Astro está apagado
 *  en este proyecto, y aquí un envío forjado podría crear una clave. */
export function isSameOrigin(request: Request, cmsUrl: string | undefined): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = request.headers.get("origin");
  if (!origin || !cmsUrl) return false;
  try {
    return origin === new URL(cmsUrl).origin;
  } catch {
    return false;
  }
}

const ERRORS: Record<string, string> = {
  owner_only: "Solo el owner puede gestionar conexiones.",
  invalid_name: "Escribe un nombre de hasta 60 caracteres.",
  invalid_scopes: "Revisa los permisos: marca al menos uno, y los que cada uno requiere.",
  too_many_connections: "Hay 20 conexiones activas, el máximo. Revoca una que ya no uses.",
  rotation_pending: "La clave ya se cambió en las últimas 24 horas y la anterior sigue activa. Para cambiarla otra vez, marca «Cortar la clave actual de inmediato».",
  not_found: "Esa conexión ya no existe o está revocada.",
};

/** Mensaje para un código de la base, o null si no es uno de los nuestros. */
export function connectionError(err: unknown): string | null {
  const msg = err && typeof err === "object" ? (err as { message?: unknown }).message : null;
  return typeof msg === "string" && Object.hasOwn(ERRORS, msg) ? ERRORS[msg] : null;
}

export const OUTCOME_LABEL: Record<string, string> = {
  ok: "Correcta",
  denied: "Sin permiso",
  invalid: "Datos no válidos",
  not_found: "Sin resultado",
  rate_limited: "Límite superado",
  error: "Error",
};
