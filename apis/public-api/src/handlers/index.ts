import { Elysia } from '@oogabooga/core/elysia'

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
  .use(approve)
  .use(tokens)
  .use(swap)
  .use(price)
  .use(liquiditySources)

export { v1 }
