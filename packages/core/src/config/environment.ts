export function getEnvOrThrow<T = string>(
  name: string,
  defaultValue?: T,
): NonNullable<T> {
  const value = process.env[name] || defaultValue

  if (!value) {
    throw new Error(`Missing environment variable ${name}`)
  }

  return value! as NonNullable<T>
}

export function getEnv<T = string>(key: string, defaultValue: T): T

export function getEnv<T = string>(key: string): T | undefined

export function getEnv<T>(key: string, defaultValue?: T): T | undefined {
  const value = process.env[key] || defaultValue

  return value as T
}
