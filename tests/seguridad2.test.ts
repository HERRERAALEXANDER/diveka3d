import { beforeEach, describe, expect, it } from "vitest";
import { productInputSchema } from "@/lib/domain/validation";
import { createProduct } from "@/lib/services/catalog";
import { track } from "@/lib/services/metrics";
import { cleanStudioUrl, getSettings, saveStudioLinks, STUDIO_TOOLS } from "@/lib/services/settings";
import { getStore } from "@/lib/store";
import { freshStore } from "./helpers/fixtures";

beforeEach(() => freshStore());

describe("Enlaces de DIVEKA Studio", () => {
  it("hay exactamente las 5 herramientas pedidas", () => {
    expect(STUDIO_TOOLS.map((t) => t.name)).toEqual([
      "DIVEKA | Instagram Studio",
      "DIVEKA | Facebook & Marketplace",
      "DIVEKA | TikTok & Flow Studio",
      "DIVEKA | Stories Studio",
      "DIVEKA | Campaign Lab",
    ]);
  });

  it("solo acepta direcciones https públicas (bloquea javascript:, http, archivos y direcciones internas)", () => {
    expect(cleanStudioUrl("https://gemini.google.com/gem/abc")).toBe("https://gemini.google.com/gem/abc");
    expect(cleanStudioUrl("")).toBe("");
    for (const bad of ["javascript:alert(1)", "http://sitio.com", "file:///C:/secreto", "https://localhost/x", "https://192.168.1.1/x", "https://usuario:clave@sitio.com", "data:text/html,hola", "no es un enlace"]) {
      expect(cleanStudioUrl(bad), bad).toBeNull();
    }
  });

  it("se guardan y se leen; uno inválido no se guarda", async () => {
    await saveStudioLinks({ instagram: "https://chatgpt.com/g/ejemplo", campaign: "" }, "admin@diveka.test");
    expect((await getSettings()).studio_links).toEqual({ instagram: "https://chatgpt.com/g/ejemplo" });
    await expect(saveStudioLinks({ tiktok: "javascript:alert(1)" }, "admin@diveka.test")).rejects.toThrow(/no es válida/);
  });
});

describe("Contador de visitas", () => {
  it("no acepta páginas inventadas (no se puede llenar la base con basura)", async () => {
    await createProduct(productInputSchema.parse({ name: "Porta llaves", availability: "bajo_pedido", status: "publicado" }), "a");
    await track("/", "view");
    await track("/catalogo/porta-llaves", "view");
    for (let i = 0; i < 20; i++) await track(`/basura-${i}`, "view");
    await track("/catalogo/no-existe", "view");
    await track("/admin/secreto", "view");
    const rows = await getStore().list("page_views");
    expect(rows.map((r) => r.path).sort()).toEqual(["/", "/catalogo/porta-llaves"]);
  });
});
