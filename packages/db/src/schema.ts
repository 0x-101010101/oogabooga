import { char, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'

export const apiKeys = pgTable('api_keys', {
  hashedApiKey: char('hashed_api_key', {
    length: 44,
  }).primaryKey(),
  note: text('note'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const requestLogs = pgTable('request_logs', {
  id: serial('id').primaryKey(),
  clientIp: text('client_ip'),
  clientUniqueId: text('client_unique_id'),
  serviceId: text('service_id'),
  route: text('route'),
  responseCode: text('response_code'),
  time: timestamp('time'),
})

export const notificationBanners = pgTable('notification_banners', {
  id: serial('id').primaryKey(),
  header: text('header'),
  message: text('message').notNull(),
})
