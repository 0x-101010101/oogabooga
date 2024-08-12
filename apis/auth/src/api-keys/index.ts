import crypto from 'node:crypto'

export const createApiKey = async () => {
  const apiKey = crypto.randomBytes(32).toString('base64url')
  return {
    plain: apiKey,
    hashed: hashApiKey(apiKey),
  }
}

export const hashApiKey = (apiKey: string) => {
  const hasher = new Bun.CryptoHasher('sha512-256')
  hasher.update(apiKey)
  return hasher.digest('base64')
}

export const verifyApiKey = (apiKey: string, hashedApiKey: string) => {
  return hashApiKey(apiKey) === hashedApiKey
}
