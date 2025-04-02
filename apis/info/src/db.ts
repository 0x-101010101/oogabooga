import { createCoreDb, createDb } from '@oogabooga/database'
import { CORE_DATABASE_URL, DATABASE_URL } from './config'

export const db = createDb(DATABASE_URL)
export const coreDb = createCoreDb(CORE_DATABASE_URL)
