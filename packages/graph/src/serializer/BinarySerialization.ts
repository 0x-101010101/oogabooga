import { zBigInt } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import invariant from 'tiny-invariant'
import { type Address, type Hex, hexToBigInt, numberToHex } from 'viem'
import type { RToken } from '../tines/types'

export type ArrayLengthType = 'uint8' | 'uint16' | 'uint24' | 'uint32'

const MAX_BYTE2_VALUE = (1 << 16) - 1
const MAX_BYTE3_VALUE = (1 << 24) - 1
const MAX_BYTE4_VALUE = 2 ** 32 - 1
const MAX_BYTE8_VALUE = 2 ** 64 - 1

const INT24_SHIFT = 1 << 23
const TWO64 = 2n ** 64n
const MAX_BYTES32_BIGINT = 2n ** 256n - 1n

const textEncoder = new TextEncoder()
const textDecoder = new TextDecoder()
const floatArray = new Float64Array(1)
const floatArrayAsUint8 = new Uint8Array(floatArray.buffer)
const bigUint64Array = new BigUint64Array(255)
const bigUint64ArrayAsUint8 = new Uint8Array(bigUint64Array.buffer)

// TODO: try Uint16/32Array ot DataView instaed of manual work
export class BinWriteStream {
  data: Uint8Array
  position = 0

  constructor(primarySize = 2 ** 15) {
    this.data = new Uint8Array(primarySize)
  }

  getSerializedData(): Uint8Array {
    return this.data.subarray(0, this.position)
  }

  ensurePlace(bytes: number) {
    if (this.position + bytes <= this.data.byteLength) return
    const data = new Uint8Array(this.data.byteLength * 2)
    data.set(this.data)
    this.data = data
    this.ensurePlace(bytes)
  }

  uint8(num: number) {
    if (num > 255 || !Number.isInteger(num))
      logger.error(`uint8 serialization error ${num}`)
    this.ensurePlace(1)
    this.data[this.position++] = num
  }

  uint16(num: number) {
    if (num > MAX_BYTE2_VALUE || !Number.isInteger(num))
      logger.error(`uint16 serialization error ${num}`)
    this.ensurePlace(2)
    this.data[this.position++] = num % 256
    this.data[this.position++] = num / 256
  }

  uint24(num: number) {
    if (num > MAX_BYTE3_VALUE || !Number.isInteger(num))
      logger.error(`uint24 serialization error ${num}`)
    this.ensurePlace(3)
    this.data[this.position++] = num % 256
    num /= 256
    this.data[this.position++] = num % 256
    num /= 256
    this.data[this.position++] = num % 256
  }

  int24(num: number) {
    this.uint24(num + INT24_SHIFT)
  }

  uint32(num: number) {
    if (num > MAX_BYTE4_VALUE || !Number.isInteger(num))
      logger.error(`uint32 serialization error ${num}`)
    this.ensurePlace(4)
    for (let i = 0; i < 4; ++i) {
      this.data[this.position++] = num % 256
      num /= 256
    }
  }

  uint64(num: number) {
    if (num < 0 || num > MAX_BYTE8_VALUE || !Number.isInteger(num))
      logger.error(`uint64 serialization error ${num}`)

    this.ensurePlace(8)

    // Serializing the number into 8 bytes
    for (let i = 0; i < 8; ++i) {
      this.data[this.position++] = num % 256
      num /= 256
    }
  }

  bytes32(bytes: Hex) {
    const bigIntNumber = hexToBigInt(bytes, { size: 32 })

    invariant(
      bigIntNumber < MAX_BYTES32_BIGINT,
      'Bytes length exceeds max bigint serialization capacity',
    )

    return this.bigUInt(bigIntNumber)
  }

  float64(num: number) {
    this.ensurePlace(8)
    floatArray[0] = num
    this.data.set(floatArrayAsUint8, this.position)
    this.position += 8
  }

