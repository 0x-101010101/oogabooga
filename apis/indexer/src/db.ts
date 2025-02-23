import { createCoreDb, createDb } from '@oogabooga/database'
import { createPonderDb } from '@oogabooga/ponder'
import { CORE_DATABASE_URL, DATABASE_URL, PONDER_DATABASE_URL } from './config'

export const db = createDb(DATABASE_URL)
export const ponderDb = createPonderDb(PONDER_DATABASE_URL)
export const coreDb = createCoreDb(CORE_DATABASE_URL)
