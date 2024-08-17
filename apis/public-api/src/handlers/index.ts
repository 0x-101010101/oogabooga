import { swagger } from '@elysiajs/swagger'
import { Elysia } from 'elysia'

import approve from './approve'
import liquidityProviders from './liquidityProviders'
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
    app.use(approve).use(tokens).use(swap).use(price).use(liquidityProviders),
  )
  .use(
    swagger({
      path: '/docs',
      autoDarkMode: true,
      exclude: ['/v1/docs', '/v1/docs/json', '/health'],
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
