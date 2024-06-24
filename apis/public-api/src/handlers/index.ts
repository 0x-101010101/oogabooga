import { swagger } from '@elysiajs/swagger'
import { Elysia } from 'elysia'

import { rateLimit } from 'elysia-rate-limit'
import { apiAuth } from '~/middleware/auth.ts'
import approve from './approve'
import price from './price'
import swap from './swap'
import tokens from './tokens'

const v1 = new Elysia({
  prefix: '/v1',
  detail: {
    security: [{ bearer: [] }],
  },
})
  .guard((app) =>
    app
      .use(apiAuth)
      .use(
        // Rate limit based on the Authorization header (bearer token)
        rateLimit({
          generator: ({ headers }) => headers.get('Authorization') || '',
          max: 250, // requests per minute
        }),
      )
      .use(approve)
      .use(tokens)
      .use(swap)
      .use(price),
  )
  .use(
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

export { v1 }
