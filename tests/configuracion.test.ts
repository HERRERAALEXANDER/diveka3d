import { beforeEach, describe, expect, it } from "vitest";
import { settingsInputSchema } from "@/lib/domain/validation";
import { getSettings, looksLikeVideo, newHeroVideoKey, updateSettings } from "@/lib/services/settings";
import { freshStore } from "./helpers/fixtures";

const ADMIN = "admin@diveka.test";
beforeEach(() => {
  freshStore();
});

describe("Configuración · envíos y video de portada", () => {
  it("el texto de envíos solo cuenta como confirmado si se marca la casilla", async () => {
    const parsed = settingsInputSchema.parse({ whatsapp_number: "0993459564", shipping_note: "Realizamos envíos a Quito y a todo el Ecuador" });
    expect(parsed.shipping_confirmed).toBe(false);
    await updateSettings(parsed, ADMIN);
    expect((await getSettings()).shipping_confirmed).toBe(false);
    const ok = settingsInputSchema.parse({ whatsapp_number: "0993459564", shipping_note: "Envíos a Quito", shipping_confirmed: "on" });
    expect(ok.shipping_confirmed).toBe(true);
  });

  it("el video de portada solo acepta MP4/WebM reales de hasta 20 MB", () => {
    expect(newHeroVideoKey("video/mp4", 5_000_000)).toMatch(/^brand\/video-[a-f0-9]{8}\.mp4$/);
    expect(() => newHeroVideoKey("image/png", 1000)).toThrow(/MP4/);
    expect(() => newHeroVideoKey("video/mp4", 30 * 1024 * 1024)).toThrow(/20 MB/);
    const mp4 = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);
    expect(looksLikeVideo(mp4)).toBe(true);
    expect(looksLikeVideo(new TextEncoder().encode("<script>alert(1)</script>"))).toBe(false);
  });
});
