import { describe, expect, it } from 'vitest'
import z from 'zod'
import { zBigInt } from '../src/schemas/bigint'

describe('zBigint', () => {
  it('should handle bad string', () => {
    const schema = zBigInt
    const res = schema.safeParse('100e')
    expect(res.success).toBe(false)
  })
  it('should handle number', () => {
    const schema = zBigInt
    const res = schema.safeParse(100)
    expect(res.success).toBe(true)
    expect(res.data).toBe(100n)
  })
  it('should handle string', () => {
    const schema = zBigInt
    const res = schema.safeParse('100')
    expect(res.success).toBe(true)
    expect(res.data).toBe(100n)
  })
  it('should handle normal bigint', () => {
    const schema = z.bigint()
    const res = schema.safeParse(100n)
    expect(res.success).toBe(true)
    expect(res.data).toBe(100n)
  })
})
