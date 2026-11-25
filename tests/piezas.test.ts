import { describe, expect, it } from "vitest";
import { dibujar, formaDe } from "@/lib/piezas";

describe("Piezas de las categorías", () => {
  it("cada categoría recibe una forma relacionada, con o sin tildes", () => {
    const casos = { Hogar: "casa", NAVIDAD: "arbol", "Decoración navideña": "arbol", Oficina: "portalapices", "Modelos a escala": "torre", Llaveros: "llavero", "Mascotas y perritos": "mascota", Medallería: "trofeo", "Porta medallas": "trofeo", Fútbol: "pelota", "San Valentín": "corazon", Halloween: "calabaza", "Juguetes para niños": "robot", "Soportes para celular": "soporte", "Repuestos mecánicos": "engranaje", "Macetas y jardín": "planta", "Cocina y café": "taza", Lámparas: "lampara", Joyería: "joya", Autos: "auto", "Figuras de anime": "peon", "Útiles escolares": "lapiz", Religión: "cruz", Cumpleaños: "pastel", "Tradición ecuatoriana": "monumento", Regalos: "regalo" };
    for (const [nombre, forma] of Object.entries(casos)) expect(formaDe(nombre), nombre).toBe(forma);
  });

  it("un nombre desconocido siempre recibe la misma forma abstracta", () => {
    const abstractas = ["gema", "helice", "florero", "estrella", "panal"];
    for (const n of ["Zzz", "Varios", "Otra cosa", "Ñandú", "123"]) {
      expect(abstractas).toContain(formaDe(n));
      expect(formaDe(n)).toBe(formaDe(n));
    }
  });

  it("todo dibujo es válido y cabe en su lienzo", () => {
    const nombres = ["Hogar", "Navidad", "Oficina", "Modelos", "Llaveros", "Mascotas", "Trofeos", "Deporte", "Amor", "Halloween", "Juguetes", "Celular", "Repuestos", "Plantas", "Tazas", "Lámparas", "Joyas", "Autos", "Figuras", "Escolar", "Cruz", "Fiestas", "Ecuador", "Regalos", "Zzz", "Varios", "Otra cosa", "a", "b", "c", "d", "e"];
    for (const n of nombres) {
      const capas = dibujar(n);
      expect(capas.length, n).toBeGreaterThan(15);
      for (const c of capas) {
        expect(c.d, n).not.toMatch(/NaN|Infinity/);
        for (const [, x, y] of c.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)) {
          expect(Number(x), n).toBeGreaterThanOrEqual(0);
          expect(Number(x), n).toBeLessThanOrEqual(220);
          expect(Number(y), n).toBeGreaterThanOrEqual(0);
          expect(Number(y), n).toBeLessThanOrEqual(210);
        }
      }
    }
  });
});
