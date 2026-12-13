import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { routines } from '@/lib/db/schema'
import type { Routine } from '@/models'

type Definition = Omit<Routine, '_id' | 'userId'>

function toRoutine(row: typeof routines.$inferSelect) {
  return { ...row, syncConfig: row.syncConfig ?? undefined }
}

function ownedBy(userId: string, id: string) {
  return and(eq(routines.userId, userId), eq(routines._id, id))
}

export async function listRoutines(userId: string) {
  const rows = await db
    .select()
    .from(routines)
    .where(eq(routines.userId, userId))
    .orderBy(routines.createdAt)
  return rows.map(toRoutine)
}

export async function findRoutine(userId: string, id: string) {
  if (!z.uuid().safeParse(id).success) return
  const [row] = await db.select().from(routines).where(ownedBy(userId, id))
  if (row) return toRoutine(row)
}

export async function insertRoutine(userId: string, data: Definition) {
  const [row] = await db
    .insert(routines)
    .values({ ...data, userId })
    .returning()
  return toRoutine(row)
}

export async function updateRoutine(
  userId: string,
  id: string,
  data: Partial<Definition>,
) {
  if (!z.uuid().safeParse(id).success) return
  const [row] = await db
    .update(routines)
    .set(data)
    .where(ownedBy(userId, id))
    .returning()
  if (row) return toRoutine(row)
}

export async function deleteRoutine(userId: string, id: string) {
  if (!z.uuid().safeParse(id).success) return false
  const rows = await db
    .delete(routines)
    .where(ownedBy(userId, id))
    .returning({ id: routines._id })
  return rows.length === 1
}
