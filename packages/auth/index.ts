import crypto from 'node:crypto'
import bearer from '@elysiajs/bearer'
import { Elysia } from '@oogabooga/core/elysia'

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

export const adminPanelAuth = (validHashedKeys: string[]) =>
  new Elysia()
    .use(bearer())
    .derive({ as: 'scoped' }, ({ bearer, status }) => {
      if (!bearer) {
        return status(401, 'Unauthorized')
      }
      return {
        hashedApiKey: hashApiKey(bearer),
      }
    })
    .onBeforeHandle({ as: 'scoped' }, async ({ hashedApiKey, status }) => {
      if (!validHashedKeys.includes(hashedApiKey)) {
        return status(401, 'Unauthorized')
      }
    })

export const passwordAuth = (hashedKey: string) =>
  new Elysia()
    .use(bearer())
    .derive({ as: 'scoped' }, ({ bearer, status }) => {
      if (!bearer) {
        return status(401, 'Unauthorized')
      }
      return {
        hashedApiKey: hashApiKey(bearer),
      }
    })
    .onBeforeHandle({ as: 'scoped' }, async ({ hashedApiKey, status }) => {
      if (hashedApiKey !== hashedKey) {
        return status(401, 'Unauthorized')
      }
    })
