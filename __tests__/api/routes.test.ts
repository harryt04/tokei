import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { NextRequest } from 'next/server'
import { user } from '@/lib/db/auth-schema'
import { routines } from '@/lib/db/schema'

const mockDb = drizzle(new PGlite())
const mockGetSession = jest.fn()

jest.mock('@/lib/db', () => ({ db: mockDb }))
jest.mock('@/lib/auth', () => ({
  auth: { api: { getSession: mockGetSession } },
}))
jest.mock('next/headers', () => ({
  headers: jest.fn().mockResolvedValue(new Headers()),
}))

import { GET, POST, DELETE } from '@/app/api/routine/route'
import { GET as list } from '@/app/api/routines/route'

const owner = { id: 'owner', email: 'owner@example.test', name: 'Owner' }
const other = { id: 'other', email: 'other@example.test', name: 'Other' }

beforeAll(async () => {
  await migrate(mockDb, { migrationsFolder: 'drizzle' })
  await mockDb.insert(user).values([owner, other])
}, 30000)

beforeEach(async () => {
  await mockDb.delete(routines)
  mockGetSession.mockResolvedValue({ user: owner })
})

afterAll(async () => {
  await mockDb.$client.close()
})

function request(query = '', data?: unknown) {
  return new NextRequest(
    'http://localhost/api/routine' + query,
    data === undefined ? {} : { method: 'POST', body: JSON.stringify(data) },
  )
}

async function create() {
  const res = await POST(
    request('', {
      name: 'Dinner',
      _id: 'forged',
      userId: other.id,
      swimLanes: [
        {
          id: 'a',
          name: 'Rice',
          steps: [
            {
              id: 's',
              name: 'Boil',
              swimLaneId: 'a',
              sequence: 1,
              durationInSeconds: 60,
              startType: 'automatic',
            },
          ],
        },
      ],
      prepTasks: [{ id: 'p', name: 'Rinse' }],
      syncConfig: { syncAll: true },
    }),
  )
  expect(res.status).toBe(200)
  const { updatedRoutine } = await res.json()
  expect(updatedRoutine._id).not.toBe('forged')
  expect(updatedRoutine.userId).toBe(owner.id)
  return updatedRoutine
}

it.each([null, {}, { user: {} }, { user: { id: '' } }])(
  'requires a signed-in user for every route: %p',
  async (session) => {
    mockGetSession.mockResolvedValue(session)
    expect((await list(request())).status).toBe(401)
    expect((await GET(request('?id=x'))).status).toBe(401)
    expect((await POST(request('', { name: 'Dinner' }))).status).toBe(401)
    expect((await DELETE(request('?id=x'))).status).toBe(401)
  },
)

it('round trips nested data and preserves untouched fields on partial updates', async () => {
  const original = await create()
  const query = '?id=' + original._id
  const res = await POST(
    request(query, { notes: 'Serve hot', userId: other.id, _id: 'forged' }),
  )
  const updated = {
    ...original,
    notes: 'Serve hot',
    updatedAt: expect.any(String),
  }
  expect(await res.json()).toEqual({
    success: true,
    updatedCount: 1,
    updatedRoutine: updated,
  })
  expect(await (await GET(request(query))).json()).toEqual(updated)
  expect(await (await list(request())).json()).toEqual([updated])
  expect(await (await DELETE(request(query))).json()).toEqual({
    success: true,
    deletedCount: 1,
  })
  expect((await DELETE(request(query))).status).toBe(404)
  expect((await POST(request(query, { name: 'Missing' }))).status).toBe(404)
  expect(await (await list(request())).json()).toEqual([])
})

it('keeps another user from reading, updating or deleting a routine', async () => {
  const original = await create()
  const query = '?id=' + original._id
  mockGetSession.mockResolvedValue({ user: other })
  expect(await (await list(request())).json()).toEqual([])
  expect((await GET(request(query))).status).toBe(404)
  expect((await POST(request(query, { name: 'Changed' }))).status).toBe(404)
  expect((await DELETE(request(query))).status).toBe(404)
  mockGetSession.mockResolvedValue({ user: owner })
  expect(await (await GET(request(query))).json()).toEqual(original)
})

it('rejects missing IDs and invalid inputs without creating a routine', async () => {
  expect((await GET(request())).status).toBe(400)
  expect((await DELETE(request('?id='))).status).toBe(400)
  expect((await GET(request('?id=invalid'))).status).toBe(404)
  expect((await POST(request('?id=invalid', { name: 'Dinner' }))).status).toBe(
    404,
  )
  expect(
    (await POST(request('', { name: 'Dinner', swimLanes: [{}] }))).status,
  ).toBe(400)
  expect((await POST(request('', {}))).status).toBe(400)
  expect((await POST(request('?id=x', { userId: other.id }))).status).toBe(400)
  expect(await (await list(request())).json()).toEqual([])
})

it('does not expose server errors', async () => {
  mockGetSession.mockRejectedValueOnce(new Error('private details'))
  const response = await list(request())
  expect(response.status).toBe(500)
  expect(await response.json()).toEqual({ error: 'Internal Server Error' })
})
