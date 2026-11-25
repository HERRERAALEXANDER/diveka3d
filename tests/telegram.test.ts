import { afterEach, describe, expect, it, vi } from "vitest";
import { escapeHtml, quoteNoticeHtml, sendTelegram, telegramConfigured } from "@/lib/notify/telegram";

const notice = {
  id: "1",
  code: "COT-ABC123",
  name: "Ana <b>Pérez</b>",
  phone: "+593999999999",
  channel: "whatsapp",
  product_type: "Llavero",
  description: "Un llavero con <script>alert(1)</script>",
  quantity: 10,
  desired_date: "2026-12-01",
  photos: 2,
  panelUrl: "http://localhost:3000/admin/cotizaciones/1",
};

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_CHAT_ID;
});

describe("Avisos por Telegram", () => {
  it("arma el mensaje con los datos de la solicitud y escapa lo que escribió el cliente", () => {
    const html = quoteNoticeHtml(notice);
    expect(html).toContain("COT-ABC123");
    expect(html).toContain("Llavero");
    expect(html).toContain("https://wa.me/593999999999");
    expect(html).toContain("2 foto(s)");
    expect(html).not.toContain("<script>");
    expect(html).toContain(escapeHtml("<script>"));
    expect(html).not.toContain("<b>Pérez</b>");
  });

  it("sin configurar no envía nada", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect(telegramConfigured()).toBe(false);
    expect(await sendTelegram("hola")).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });

  it("configurado, envía al chat del dueño", async () => {
    process.env.TELEGRAM_BOT_TOKEN = "123:abc";
    process.env.TELEGRAM_CHAT_ID = "999";
    const f = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", f);
    expect(await sendTelegram("hola")).toBe(true);
    const [url, init] = f.mock.calls[0];
    expect(url).toBe("https://api.telegram.org/bot123:abc/sendMessage");
    expect(JSON.parse(init.body)).toMatchObject({ chat_id: "999", text: "hola", parse_mode: "HTML" });
  });

  it("si Telegram falla, no rompe la solicitud", async () => {
    process.env.TELEGRAM_BOT_TOKEN = "123:abc";
    process.env.TELEGRAM_CHAT_ID = "999";
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("sin Internet")));
    expect(await sendTelegram("hola")).toBe(false);
  });

  it("muchos símbolos o emojis no cortan el mensaje: Telegram lo rechazaría y el aviso se perdería", () => {
    for (const c of ["&", "<", "😀"]) {
      const html = quoteNoticeHtml({ id: "1", code: "COT-ABC234", name: c.repeat(80), phone: "+593991234567", channel: "whatsapp", product_type: c.repeat(80), description: c.repeat(1999), photos: 0, panelUrl: "https://x.test" });
      expect(html.length).toBeLessThan(4000);
      expect(html).toMatch(/Abrir en el panel<\/a>$/);
      expect(html.isWellFormed()).toBe(true);
      expect(html.replace(/&(amp|lt|gt);/g, "")).not.toMatch(/&/);
    }
  });
});
