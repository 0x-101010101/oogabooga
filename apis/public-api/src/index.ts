import { Elysia } from 'elysia'

import { PORT } from '~/config'
import { extractor, gasPriceProvider } from '~/extractor'
import { v1 } from './handlers'

extractor.start()
gasPriceProvider.start()

new Elysia()
  .get('/health', ({ error }) => {
    if (extractor.ready) {
      return 'ok'
    }
    return error(503)
  })
  .use(v1)
  .listen(PORT)

console.log(`Server is running on port ${PORT}`)
