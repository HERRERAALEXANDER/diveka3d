import { describe, expect, it } from "vitest";
import { normalizePhone } from "@/lib/domain/validation";
import { displayPhone, productWhatsappMessage, whatsappLink } from "@/lib/links";
import { DEFAULT_SETTINGS } from "@/lib/services/settings";

describe("14. Los enlaces configurados son correctos", () => {
  it("WhatsApp apunta al 0993459564 (formato internacional 593993459564)", () => {
    expect(DEFAULT_SETTINGS.whatsapp_number).toBe("593993459564");
    expect(whatsappLink(DEFAULT_SETTINGS.whatsapp_number)).toBe("https://wa.me/593993459564");
    expect(displayPhone("593993459564")).toBe("0993 459 564");
    expect(normalizePhone("0993459564")).toBe("+593993459564");
  });

  it("el mensaje prellenado incluye el producto consultado", () => {
    const url = whatsappLink("593993459564", productWhatsappMessage("Llavero dragón"));
    expect(url.startsWith("https://wa.me/593993459564?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1])).toContain('"Llavero dragón"');
  });

  it("Instagram es el oficial y TikTok queda vacío hasta confirmarlo", () => {
    expect(DEFAULT_SETTINGS.instagram_url).toBe("https://www.instagram.com/diveka3d/");
    expect(DEFAULT_SETTINGS.tiktok_url).toBeNull();
  });

  it("nombre y eslogan exactos", () => {
    expect(DEFAULT_SETTINGS.business_name).toBe("DIVEKA Impresiones 3D");
    expect(DEFAULT_SETTINGS.slogan).toBe("Tus ideas, toman forma");
  });

  it("acepta formatos de teléfono comunes y rechaza los inválidos", () => {
    expect(normalizePhone("099 123 4567")).toBe("+593991234567");
    expect(normalizePhone("+593 99 123 4567")).toBe("+593991234567");
    expect(normalizePhone("022345678")).toBe("+59322345678");
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("abc")).toBeNull();
  });
});
