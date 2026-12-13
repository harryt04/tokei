import { headers } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import {
  deleteRoutine,
  findRoutine,
  insertRoutine,
  updateRoutine,
} from '@/lib/routines'
import { extractParamFromUrl } from '@/lib/utils'

const namedItem = z.object({ id: z.string(), name: z.string() })
const step = namedItem.extend({
  swimLaneId: z.string(),
  sequence: z.number(),
  durationInSeconds: z.number(),
  startType: z.enum(['automatic', 'manual']),
})
const definition = z.object({
  name: z.string(),
  swimLanes: z.array(namedItem.extend({ steps: z.array(step) })).optional(),
  prepTasks: z
    .array(
      namedItem.extend({ mustCompleteBeforeSwimlaneId: z.string().optional() }),
    )
    .optional(),
  notes: z.string().optional(),
  syncConfig: z
    .object({
      syncAll: z.boolean(),
      syncGroups: z
        .array(
          z.object({
            id: z.string(),
            name: z.string().optional(),
            swimLaneIds: z.array(z.string()),
          }),
        )
        .optional(),
    })
    .optional(),
})

function notFound() {
  return NextResponse.json(
    { error: 'Routine not found or unauthorized' },
    { status: 404 },
  )
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    const id = extractParamFromUrl(req, 'id')
    if (!id) return NextResponse.json({ error: 'Missing ID' }, { status: 400 })
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const routine = await findRoutine(session.user.id, id)
    return routine ? NextResponse.json(routine) : notFound()
  } catch {
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const id = extractParamFromUrl(req, 'id')
    const body = await req.json().catch(() => null)
    let updatedRoutine
    if (id !== null) {
      const changes = definition.partial().safeParse(body)
      if (!changes.success || !Object.keys(changes.data).length) {
        return NextResponse.json({ error: 'Invalid routine' }, { status: 400 })
      }
      updatedRoutine = await updateRoutine(session.user.id, id, changes.data)
      if (!updatedRoutine) return notFound()
    } else {
      const routine = definition.safeParse(body)
      if (!routine.success) {
        return NextResponse.json({ error: 'Invalid routine' }, { status: 400 })
      }
      updatedRoutine = await insertRoutine(session.user.id, routine.data)
    }
    return NextResponse.json({ success: true, updatedCount: 1, updatedRoutine })
  } catch {
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    )
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    const id = extractParamFromUrl(req, 'id')
    if (!id) return NextResponse.json({ error: 'Missing ID' }, { status: 400 })
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (!(await deleteRoutine(session.user.id, id))) return notFound()
    return NextResponse.json({ success: true, deletedCount: 1 })
  } catch {
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    )
  }
}
