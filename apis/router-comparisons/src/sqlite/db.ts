import { logger } from '@oogabooga/core/logger'
import * as _ from 'radash'
import { db } from '../config'

export const createDb = () => {
  const [error, result] = _.try(() =>
    db.run(`
    CREATE TABLE IF NOT EXISTS route_success (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      status TEXT NOT NULL CHECK (status IN ('Success','Partial')),
      new_pricing INTEGER NOT NULL CHECK (new_pricing IN (0,1)),
      timestamp INTEGER DEFAULT (unixepoch()),
      input_token TEXT NOT NULL,         -- Address (0x…)
      input_amount TEXT NOT NULL,        -- Keep as string to avoid JS number issues
      output_token TEXT NOT NULL,        -- Address (0x…)
      output_quote TEXT NOT NULL,        -- String for full precision
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )
  `),
  )()

  if (error) {
    logger.error('[Router-DB-Comparisons]: failed to create table', error)
    throw new Error('err')
  }
  logger.info(
    `[Router-DB-Comparisons]: successfully createx table ${result.lastInsertRowid}`,
  )
  return
}
