import { createDummyAPIIfInPREnv } from '@oogabooga/core/dummyApi'
import { start } from './api.js'
import { PORT } from './config/config.js'

createDummyAPIIfInPREnv(PORT, '/historical-pricing', start)
