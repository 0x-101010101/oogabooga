import {
  assert,
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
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

  const url = 'https://test.com'

  const restHandlers = [
    http.get(url, () => {
      --attemptsLeft
      if (attemptsLeft > 0) return HttpResponse.error()
      return HttpResponse.json(successObj)
    }),
  ]

  const server = setupServer(...restHandlers)

  // Start server before all tests
  beforeAll(() => {
    attemptsLeft = maxAttempts
    return server.listen({ onUnhandledRequest: 'error' })
  })

  //  Close server after all tests
  afterAll(() => server.close())

  // Reset handlers after each test `important for test isolation`
  afterEach(() => {
    return server.resetHandlers()
  })

  function setAttempts(_maxAttempts: number) {
    attemptsLeft = _maxAttempts
  }

  return {
    setAttempts,
    url,
    successObj,
    attempts: maxAttempts,
  }
}

describe('reliableFetch', () => {
  const { setAttempts, url, successObj, attempts } = useUnreliableServer()

  beforeEach(() => {
    assert(attempts === 3, 'default attempts should be 3')
  })

  it('should retry default (3) amount of times', async () => {
    const [err, res] = await reliableFetch(url)
    expect(err).toBeUndefined()
    expect(await res?.json()).toEqual(successObj)
  })

  it('should fail fetch if exceeds default attempts', async () => {
    setAttempts(attempts + 1)

    const [err, res] = await reliableFetch(url)
    expect(res).toBeUndefined()
    expect(err).not.toBeUndefined()
  })
})

describe('reliableFetchJson', () => {
  const successSchema = z.object({ message: z.string(), extra: z.number() })
  const successObj = { message: 'Hello World', extra: 10 }

  const { setAttempts, url, attempts } = useUnreliableServer(successObj)

  beforeEach(() => {
    assert(attempts === 3, 'default attempts should be 3')
  })

  it('should retry default (3) amount of times with correct schema', async () => {
    const [err, res] = await reliableFetchJson(successSchema, url)
    expect(err).toBeUndefined()
    expect(res).toEqual(successObj)
  })

  it('should fail fetch if exceeds default attempts', async () => {
    setAttempts(attempts + 1)

    const [err, res] = await reliableFetchJson(successSchema, url)
    expect(res).toBeUndefined()
    expect(err).not.toBeUndefined()
  })

  it('should fail fetch if schema validation fails', async () => {
    const incorrectSchema = z.object({ value: z.string(), extra: z.string() })

    const [err, res] = await reliableFetchJson(incorrectSchema, url)
    expect(err).not.toBeUndefined()
    expect(err).toBeInstanceOf(z.ZodError)
    expect(res).toBeUndefined()
  })
})
