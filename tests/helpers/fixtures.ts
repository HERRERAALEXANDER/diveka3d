import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { LocalStore } from "@/lib/store/local";
import { setStoreForTests } from "@/lib/store";

/** Almacén limpio para cada prueba. */
export function freshStore() {
  const dir = path.join(process.env.LOCAL_DATA_DIR!, `db-${Math.random().toString(36).slice(2)}`);
  const store = new LocalStore(dir);
  setStoreForTests(store);
  return store;
}

export async function pngFile(name = "foto.png", w = 2400, h = 1600): Promise<File> {
  const buf = await sharp({ create: { width: w, height: h, channels: 3, background: "#c9a227" } }).png().toBuffer();
  return new File([new Uint8Array(buf)], name, { type: "image/png" });
}

export function fakeImage(name = "virus.jpg"): File {
  return new File([new TextEncoder().encode("esto no es una imagen <script>alert(1)</script>")], name, { type: "image/jpeg" });
}

export function storageFiles(bucket: string): string[] {
  const root = path.join(process.env.LOCAL_DATA_DIR!, "storage", bucket);
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root, { recursive: true }).map(String).filter((f) => f.endsWith(".webp"));
}

export const validQuoteForm = {
  name: "María Pérez",
  preferred_channel: "whatsapp",
  phone: "0991234567",
  email: "",
  instagram: "",
  product_type: "Llavero personalizado",
  description: "Quiero 10 llaveros con el logo de mi empresa para un evento.",
  quantity: "10",
  desired_date: "",
  notes: "",
  accept_terms: "on",
  accept_privacy: "on",
};
