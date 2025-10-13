import { createDummyAPIIfInPREnv } from '@oogabooga/core/dummyApi'
import { start } from './api'
import { PORT } from './config'

const app = await createDummyAPIIfInPREnv('/route', start)

export default {
  fetch: app.fetch,
  port: PORT,
}
