import { createCoreDb } from '@oogabooga/database'
import { DATABASE_URL } from './config'

export const db = createCoreDb(DATABASE_URL)
