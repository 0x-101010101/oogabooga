import type {
  routeEventsTradedTokenUnique,
  routeEventsUserUnique,
} from './schema/main-schema'

export type RouteEventsUserInsert = typeof routeEventsUserUnique.$inferInsert
export type RouteEventsTradedTokenInsert =
  typeof routeEventsTradedTokenUnique.$inferInsert
