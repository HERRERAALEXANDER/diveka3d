/**
 * Datos legales de la web. Los campos vacíos son obligatorios por ley y solo el propietario puede darlos:
 * mientras falten, las páginas legales muestran el aviso de borrador.
 */
export const RESPONSABLE = {
  nombre: "Kevin Chanatasig",
  /** Domicilio legal (art. 12, numeral 8 de la LOPDP). */
  domicilio: "Nariz del Diablo E6-267, Quito, Ecuador",
  /** Correo para ejercer derechos (art. 12, numeral 8 de la LOPDP). */
  correo: "abgkevinandres@gmail.com",
};

/** Crédito de quien hizo la web (pie de página). */
export const CREADOR_WEB = "vachanatasig@gmail.com";

/** Versión vigente de cada documento. Si cambia un texto, se cambia su fecha: el registro guarda cuál aceptó cada persona. */
export const VERSION = { terminos: "2026-11-25", privacidad: "2026-11-25", cookies: "2026-11-25", reembolsos: "2026-11-25" } as const;

export type Documento = "terminos" | "privacidad";
type Parte = string | { texto: string; href: string };

/** Texto EXACTO de cada casilla: se muestra en el formulario y se guarda en el registro. */
export const CASILLAS: Record<Documento, Parte[]> = {
  terminos: [
    "He leído y acepto los ",
    { texto: "Términos y condiciones", href: "/terminos" },
    ", incluida la ",
    { texto: "Política de reembolsos", href: "/reembolsos" },
    ".",
  ],
  privacidad: [
    "He leído y acepto la ",
    { texto: "Política de privacidad", href: "/privacidad" },
    ": DIVEKA usará mis datos solo para responder esta solicitud y preparar mi cotización, y los guardará en servidores de Estados Unidos. Puedo retirar este permiso cuando quiera.",
  ],
};

export const textoCasilla = (d: Documento) => CASILLAS[d].map((p) => (typeof p === "string" ? p : p.texto)).join("");

export const faltantesLegales = () =>
  (
    [
      [RESPONSABLE.domicilio, "domicilio legal"],
      [RESPONSABLE.correo, "correo para ejercer derechos"],
    ] as const
  )
    .filter(([v]) => !v)
    .map(([, n]) => n);
