import {
  routeEventsProcessingStats,
  routeEventsTradedTokenUnique,
  routeEventsUserUnique,
} from '@oogabooga/database/src/schema/main-schema'
import { count, desc } from 'drizzle-orm'
import { db } from '..'
import { getIntegrations } from './extractor'

export const getStats = async () => {
  const [integrations, generalStats, uniqueUsers, tradedTokens] =
    await Promise.all([
      getIntegrations(),
      db
        .select()
        .from(routeEventsProcessingStats)
        .orderBy(desc(routeEventsProcessingStats.createdAt))
        .limit(1)
        .execute(),
      db.select({ count: count() }).from(routeEventsUserUnique),
      db.select().from(routeEventsTradedTokenUnique),
    ])

  return {
    totalVolume: generalStats[0]?.calculatedVolume || '0',
    integrations,
    tradedTokens: tradedTokens.map((tt) => tt.address),
    uniqueUsers: uniqueUsers[0]?.count || 0,
  }
}
