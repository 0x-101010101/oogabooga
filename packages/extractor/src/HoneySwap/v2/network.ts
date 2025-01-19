const DEFAULT_TIMEOUT = 30 * 1000

const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
}

const fetchWithTimeout = async (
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
