import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import type {
  PrepTask,
  RoutineSwimLane,
  SwimLaneSyncConfig,
} from '@/models/routine'
import { user } from './auth-schema'

export const routines = pgTable(
  'routines',
  {
    _id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    swimLanes: jsonb('swim_lanes')
      .$type<RoutineSwimLane[]>()
      .notNull()
      .default([]),
    prepTasks: jsonb('prep_tasks').$type<PrepTask[]>().notNull().default([]),
    notes: text('notes').notNull().default(''),
    syncConfig: jsonb('sync_config').$type<SwimLaneSyncConfig>(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [index('routines_user_id_idx').on(table.userId)],
)
