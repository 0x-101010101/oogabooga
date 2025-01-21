import { logger } from '@oogabooga/core/logger'

export const DEFAULT_TIMEOUT = 30 * 1000

export const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
}

export const delay = async (ms: number) =>
  new Promise((res) => setTimeout(res, ms))

export async function repeatAsync<RetType>(
  times: number,
  delayBetween: number,
  action: () => Promise<RetType>,
  failed: (e?: unknown) => void,
  print?: string,
) {
  let lastException
  for (let i = 0; i < times; ++i) {
    try {
      const ret = await action()
      if (print && i > 0) logger.info(`attemps ${print}: ${i + 1}`)
      return ret
    } catch (e) {
      lastException = e
      if (delayBetween) await delay(delayBetween)
    }
  }
  failed(lastException)
}

export async function repeat<RetType>(
  times: number,
  action: () => Promise<RetType>,
): Promise<RetType> {
  for (let i = 0; i < times - 1; ++i) {
    try {
      return await action()
    } catch (_e) {
      // skip
    }
  }
  return await action()
}

export const fetchWithTimeout = async (
  url: string,
  options: RequestInit,
  timeout: number,
) => {
  const controller = new AbortController()
  const signal = controller.signal

  const timeoutId = setTimeout(() => controller.abort(), timeout)

  try {
    const response = await fetch(url, { ...options, signal })
    clearTimeout(timeoutId)
    return response
  } catch (error) {
    clearTimeout(timeoutId)
    throw error
  }
}

export const get = async <T = unknown>(
  url: string,
  config?: RequestInit,
): Promise<{ response: Response; result: T }> => {
  try {
    const response = await fetchWithTimeout(
      url,
      {
        method: 'GET',
        headers: {
          ...DEFAULT_HEADERS,
          ...config?.headers,
        },
        ...config,
      },
      DEFAULT_TIMEOUT,
    )

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`)
    }

    const result = (await response.json()) as T
    return { response, result }
  } catch (error: any) {
    throw new Error(error)
  }
}

export const stream = async (
  url: string,
  config?: RequestInit,
): Promise<ReadableStreamDefaultReader<any>> => {
  try {
    const response = await fetchWithTimeout(
      url,
      {
        method: 'GET',
        headers: {
          ...DEFAULT_HEADERS,
          ...config?.headers,
        },
        ...config,
      },
      DEFAULT_TIMEOUT,
    )

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`)
    }

    if (!response?.body || typeof response.body.getReader !== 'function') {
      throw new Error(
        'Response body is not streamable or getReader is not available',
      )
    }
    return response.body.getReader() as ReadableStreamDefaultReader<any>
  } catch (error: any) {
    throw new Error(error)
  }
}

export const post = async <T = unknown, D = any>(
  url: string,
  data?: D,
  config?: RequestInit,
): Promise<T> => {
  try {
    const response = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: {
          ...DEFAULT_HEADERS,
          ...config?.headers,
        },
        body: JSON.stringify(data),
        ...config,
      },
      DEFAULT_TIMEOUT,
    )

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`)
    }

    return (await response.json()) as T
  } catch (error: any) {
    throw new Error(error)
  }
}
