import type { ChainLiquidityProviders } from '../../src/router/liquidity-providers/index.js'
import {
  BinReadStream,
  BinWriteStream,
} from '../../src/serializer/BinarySerialization.js'
import type {
  DeserializationContext,
  SerializationContext,
} from '../../src/serializer/types.js'
import type { RPool, RToken } from '../../src/tines/index.js'

function stringifyWithBigints(obj: unknown): string {
  return JSON.stringify(obj, (_key, value) => {
    if (typeof value === 'bigint') {
      return value.toString()
    }
    return value
  })
}

interface PoolWithSerialize {
  serialize(ctx: SerializationContext): void
}

export function testPoolSerializationRoundTrip<T extends RPool>(
  pool: T,
  PoolClass: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    new (...args: any[]): T
    deserialize(ctx: DeserializationContext): T
  },
  liquidityProvider: ChainLiquidityProviders = 'test' as ChainLiquidityProviders,
): {
  success: boolean
  original: T
  deserialized: T
  errors: string[]
} {
  const errors: string[] = []

  // Step 1: Create token index map
  const tokenSet = new Set<string>()
  tokenSet.add(pool.token0.address)
  tokenSet.add(pool.token1.address)
  const tokenArray = Array.from(tokenSet)
  const tokenIndex = new Map<string, number>()
  tokenArray.forEach((addr, idx) => {
    tokenIndex.set(addr, idx)
  })

  // Step 2: Serialize the pool
  const writeStream = new BinWriteStream()
  const serializationCtx: SerializationContext = {
    stream: writeStream,
    tokenIndex,
    liquidityProvider,
  }

  try {
    const poolWithSerialize = pool as unknown as PoolWithSerialize
    if (typeof poolWithSerialize.serialize !== 'function') {
      errors.push('Pool does not have serialize method')
      return {
        success: false,
        original: pool,
        deserialized: pool,
        errors,
      }
    }
    poolWithSerialize.serialize(serializationCtx)
  } catch (error) {
    errors.push(`Serialization failed: ${error}`)
    return {
      success: false,
      original: pool,
      deserialized: pool,
      errors,
    }
  }

  const serializedData = writeStream.getSerializedData()

  const readStream = new BinReadStream(serializedData)
  const deserializedLiquidityProvider =
    readStream.str16() as ChainLiquidityProviders
  readStream.uint8()

  const tokensArray: RToken[] = []
  tokenArray.forEach((addr) => {
    const token = addr === pool.token0.address ? pool.token0 : pool.token1
    tokensArray.push(token)
  })

  const deserializationCtx: DeserializationContext = {
    stream: readStream,
    tokensArray,
    liquidityProvider: deserializedLiquidityProvider,
  }

  let deserializedPool: T
  try {
    deserializedPool = PoolClass.deserialize(deserializationCtx)
  } catch (error) {
    errors.push(`Deserialization failed: ${error}`)
    return {
      success: false,
      original: pool,
      deserialized: pool,
      errors,
    }
  }

  // Step 4: Compare pools by stringifying with bigint conversion
  const poolValues = pool.getBaseSerializableValues()
  const deserializedPoolValues = deserializedPool.getBaseSerializableValues()
  const originalStr = stringifyWithBigints(poolValues)
  const deserializedStr = stringifyWithBigints(deserializedPoolValues)

  if (originalStr !== deserializedStr) {
    errors.push(
      `Pool values mismatch:\nOriginal: ${originalStr}\nDeserialized: ${deserializedStr}`,
    )
  }

  return {
    success: errors.length === 0,
    original: pool,
    deserialized: deserializedPool,
    errors,
  }
}
