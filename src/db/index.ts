import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";

import * as schema from "./schema";

/**
 * Neon serverless (HTTP) + Drizzle.
 *
 * The client is created lazily so importing this module during `next build`
 * (where DATABASE_URL may be absent) does not throw. At request time the env
 * var is required and a clear error is raised if it is missing.
 */

export type Database = NeonHttpDatabase<typeof schema>;

let database: Database | null = null;

function createDatabase(): Database {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add your Neon connection string to .env.local before creating a booking."
    );
  }

  const sqlClient = neon(connectionString);
  return drizzle(sqlClient, { schema });
}

export function getDb(): Database {
  database ??= createDatabase();
  return database;
}

/**
 * Drizzle instance proxy. Consumers can use `db.select(...)` exactly as they
 * would with an eagerly created instance, while the underlying Neon client is
 * only constructed on first property access.
 */
export const db: Database = new Proxy({} as Database, {
  get(_target, property) {
    const instance = getDb();
    const value: unknown = Reflect.get(instance, property);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export { schema };
