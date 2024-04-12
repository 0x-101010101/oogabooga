import { describe, expect, test } from 'bun:test'
import { createApiKey, verifyApiKey } from '~/api-keys'

describe('API Key Creation', () => {
  test('Keys created and verified as plain text', async () => {
    const { plain, hashed } = await createApiKey()
    expect(await verifyApiKey(plain, hashed)).toBe(true)
  })
})
