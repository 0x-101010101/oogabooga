import bearer from '@elysiajs/bearer'
import { schema } from '@oogabooga/database'
import { trace } from '@opentelemetry/api'
import { eq } from 'drizzle-orm'
import Elysia from 'elysia'
import { hashApiKey } from '~/api-keys'
import { cache } from '~/cache'
import { db } from '~/db'

const tracer = trace.getTracer('public-api-tracer')

export const verifyAuth = async (token: string) => {
  const hashedApiKey = await hashApiKey(token)
  if (cache.get(hashedApiKey)) {
    return true
  }
  const res = await db.query.apiKeys.findFirst({
    columns: {
      hashedApiKey: true,
    },
    where: eq(schema.apiKeys.hashedApiKey, hashedApiKey),
  })
  if (res) {
    cache.set(hashedApiKey, true)
    return true
  }
  return false
}

export const apiAuth = new Elysia()
  .use(bearer())
  .derive(() => {
    return {
      span: tracer.startSpan('test-tracer'),
    }
  })
  .onBeforeHandle({ as: 'scoped' }, async ({ bearer }) => {
    if (!bearer) {
      return 'Unauthorized'
    }

    if (!(await verifyAuth(bearer))) {
      return 'Unauthorized'
    }
  })
  .onAfterHandle(async ({ span, bearer }) => {
    const hashedApiKey = await hashApiKey(bearer!)
    span.setAttribute('api_key_hash', hashedApiKey)
    span.end()
  })
