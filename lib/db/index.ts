import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

const globalForDb = globalThis as typeof globalThis & { farmerDbPool?: Pool; farmerDbUrl?: string }

const connectionString = process.env.DATABASE_URL

// The dev server can start before DATABASE_URL is provisioned; a cached pool
// built without it would keep failing, so rebuild whenever the URL changes.
if (!globalForDb.farmerDbPool || globalForDb.farmerDbUrl !== connectionString) {
  void globalForDb.farmerDbPool?.end().catch(() => undefined)
  globalForDb.farmerDbPool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  })
  globalForDb.farmerDbUrl = connectionString
}

const pool = globalForDb.farmerDbPool

export const db = drizzle(pool)
