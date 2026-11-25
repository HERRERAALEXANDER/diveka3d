import { requireAdmin } from "@/lib/auth/session";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DocumentEditor } from "@/components/admin/DocumentForms";
import { documentAdminPath, getDocument } from "@/lib/services/documents";

export const metadata = { title: "Cotización en PDF" };

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const doc = await getDocument(id);
  if (!doc) notFound();
  const back = documentAdminPath(doc);
  if (doc.issued_at) redirect(`${back}#documentos`); // emitida: ya no se edita
  return (
    <div className="space-y-6">
      <Link href={back} className="text-sm text-muted hover:text-gold-soft">← Volver</Link>
      <div>
        <h1 className="font-display text-3xl">Cotización {doc.number}</h1>
        <p className="text-sm text-muted">Borrador. Puedes cambiar todo. Al emitirla queda bloqueada y lista para enviar; después, cualquier cambio crea una versión nueva.</p>
      </div>
      <DocumentEditor doc={doc} />
    </div>
  );
}
