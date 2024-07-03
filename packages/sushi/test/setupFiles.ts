import { logger } from '@oogabooga/utils'
import { vi } from 'vitest'
vi.mock('@oogabooga/utils')
logger['hasBeenInitialized'] = true
