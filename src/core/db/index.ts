import { Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import { getDatabaseUrl } from "@/core/config/env";
import * as schema from "./schema";

export type AppDb = NeonDatabase<typeof schema>;

let poolInstance: Pool | null = null;
let dbInstance: AppDb | null = null;

export function getDb(): AppDb {
  if (!dbInstance) {
    poolInstance = new Pool({ connectionString: getDatabaseUrl() });
    dbInstance = drizzle(poolInstance, { schema });
  }
  return dbInstance;
}

export async function closeDb(): Promise<void> {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
    dbInstance = null;
  }
}
