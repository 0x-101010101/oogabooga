import { createDb } from '@oogabooga/database'
import { DATABASE_URL } from './config'

export const db = createDb(DATABASE_URL)

export type DB = typeof db
