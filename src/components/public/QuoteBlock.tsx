import { Protegido } from "@/components/public/Protegido";
import { QuoteForm } from "@/components/public/QuoteForm";
import { todayISO } from "@/lib/domain/validation";
import { env } from "@/lib/env";
import { issueFormToken } from "@/lib/form-token";
import { GENERAL_WHATSAPP_MESSAGE, whatsappLink } from "@/lib/links";
import { getPublicContext } from "@/lib/public-context";
import { getStore } from "@/lib/store";

/** Formulario de cotización listo para usar (página, ventana y contacto), con el producto o trabajo de referencia ya puesto. */
export async function QuoteBlock({ producto, trabajo }: { producto?: string; trabajo?: string }) {
  const { settings, categories } = await getPublicContext();
  const store = getStore();
  const defaults: { product_type?: string; product_id?: string; description?: string; productName?: string } = {};
  if (producto && /^[0-9a-f-]{36}$/i.test(producto)) {
    const p = await store.findOne("products", { id: producto, status: "publicado" });
    if (p) {
      defaults.product_id = p.id;
      defaults.productName = p.name;
      defaults.product_type = p.name;
    }
  }
  if (trabajo && /^[a-z0-9-]{1,80}$/.test(trabajo)) {
    const w = await store.findOne("works", { slug: trabajo, status: "publicado" });
    if (w) defaults.description = `Quiero algo parecido al trabajo "${w.title}". `;
  }
  return (
    <Protegido nombre="formulario" whatsapp={whatsappLink(settings.whatsapp_number, GENERAL_WHATSAPP_MESSAGE)}>
    <QuoteForm
      token={issueFormToken()}
      productTypes={["Otro", ...categories.map((c) => c.name)]}
      defaults={defaults}
      notifyNumber={env.quoteNotifyWhatsapp || settings.whatsapp_number}
      today={todayISO()}
    />
    </Protegido>
  );
}
