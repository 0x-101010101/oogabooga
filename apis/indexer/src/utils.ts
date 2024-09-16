export function getEnv<T = string, U = T>(
  key: string,
  defaultValue?: U,
): U | T {
  const value = process.env[key]
  if (value !== undefined) {
    return value as T
  }
  if (defaultValue !== undefined) {
    return defaultValue
  }
  throw new Error(`${key} not set`)
}
