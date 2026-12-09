// Alta de las cuentas ADMIN de la directiva (NEC-04, ADM-01) en Supabase Auth y en la tabla users.
// Entrada: admins.local.json (ignorado por Git) con [{ "name", "email", "universityCode" }] y la contraseña
// en ADMIN_INITIAL_PASSWORD. Idempotente: si la cuenta existe, se le asigna el rol y se restablece la contraseña.
//
//   npm run db:admins            simulacro, no escribe nada
//   npm run db:admins -- --apply alta real (requiere SUPABASE_SERVICE_ROLE_KEY y DATABASE_URL)
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const apply = process.argv.includes("--apply");
const file = process.env.ADMINS_FILE ?? "admins.local.json";
const UNI_CODE = /^\d{8}[A-Za-z]$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fail(message) {
  console.error(`Cancelado: ${message}`);
  process.exit(1);
}

let admins;
try {
  admins = JSON.parse(readFileSync(file, "utf8"));
} catch {
  fail(`no se pudo leer ${file}.`);
}
if (!Array.isArray(admins) || !admins.length) fail("el archivo debe contener una lista no vacía.");
for (const admin of admins) {
  if (!admin?.name || !EMAIL.test(admin.email ?? "") || !UNI_CODE.test(admin.universityCode ?? ""))
    fail(`entrada inválida: ${JSON.stringify({ email: admin?.email, universityCode: admin?.universityCode })}`);
}
const emails = admins.map((admin) => admin.email.toLowerCase());
const codes = admins.map((admin) => admin.universityCode.toUpperCase());
if (new Set(emails).size !== emails.length || new Set(codes).size !== codes.length)
  fail("hay correos o códigos repetidos en el archivo.");

console.log(`${admins.length} cuenta(s) ADMIN en ${file}:`);
for (const admin of admins) console.log(`  - ${admin.name} <${admin.email}> ${admin.universityCode.toUpperCase()}`);
if (!apply) {
  console.log("Simulacro: no se escribió nada. Agregar --apply para crear las cuentas.");
  process.exit(0);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.ADMIN_INITIAL_PASSWORD;
if (!url || !key) fail("faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.");
if (!password || password.length < 12) fail("ADMIN_INITIAL_PASSWORD debe definirse con al menos 12 caracteres.");

const auth = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } }).auth.admin;
const prisma = new PrismaClient();

async function findAuthUserId(email) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await auth.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const match = data.users.find((user) => user.email?.toLowerCase() === email);
    if (match) return match.id;
    if (data.users.length < 200) return null;
  }
  return null;
}

try {
  for (const admin of admins) {
    const email = admin.email.toLowerCase();
    const universityCode = admin.universityCode.toUpperCase();
    const attributes = { password, email_confirm: true, app_metadata: { role: "ADMIN" }, user_metadata: { name: admin.name } };
    let id;
    const created = await auth.createUser({ email, ...attributes });
    if (created.error) {
      if (created.error.code !== "email_exists" && created.error.code !== "user_already_exists") throw created.error;
      id = await findAuthUserId(email);
      if (!id) throw new Error(`la cuenta ${email} existe pero no se pudo localizar.`);
      const updated = await auth.updateUserById(id, attributes);
      if (updated.error) throw updated.error;
    } else {
      id = created.data.user.id;
    }
    await prisma.user.upsert({
      where: { id },
      update: { role: "ADMIN", name: admin.name, email, universityCode },
      create: { id, role: "ADMIN", name: admin.name, email, universityCode },
    });
    console.log(`Listo: ${email}`);
  }
} finally {
  await prisma.$disconnect();
}
