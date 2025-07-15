import { logger } from '@oogabooga/core/logger'
import { notificationBanners } from '@oogabooga/database/src/schema/core-schema'
import { eq } from 'drizzle-orm'
import type { db } from './db'

type DB = typeof db

export const createNotification = async (
  db: DB,
  header: string,
  message: string,
) => {
  try {
    await db.insert(notificationBanners).values([
      {
        header,
        message,
      },
    ])
    return { header, message }
  } catch (e) {
    logger.error('Error creating notification', JSON.stringify(e))
  }
}

export const deleteNotification = async (db: DB, id: number) => {
  try {
    await db.delete(notificationBanners).where(eq(notificationBanners.id, id))
    return { id }
  } catch (e) {
    logger.error('Error removing notification', JSON.stringify(e))
  }
}
