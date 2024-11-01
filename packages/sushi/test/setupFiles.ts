import { logger } from '@oogabooga/core/logger'
import { vi } from 'vitest'
vi.mock('@oogabooga/core')
logger['hasBeenInitialized'] = true
