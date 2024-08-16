import {
  assert,
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import z from 'zod'
import { reliableFetch, reliableFetchJson } from '../src/fetch'

import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

function useUnreliableServer(
  successObj = { message: 'Hello World' },
  defaultAttempts = 3,
) {
  let attemptsLeft = 0
  const maxAttempts = defaultAttempts
  let retryTimes: number[] = []

  const url = 'https://test.com'

  const restHandlers = [
    http.get(url, () => {
      if (attemptsLeft !== maxAttempts) {
        retryTimes.push(Date.now())
      }
      --attemptsLeft
      if (attemptsLeft > 0) {
        return HttpResponse.error()
      }
      return HttpResponse.json(successObj)
    }),
  ]

  const server = setupServer(...restHandlers)

  // Start server before all tests
  beforeAll(() => {
    attemptsLeft = maxAttempts
    vi.useFakeTimers({ shouldAdvanceTime: true })
    return server.listen({ onUnhandledRequest: 'error' })
  })

  //  Close server after all tests
  afterAll(() => server.close())

  // Reset handlers after each test `important for test isolation`
  afterEach(() => {
    return server.resetHandlers()
  })

  // refresh context
  beforeEach(() => {
    retryTimes = []
    setAttempts(defaultAttempts)
  })

  function setAttempts(_maxAttempts: number) {
    attemptsLeft = _maxAttempts
  }

  return {
    setAttempts,
    url,
    successObj,
    attempts: maxAttempts,
    getRetryTimes: () => retryTimes,
  }
}

describe('reliableFetch', () => {
  const { url, successObj, attempts, getRetryTimes } = useUnreliableServer()

  beforeEach(() => {
    assert(attempts === 3, 'default attempts should be 3')
  })

  it('should retry default (3) amount of times', async () => {
    const [err, res] = await reliableFetch(new Request(url))
    expect(err).toBeUndefined()
    expect(await res?.json()).toEqual(successObj)
  })

  it('should retry default (3) amount of times', async () => {
    const [err, res] = await reliableFetch(new Request(url))
    expect(err).toBeUndefined()
    expect(await res?.json()).toEqual(successObj)
  })

  it(
    'should retry exponentially',
    async () => {
      const startTime = Date.now()
      vi.setSystemTime(startTime)

      const fetchPromise = reliableFetch(new Request(url), {
        backoff: (i) => 1000 * 2 ** i,
      })

      const [err, res] = await fetchPromise
      expect(err).toBeUndefined()
      expect(await res?.json()).toEqual(successObj)

      const retryTimes = getRetryTimes()
      expect(retryTimes.length).toBe(2)

      // Check if retries happened at exponential intervals
      let previousDelaySum = 0
      for (let i = 0; i < retryTimes.length; i++) {
        previousDelaySum += 1000 * 2 ** (i + 1)

        const actualDelay = retryTimes[i] - startTime
        expect(actualDelay).toBeCloseTo(previousDelaySum, -2) // Allow 1% tolerance
      }
    },
    {
      timeout: 10000,
    },
  )
})

describe('reliableFetchJson', () => {
  const successSchema = z.object({ message: z.string(), extra: z.number() })
  const successObj = { message: 'Hello World', extra: 10 }

  const { setAttempts, url, attempts } = useUnreliableServer(successObj)

  beforeEach(() => {
    assert(attempts === 3, 'default attempts should be 3')
  })

  it('should retry default (3) amount of times with correct schema', async () => {
    const [err, res] = await reliableFetchJson(successSchema, new Request(url))
    expect(err).toBeUndefined()
    expect(res).toEqual(successObj)
  })

  it('should fail fetch if exceeds default attempts', async () => {
    setAttempts(attempts + 1)

    const [err, res] = await reliableFetchJson(successSchema, new Request(url))
    expect(res).toBeUndefined()
    expect(err).not.toBeUndefined()
  })

  it('should fail fetch if schema validation fails', async () => {
    const incorrectSchema = z.object({ value: z.string(), extra: z.string() })

    const [err, res] = await reliableFetchJson(
      incorrectSchema,
      new Request(url),
    )
    expect(err).not.toBeUndefined()
    expect(err).toBeInstanceOf(z.ZodError)
    expect(res).toBeUndefined()
  })
})
