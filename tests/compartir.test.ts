import sharp from "sharp";
import { beforeEach, describe, expect, it } from "vitest";
import { GET as appIcon } from "@/app/app-icon/[size]/route";
import manifest from "@/app/manifest";
import { setLogo } from "@/lib/services/settings";
import { freshStore } from "./helpers/fixtures";

const logo = () =>
  sharp({ create: { width: 500, height: 500, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: { create: { width: 400, height: 240, channels: 4, background: "#c9a646" } }, top: 100, left: 50 }])
    .png()
    .toBuffer();

beforeEach(() => freshStore());

describe("Compartir y pantalla de inicio", () => {
  it("el ícono usa el logo oficial y tiene el tamaño pedido", async () => {
    await setLogo(await logo(), "admin@diveka.test");
    for (const size of [180, 192, 512]) {
      const r = await appIcon(new Request("http://x"), { params: Promise.resolve({ size: String(size) }) });
      expect(r.headers.get("content-type")).toBe("image/png");
      const meta = await sharp(Buffer.from(await r.arrayBuffer())).metadata();
      expect([meta.width, meta.height]).toEqual([size, size]);
    }
  });

  it("sin logo hay un ícono de respaldo y los tamaños raros no existen", async () => {
    const ok = await appIcon(new Request("http://x"), { params: Promise.resolve({ size: "192" }) });
    expect(ok.status).toBe(200);
    const bad = await appIcon(new Request("http://x"), { params: Promise.resolve({ size: "77" }) });
    expect(bad.status).toBe(404);
  });

  it("el manifiesto permite agregar la web a la pantalla de inicio", () => {
    const m = manifest();
    expect(m.short_name).toBe("DIVEKA 3D");
    expect(m.icons?.map((i) => i.sizes)).toContain("512x512");
  });
});