  bigUInt(num: bigint, debug0 = '', debug1 = '') {
    if (num < 0) {
      logger.error(
        `Serialization error: Negative bigint value ${num} ${debug0} ${debug1}`,
      )
      num = -num
    }

    const parsingResult = zBigInt.safeParse(num)

    if (!parsingResult.success) {
      logger.error(
        `Serialization error: Invalid bigint value ${String(num)} ${debug0} ${debug1}`,
      )

      throw new TypeError(
        `Input must be a valid bigint: ${parsingResult.error.message}`,
      )
    }

    let validNumber = parsingResult.data

    this.ensurePlace(2041)
    for (let i = 0; i < 255; ++i) {
      if (validNumber === 0n) {
        this.data[this.position] = i
        this.data.set(
          bigUint64ArrayAsUint8.subarray(0, 8 * i),
          this.position + 1,
        )
        this.position += 8 * i + 1
        return
      }
      bigUint64Array[i] = validNumber % TWO64
      validNumber /= TWO64
    }
    logger.error('Serialization error: too huge bigint')
    this.data[this.position] = 255
    this.position += 2041
  }

  bigInt(num: bigint) {
    if (num > 0) this.bigUInt(num)
    else {
      const pos = this.position
      this.bigUInt(-num)
      if ((this.data[pos] as number) > 127)
        logger.error('Serialization error: too huge negative bigint')
      this.data[pos] += 128
    }
  }

  str16UTF8(s: string) {
    this.ensurePlace(s.length * 4 + 2)
    const { read, written } = textEncoder.encodeInto(
      s,
      this.data.subarray(
        this.position + 2,
        this.position + 2 + Math.min(s.length * 4, MAX_BYTE2_VALUE),
      ),
    )
    if (read !== s.length)
      logger.error(
        `String serialization error: ${read} symbols were read instead of ${s.length}`,
      )
    this.uint16(written)
    this.position += written
  }

  // works slower
  // str16UTF8Buff(s: string) {
  //   const data = Buffer.from(s, 'utf8')
  //   this.ensurePlace(data.length + 2)
  //   this.uint16(data.length)
  //   this.data.set(data, this.position)
  //   this.position += data.length
  // }

  str16UTF16(s: string) {
    if (s.length >= MAX_BYTE2_VALUE) {
      logger.error(
        `String serialization error: string length is ${s.length}, will be trimmed to ${MAX_BYTE2_VALUE}`,
      )
      s = s.substring(0, MAX_BYTE2_VALUE)
    }
    const length = s.length
    this.ensurePlace(length * 2 + 2)
    this.data[this.position++] = length % 256
    this.data[this.position++] = length / 256
    for (let i = 0; i < length; ++i) {
      const code = s.charCodeAt(i)
      this.data[this.position++] = code % 256
      this.data[this.position++] = code / 256
    }
  }

  str16(s: string) {
    return this.str16UTF8(s) // should be faster
  }

  // addressCompact(s: string) {
  //   if (s.length === 42) {
  //     this.uint32(parseInt(s.substring(2, 10)))
  //     this.uint32(parseInt(s.substring(10, 18)))
  //     this.uint32(parseInt(s.substring(18, 26)))
  //     this.uint32(parseInt(s.substring(26, 34)))
  //     this.uint32(parseInt(s.substring(34, 42)))
  //   }
  // }

  // not compact, but fast
  address(s: string) {
    this.ensurePlace(40)
    if (s.length !== 42) s = `0x${s.substring(2).padStart(40, '0')}`
    const { read, written } = textEncoder.encodeInto(
      s.substring(2),
      this.data.subarray(this.position, this.position + 40),
    )
    if (read !== 40 || written !== 40)
      logger.error(
        `Address serialization error: ${read} symbols were read instead of 40`,
      )
    this.position += written
  }

  reserveUint16(): number {
    this.ensurePlace(2)
    const position = this.position
    this.position += 2
    return position
  }

  setLengthUint16(position: number) {
    const value = this.position - position - 2
    if (value > MAX_BYTE2_VALUE || !Number.isInteger(value))
      logger.error(`uint16 serialization error ${value}`)
    this.data[position] = value % 256
    this.data[position + 1] = value / 256
  }

  bool(value: boolean) {
    this.uint8(value ? 1 : 0)
  }

  tokenIndex(index: number) {
    this.uint24(index)
  }

  token(tokenIndexMap: Map<string, number>, tokenOrAddress: RToken | string) {
    const address =
      typeof tokenOrAddress === 'string'
        ? tokenOrAddress
        : tokenOrAddress.address
    const index = tokenIndexMap.get(address)
    if (index === undefined) {
      throw new Error(`Serialization error: token not found ${address}`)
    }
    this.tokenIndex(index)
  }
}

