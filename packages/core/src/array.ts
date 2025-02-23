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

/**
 * Splits an array into chunks of the specified size.
 * @param arr - The array to be chunked.
 * @param chunkSize - The maximum number of items per chunk.
 * @returns An array of chunks, where each chunk is an array of items.
 */
export function chunkArray<T>(arr: T[], chunkSize: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < arr.length; i += chunkSize) {
    chunks.push(arr.slice(i, i + chunkSize))
  }
  return chunks
}
