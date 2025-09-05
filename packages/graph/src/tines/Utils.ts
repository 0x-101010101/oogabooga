import { logger } from '@oogabooga/core/logger'
import invariant from 'tiny-invariant'

export function ASSERT(f: () => boolean, t?: string) {
  if (process.env['NODE_ENV'] !== 'production') {
    if (!f() && t) logger.error(t, new Error(t))
  }
}

let DEBUG_MODE = false
export function DEBUG(f: () => unknown) {
  if (DEBUG_MODE) f()
}
export function DEBUG_MODE_ON(on: boolean) {
  DEBUG_MODE = on
}

export function closeValues(
  a: number,
  b: number,
  accuracy: number,
  logInfoIfFalse = '',
): boolean {
  if (accuracy === 0) return a === b
  if (Math.abs(a) < 1 / accuracy) return Math.abs(a - b) <= 10
  if (Math.abs(b) < 1 / accuracy) return Math.abs(a - b) <= 10
  const res = Math.abs(a / b - 1) < accuracy
  if (!res) {
    logger.info('Expected close: ', a, b, accuracy, logInfoIfFalse)
    // debugger
  }
  return res
}

export function calcSquareEquation(
  a: number,
  b: number,
  c: number,
): [number, number] {
  const D = b * b - 4 * a * c
  invariant(D >= 0, `Discriminant is negative! ${a} ${b} ${c}`)
  const sqrtD = Math.sqrt(D)
  return [(-b - sqrtD) / 2 / a, (-b + sqrtD) / 2 / a]
}

// returns such x > 0 that f(x) = out or 0 if there is no such x or f defined not everywhere
// hint - approximation of x to spead up the algorithm
// f assumed to be continues monotone growth function defined everywhere
export function revertPositive(
  f: (x: number) => number,
  out: number,
  hint = 1,
) {
  try {
    if (out <= f(0)) return 0
    let min
    let max
    if (f(hint) > out) {
      min = hint / 2
      while (f(min) > out) min /= 2
      max = min * 2
    } else {
      max = hint * 2
      while (f(max) < out) max *= 2
      min = max / 2
    }

    while (max / min - 1 > 1e-4) {
      const x0: number = (min + max) / 2
      const y0 = f(x0)
      if (out === y0) return x0
      if (out < y0) max = x0
      else min = x0
    }
    return (min + max) / 2
  } catch (_e) {
    return 0
  }
}

export function getBigInt(value: number): bigint {
  const v = Math.abs(value)
  if (v < Number.MAX_SAFE_INTEGER) return BigInt(Math.round(value))

  const exp = Math.floor(Math.log(v) / Math.LN2)
  invariant(exp >= 51, 'Internal Error 314')
  const shift = exp - 51
  const mant = Math.round(v / 2 ** shift)
  const res = BigInt(mant) * 2n ** BigInt(shift)
  return value > 0 ? res : res * -1n
}

export function fastArrayMerge<T>(
  base: [number, T][],
  ins: [number, T][],
): [number, T][] {
  if (base.length === 0) {
    return ins.sort((a, b) => a[0] - b[0])
  }
  // Now base is not empty

  for (let i = ins.length - 1; i >= 0; --i) {
    const value = (ins[i] as [number, T])[0]
    let low = 0
    let up = base.length
    while (low < up) {
      const middle = (low + up) >> 1
      const diff = (base[middle] as [number, T])[0] - value
      if (diff > 0) up = middle
      else if (diff < 0) low = middle + 1
      else {
        low = middle
        break
      }
    }
    base.splice(low, 0, ins[i] as [number, T])
  }
  return base
}

export function insertSortByConfidence<T extends { confidence: number }>(
  arr: T[],
  item: T,
  maxLen?: number,
) {
  let left = 0
  let right = arr.length
  while (left < right) {
    const mid = (left + right) >> 1
    if (arr[mid]!.confidence < item.confidence) left = mid + 1
    else right = mid
  }
  arr.splice(left, 0, item)
  if (maxLen !== undefined && arr.length > maxLen) arr.length = maxLen
}

export function mergeSortByConfidence<T extends { confidence: number }>(
  a: T[],
  b: T[],
): T[] {
  const result: T[] = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i]!.confidence < b[j]!.confidence) {
      result.push(a[i]!)
      i++
    } else {
      result.push(b[j]!)
      j++
    }
  }
  while (i < a.length) {
    result.push(a[i]!)
    i++
  }
  while (j < b.length) {
    result.push(b[j]!)
    j++
  }
  return result
}

/**
 * Taken from: https://stackoverflow.com/questions/42919469/efficient-way-to-implement-priority-queue-in-javascript
 */
export class PriorityQueue<T> {
  _heap: T[]
  _comparator: (a: T, b: T) => boolean

  constructor(comparator = (a: T, b: T) => a > b) {
    this._heap = []
    this._comparator = comparator
  }
  size() {
    return this._heap.length
  }
  isEmpty() {
    return this.size() === 0
  }
  peek(): T | undefined {
    return this._heap[this.top]
  }
  push(...values: T[]) {
    values.forEach((value) => {
      this._heap.push(value)
      this._siftUp()
    })
    return this.size()
  }
  pop(): T | undefined {
    const poppedValue = this.peek()
    const bottom = this.size() - 1
    if (bottom > this.top) {
      this._swap(this.top, bottom)
    }
    this._heap.pop()
    this._siftDown()
    return poppedValue
  }
  replace(value: T) {
    const replacedValue = this.peek()
    this._heap[this.top] = value
    this._siftDown()
    return replacedValue
  }

  private top = 0
  private parent(i: number) {
    return ((i + 1) >>> 1) - 1
  }
  private left(i: number) {
    return (i << 1) + 1
  }
  private right(i: number) {
    return (i + 1) << 1
  }

  private _greater(i: number, j: number) {
    return this._comparator(this._heap[i], this._heap[j])
  }
  private _swap(i: number, j: number) {
    ;[this._heap[i], this._heap[j]] = [this._heap[j], this._heap[i]]
  }
  private _siftUp() {
    let node = this.size() - 1
    while (node > this.top && this._greater(node, this.parent(node))) {
      this._swap(node, this.parent(node))
      node = this.parent(node)
    }
  }
  private _siftDown() {
    let node = this.top
    while (
      (this.left(node) < this.size() && this._greater(this.left(node), node)) ||
      (this.right(node) < this.size() && this._greater(this.right(node), node))
    ) {
      const maxChild =
        this.right(node) < this.size() &&
        this._greater(this.right(node), this.left(node))
          ? this.right(node)
          : this.left(node)
      this._swap(node, maxChild)
      node = maxChild
    }
  }
}
