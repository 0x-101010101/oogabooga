import { cors } from '@elysiajs/cors'
import { Elysia } from 'elysia'
import './instrumentation'

import { PORT } from '~/config'
import { routerProvider } from '~/extractor'
import { v1 } from '~/handlers'

routerProvider.start()

new Elysia()
  .get('/health', ({ error }) => (routerProvider.ready ? 'ok' : error(503)))
  .use(v1)
  .use(cors())
  .listen(PORT)

console.log(`Server is running on port ${PORT}`)
