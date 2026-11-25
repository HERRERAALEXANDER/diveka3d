import { JetBrains_Mono, Oxanium, Plus_Jakarta_Sans } from "next/font/google";

/** Tipografías de la web pública: títulos, texto y datos. Solo se precargan las dos que se ven al abrir la página. */
// Oxanium: esquinas biseladas como las letras del logo, pensada como pieza fabricada.
const titulo = Oxanium({ subsets: ["latin"], variable: "--font-oxanium", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap", preload: false });

export const fuentesTienda = [titulo, jakarta, jetbrains].map((f) => f.variable).join(" ");
