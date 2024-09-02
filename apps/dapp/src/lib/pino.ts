import { IS_DEV_ENV } from '@/config/env'
import { isExcludedError } from '@/lib/utils'
import * as Sentry from '@sentry/nextjs'

const pino = require('pino')

export const baseLogger = pino({
  level: process.env.LOG_LEVEL || 'info',
  enabled: IS_DEV_ENV,
})

export const logger = {
  log: (level: string, message: string, ...args: any[]) => {
    baseLogger[level](message, ...args)
  },
  info: (message: string, ...args: any[]) =>
    logger.log('info', message, ...args),
  warn: (message: string, ...args: any[]) =>
    logger.log('warn', message, ...args),
  error: (error: any, ...args: any[]) => {
    if (isExcludedError(error)) return

    logger.log('error', error.message, error, ...args)

    const extra = args?.reduce((acc, arg, index) => {
      acc[`arg${index}`] = arg
      return acc
    }, {})

    Sentry.captureException(error, args.length ? { extra } : undefined)
  },
  debug: (message: string, ...args: any[]) =>
    logger.log('debug', message, ...args),
}
