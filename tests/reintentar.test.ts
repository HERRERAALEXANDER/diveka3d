import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchConReintento } from "@/lib/supabase/reintentar";

afterEach(() => vi.unstubAllGlobals());

function red(fallos: number) {
  let n = 0;
  const f = vi.fn(async () => {
    if (n++ < fallos) throw new TypeError("fetch failed");
    return new Response("ok");
  });
  vi.stubGlobal("fetch", f);
  return f;
}

describe("Conexión con la base de datos", () => {
  it("un corte momentáneo no tumba la página: la lectura se repite", async () => {
    const f = red(2);
    expect(await (await fetchConReintento("https://x.test")).text()).toBe("ok");
    expect(f).toHaveBeenCalledTimes(3);
  });

  it("si la red sigue caída, avisa en vez de esperar para siempre", async () => {
    const f = red(99);
    await expect(fetchConReintento("https://x.test")).rejects.toThrow("fetch failed");
    expect(f).toHaveBeenCalledTimes(3);
  });

  it("un guardado NUNCA se repite: podría duplicar una cotización", async () => {
    for (const method of ["POST", "PATCH", "DELETE"]) {
      const f = red(1);
      await expect(fetchConReintento("https://x.test", { method })).rejects.toThrow();
      expect(f).toHaveBeenCalledTimes(1);
    }
  });
});
