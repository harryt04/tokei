import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required')

export const db = drizzle(
  postgres(process.env.DATABASE_URL, { prepare: false }),
)
