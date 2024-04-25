import { swagger } from '@elysiajs/swagger'
import { Elysia } from 'elysia'

import { bearer } from '@elysiajs/bearer'
import { trace } from '@opentelemetry/api'
import { rateLimit } from 'elysia-rate-limit'
import { hashApiKey } from '~/api-keys'
import { verifyAuth } from '~/middleware/auth.ts'
import approve from './approve'
import swap from './swap'
import tokens from './tokens'

const tracer = trace.getTracer('public-api-tracer')

const authenticatedV1 = new Elysia()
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
  .guard(
    {
      async afterHandle({ span, bearer }) {
        const hashedApiKey = await hashApiKey(bearer!)
        span.setAttribute('api_key_hash', hashedApiKey)
        span.end()
      },
    },
    (app) =>
      app
        .use(
          // Rate limit based on the Authorization header (bearer token)
          rateLimit({
            generator: ({ headers }) => headers.get('Authorization') || '',
            max: 250, // requests per minute
          }),
        )
        // .use(apiAuth)
        .derive(() => {
          return {
            span: tracer.startSpan('tracer'),
          }
        })
        .use(approve)
        .use(tokens)
        .use(swap),
  )

const docsV1 = new Elysia().use(
  swagger({
    path: '/docs',
    autoDarkMode: true,
    exclude: ['/v1/docs', '/v1/docs/json'],
    documentation: {
      info: {
        title: 'Ooga Booga Router V1 API Documentation',
        version: '1.0.0',
      },
      components: {
        securitySchemes: {
          bearer: {
            type: 'http',
            scheme: 'bearer',
          },
        },
      },
      tags: [
        {
          name: 'Tokens',
          description: 'Token related operations',
        },
        {
          name: 'Approve',
          description: 'Approve Router to spend tokens',
        },
        {
          name: 'Swap',
          description: 'Swap tokens',
        },
      ],
    },
  }),
)

const v1 = new Elysia({
  prefix: '/v1',
  detail: {
    security: [{ bearer: [] }],
  },
})
  .use(docsV1)
  .use(authenticatedV1)

export { v1 }
