import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8");
const token = (n: string) => {
  const hex = css.match(new RegExp(`--${n}: (#[0-9a-f]{6});`))?.[1];
  if (!hex) throw new Error(`Falta el token --${n}`);
  return hex;
};
const luz = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe("Contraste de la tienda (WCAG AA)", () => {
  it("todo texto del sistema se lee sobre cualquier fondo oscuro", () => {
    for (const texto of ["text-primary", "text-muted", "accent-gold", "accent-gold-soft"])
      for (const fondo of ["bg-page", "bg-surface", "bg-surface-raised"]) expect(contraste(token(texto), token(fondo)), `${texto} / ${fondo}`).toBeGreaterThanOrEqual(4.5);
  });

  it("el texto oscuro se lee sobre oro, incluso en la parte más oscura del metal", () => {
    expect(contraste(token("text-on-gold"), token("accent-gold"))).toBeGreaterThanOrEqual(4.5);
    for (const parada of css.match(/--oro: ([^;]+);/)![1].match(/#[0-9a-f]{6}/g)!) expect(contraste(token("text-on-gold"), parada)).toBeGreaterThanOrEqual(4.5);
  });

  it("ningún componente público usa texto negro o gris oscuro", () => {
    const tsx = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? tsx(join(d, e.name)) : e.name.endsWith(".tsx") ? [join(d, e.name)] : []));
    const oscuro = /text-(?:black|ink|charcoal|surface(?:-2)?|line|gold-deep|(?:gray|zinc|neutral|slate|stone)-[5-9]\d*)\b/;
    for (const f of [...tsx("src/app/(public)"), ...tsx("src/components/public"), "src/app/not-found.tsx", "src/app/error.tsx", "src/components/Photo.tsx"]) {
      const txt = readFileSync(f, "utf8");
      expect(txt.match(oscuro)?.[0], f).toBeUndefined();
      for (const [, hex] of txt.matchAll(/text-\[(#[0-9a-fA-F]{6})\]/g)) expect(contraste(hex, token("bg-surface-raised")), `${f} ${hex}`).toBeGreaterThanOrEqual(4.5);
      // --text-on-gold solo junto a un fondo dorado.
      for (const linea of txt.split("\n").filter((l) => l.includes("--text-on-gold"))) expect(linea, f).toContain("bg-gold");
    }
  });
});
