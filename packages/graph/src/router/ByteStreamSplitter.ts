import { bytesToHex, type Hex, hexToBytes } from 'viem'

export class SplitByteStream {
  static splitBytes(hexData: string): [Uint8Array[], number] {
    const normalizedHex = hexData.startsWith('0x') ? hexData : `0x${hexData}`
    const largeData = hexToBytes(normalizedHex as `0x${string}`)
    const originalLength = largeData.length

    const padding = (32 - (largeData.length % 32)) % 32
    const paddedData = new Uint8Array(largeData.length + padding)
    paddedData.set(largeData, 0)

    const numChunks = paddedData.length / 32
    const chunks: Uint8Array[] = []
    for (let i = 0; i < numChunks; i++) {
      const chunk = paddedData.slice(i * 32, (i + 1) * 32)
      chunks.push(chunk)
    }

    return [chunks, originalLength]
  }

  static joinBytes(chunks: Uint8Array[], originalLength: number): string {
    const result = new Uint8Array(originalLength)
    let offset = 0
    for (const chunk of chunks) {
      const bytesToCopy = Math.min(32, originalLength - offset)
      result.set(chunk.slice(0, bytesToCopy), offset)
      offset += bytesToCopy
      if (offset >= originalLength) break
    }
    return bytesToHex(result)
  }

  static joinBytesHex(chunks: Uint8Array[], originalLength: number): Hex {
    const result = new Uint8Array(originalLength)
    let offset = 0
    for (const chunk of chunks) {
      const bytesToCopy = Math.min(32, originalLength - offset)
      result.set(chunk.slice(0, bytesToCopy), offset)
      offset += bytesToCopy
      if (offset >= originalLength) break
    }
    return bytesToHex(result)
  }
}
