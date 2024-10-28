import { logger } from '@oogabooga/core'
import { vi } from 'vitest'
vi.mock('@oogabooga/core')
logger['hasBeenInitialized'] = true
