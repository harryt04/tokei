import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import RoutinesList from '@/components/custom/routines-list'
import { listRoutines } from '@/lib/routines'
import { addUser } from '@/lib/utils'

export default async function Routines() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) {
    redirect('/sign-in')
  }

  addUser(session.user)

  const initialRoutines = await listRoutines(session.user.id)
  return <RoutinesList initialRoutines={initialRoutines} />
}