export class BinReadStream {
  data: Uint8Array
  position = 0

  constructor(data: Uint8Array) {
    this.data = data
  }

  restBytes(): number {
    return this.data.byteLength - this.position
  }

  ensurePlace(bytes: number) {
    if (this.position + bytes <= this.data.byteLength) return
    throw new Error('Out of stream')
  }

  skip(bytes: number) {
    this.ensurePlace(bytes)
    this.position += bytes
  }

  uint8(): number {
    this.ensurePlace(1)
    return this.data[this.position++] as number
  }

  uint16(): number {
    this.ensurePlace(2)
    const low = this.data[this.position++] as number
    const high = this.data[this.position++] as number
    return low + 256 * high
  }

  uint24(): number {
    this.ensurePlace(3)
    const byte0 = this.data[this.position++] as number
    const byte1 = this.data[this.position++] as number
    const byte2 = this.data[this.position++] as number
    return byte0 + 256 * (byte1 + 256 * byte2)
  }

  int24(): number {
    return this.uint24() - INT24_SHIFT
  }

  uint32(): number {
    this.ensurePlace(4)
    const byte0 = this.data[this.position++] as number
    const byte1 = this.data[this.position++] as number
    const byte2 = this.data[this.position++] as number
    const byte3 = this.data[this.position++] as number
    return byte0 + 256 * (byte1 + 256 * (byte2 + 256 * byte3))
  }

  uint64(): number {
    this.ensurePlace(8)

    let result = 0
    for (let i = 0; i < 8; ++i) {
      result += (this.data[this.position++] as number) * 256 ** i
    }

    return result
  }

  float64(): number {
    this.ensurePlace(8)
    floatArrayAsUint8.set(this.data.subarray(this.position, this.position + 8))
    this.position += 8
    return floatArray[0] as number
  }

  bytes32(): Hex {
    const hexAsBigInt = this.bigUInt()

    return numberToHex(hexAsBigInt, { size: 32 })
  }

  bigUInt(): bigint {
    const len = this.uint8()
    this.ensurePlace(len * 8)
    bigUint64ArrayAsUint8.set(
      this.data.subarray(this.position, this.position + len * 8),
    )
    let res = 0n
    for (let i = len - 1; i >= 0; --i) {
      res *= TWO64
      res += bigUint64Array[i] as bigint
    }
    this.position += len * 8
    return res
  }

  bigInt(): bigint {
    const lenOrig = this.uint8()
    const len = lenOrig & 127
    this.ensurePlace(len * 8)
    bigUint64ArrayAsUint8.set(
      this.data.subarray(this.position, this.position + len * 8),
    )
    let res = 0n
    for (let i = len - 1; i >= 0; --i) {
      res *= TWO64
      res += bigUint64Array[i] as bigint
    }
    this.position += len * 8
    return len === lenOrig ? res : -res
  }

  str16UTF8(): string {
    const len = this.uint16()
    this.ensurePlace(len)
    this.position += len
    return textDecoder.decode(
      this.data.subarray(this.position - len, this.position),
    )
  }

  str16UTF16(): string {
    const len = this.uint16()
    this.ensurePlace(len)
    const charCodes: number[] = new Array(len)
    for (let i = 0; i < len; ++i) {
      const low = this.data[this.position++] as number
      const high = this.data[this.position++] as number
      charCodes[i] = low + 256 * high
    }
    return String.fromCharCode(...charCodes)
  }

  str16(): string {
    return this.str16UTF8()
  }

  address(): Address {
    this.ensurePlace(40)
    this.position += 40
    return `0x${textDecoder.decode(
      this.data.subarray(this.position - 40, this.position),
    )}`
  }

  bool(): boolean {
    return this.uint8() > 0
  }

  tokenIndex(): number {
    return this.uint24()
  }

  token(tokensArray: RToken[]): RToken {
    const index = this.tokenIndex()
    const token = tokensArray[index]
    if (!token) {
      throw new Error(
        `Deserialization error: token index ${index} out of bounds`,
      )
    }
    return token
  }
}
