import { existsSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import { logoPng } from "@/lib/marca";

describe("Logo, ícono y pantalla de inicio", () => {
  it("cada ícono del manifiesto existe y mide lo que dice", async () => {
    const m = manifest();
    expect(m.short_name).toBe("DIVEKA 3D");
    const iconos = [...m.icons!.map((i) => [i.src, Number(i.sizes!.split("x")[0])] as const), ["/icono-180.png", 180] as const];
    for (const [src, lado] of iconos) {
      expect(existsSync(`public${src}`), src).toBe(true);
      const { width, height } = await sharp(`public${src}`).metadata();
      expect([width, height], src).toEqual([lado, lado]);
    }
  });

  it("el logo tiene fondo transparente: se puede poner sobre cualquier color", async () => {
    for (const v of ["horizontal", "completo"] as const) {
      const { data, info } = await sharp(await logoPng(v)).raw().toBuffer({ resolveWithObject: true });
      expect(info.channels).toBe(4);
      const esquinas = [0, info.width - 1, (info.height - 1) * info.width, info.height * info.width - 1];
      expect(Math.max(...esquinas.map((i) => data[i * 4 + 3])), v).toBeLessThan(20);
    }
  });
});
