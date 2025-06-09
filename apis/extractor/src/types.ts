import type { initApi } from './api'

export type ExtractorAPI = Awaited<ReturnType<typeof initApi>>
