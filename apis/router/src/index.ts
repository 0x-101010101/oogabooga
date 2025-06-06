import { PORT } from './config'

import { createDummyAPIIfInPREnv } from '@oogabooga/core/dummyApi'
import type { Serve } from 'bun'
import { start } from './api'

const app = await createDummyAPIIfInPREnv('/route', start)

export default {
  fetch: app.fetch,
  port: PORT,
} satisfies Serve
