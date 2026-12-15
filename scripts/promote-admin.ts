import { eq } from "drizzle-orm";
import { closeDb, getDb } from "../src/core/db";
import { users } from "../src/modules/auth/schema";

async function promote() {
  const emailArg = process.argv[2]?.trim().toLowerCase();
  if (!emailArg || !emailArg.includes("@")) {
    console.error("Uso: pnpm db:promote-admin <correo@ejemplo.com>");
    process.exitCode = 1;
    return;
  }

  const db = getDb();
  const [updated] = await db
    .update(users)
    .set({ role: "admin", updatedAt: new Date() })
    .where(eq(users.email, emailArg))
    .returning({ id: users.id, email: users.email, role: users.role });

  if (!updated) {
    console.error(
      `No se encontró el usuario "${emailArg}". Inicia sesión primero en /login o agrégalo a ADMIN_EMAILS en Vercel.`
    );
    process.exitCode = 1;
    return;
  }

  console.log(`Usuario ${updated.email} actualizado a rol "${updated.role}".`);
}

promote()
  .catch((err) => {
    console.error("Error:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
