"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Cuenta visitas y clics hacia WhatsApp y redes, sin cookies ni datos personales.
 * Los enlaces con data-track="whatsapp_click" (u otro tipo) se cuentan al hacer clic.
 */
function send(path: string, kind: string) {
  try {
    const body = JSON.stringify({ path, kind });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    else fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } });
  } catch {
    /* el conteo nunca debe romper la web */
  }
}

export function Tracker() {
  const path = usePathname();
  useEffect(() => {
    send(path, "view");
  }, [path]);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-track]");
      if (el?.dataset.track) send(window.location.pathname, el.dataset.track);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
