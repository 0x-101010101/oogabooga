import { describe, expect, it } from 'vitest'
import { combinePairs } from '../src/array'

describe('combineSelfPairs', () => {
  it('should combine pairs of elements when multiple items', () => {
    const arr = [1, 2, 3]
    const result = combinePairs(arr)
    console.log(result)
    expect(result).toEqual([
      [1, 2],
      [1, 3],
      [2, 3],
    ])
  })

  it('should return an empty array for an empty input', () => {
    const arr: number[] = []
    const result = combinePairs(arr)
    expect(result).toEqual([])
  })

  it('should return empty when single element', () => {
    const arr: number[] = [1]
    const result = combinePairs(arr)
    expect(result).toEqual([])
  })
})
