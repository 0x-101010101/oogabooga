/**
 * Gets the combination of all possible pairs of elements from single array.
 * @param arr
 * @returns
 */
export function combinePairs<T>(arr: T[]): [T, T][] {
  const result: [T, T][] = []

  for (let i = 0; i < arr.length - 1; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      // Guaranteed to be non-null
      result.push([arr[i]!, arr[j]!])
    }
  }

  return result
}
