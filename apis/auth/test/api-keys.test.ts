import { describe, expect, test } from 'bun:test'
import { createApiKey, verifyApiKey } from '@oogabooga/auth'

describe('API Key Creation', () => {
  test('Keys created and verified as plain text', async () => {
    const { plain, hashed } = await createApiKey()
    expect(await verifyApiKey(plain, hashed)).toBe(true)
  })
})
