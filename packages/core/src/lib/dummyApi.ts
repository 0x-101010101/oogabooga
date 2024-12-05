import { logger } from '../logger'
import { createElysiaCore } from './elysia'

function startDummyApi(port: number | string, prefix: string) {
  return createElysiaCore({
    logger,
    port,
    prefix,
  })
}

export function createDummyAPIIfInPREnv<T>(
  port: number | string,
  prefix: string,
  runNormalApi: () => T,
) {
  if (process.env['ENABLE_ROUTING_IN_PR'] === 'true') {
    return runNormalApi()
  }

  if (process.env['RAILWAY_ENVIRONMENT_NAME']?.startsWith('oogabooga-pr-')) {
    logger.info('Running in PR, starting dummy API')
    return startDummyApi(port, prefix)
  }

  return runNormalApi()
}
