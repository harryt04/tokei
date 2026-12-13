import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { findRoutine } from '@/lib/routines'
import { notFound } from 'next/navigation'
import ViewRoutine from '@/components/custom/view-routine'
import { addUser } from '@/lib/utils'

export default async function RoutinePage(props: {
  params: Promise<{ id: string }>
}) {
  const { id } = await props.params
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) {
    redirect('/sign-in')
  }

  addUser(session.user)

  const routine = await findRoutine(session.user.id, id)
  if (!routine) notFound()

  return <ViewRoutine routine={routine} />
}
