import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const archivos = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? archivos(join(d, e.name)) : [join(d, e.name)]));

describe("Panel privado", () => {
  it("cada página verifica al administrador antes de leer datos (el layout no basta)", () => {
    const paginas = archivos("src/app/admin/(panel)").filter((f) => f.endsWith("page.tsx"));
    expect(paginas.length).toBeGreaterThan(10);
    for (const f of paginas) {
      const cuerpo = readFileSync(f, "utf8").split("export default async function")[1];
      const primera = cuerpo?.split("{\n").concat(cuerpo.split("{\r\n")).find((t) => t.trimStart().startsWith("await requireAdmin()"));
      expect(primera, f).toBeDefined();
    }
  });

  it("cada acción y ruta privada también", () => {
    for (const f of [...archivos("src/app/admin/(panel)"), ...archivos("src/app/api/admin")].filter((x) => /(actions|route)\.ts$/.test(x))) {
      expect(readFileSync(f, "utf8"), f).toMatch(/requireAdmin\(|getAdmin\(/);
    }
  });

  it("el paquete del servidor no lleva datos privados", () => {
    const config = readFileSync("next.config.ts", "utf8");
    for (const x of [".data/**", ".env*", "docs/**"]) expect(config).toContain(x);
  });
});
