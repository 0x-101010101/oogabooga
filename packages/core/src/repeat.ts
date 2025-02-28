import { _ } from './lib/radash'

/**
 * Repeat indefinitely
 * @param fn -
 * @param interval - in milliseconds
 */
export async function loopInterval(fn: () => Promise<void>, interval: number) {
  while (true) {
    await fn()
    await _.sleep(interval)
  }
}
