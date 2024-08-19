import { swagger } from '@elysiajs/swagger'
import { Elysia } from 'elysia'

import approve from './approve'
import liquiditySources from './liquiditySources'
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
    app.use(approve).use(tokens).use(swap).use(price).use(liquiditySources),
  )
  .use(
    swagger({
      path: '/docs',
      autoDarkMode: true,
      provider: 'scalar',
      exclude: ['/v1/docs', '/v1/docs/json', '/health'],
      documentation: {
        info: {
          title: 'Ooga Booga Router V1 API Documentation',
          description: 'API documentation for the Ooga Booga Router',
          version: '1.0.0',
          termsOfService: 'https://ooga-booga-dapp.vercel.app/terms-of-use',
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
          },
          {
            name: 'Approve',
            description: 'Approve Router to spend tokens',
          },
          {
            name: 'Swap API',
          },
          {
            name: 'Price API',
          },
          {
            name: 'Liquidity Sources',
          },
        ],
      },
    }),
  )

export { v1 }
