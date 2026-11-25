import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Cada ejecución de pruebas usa una carpeta temporal propia: nunca toca los datos reales (.data).
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "diveka-test-"));
process.env.DATA_BACKEND = "local";
process.env.LOCAL_DATA_DIR = dir;
process.env.SESSION_SECRET = "test-secret-".padEnd(48, "x");
process.env.ADMIN_EMAIL = "admin@diveka.test";
process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
