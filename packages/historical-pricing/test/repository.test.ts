import { coreSchema, createCoreDb, eq, inArray } from '@oogabooga/database'
import { ChainId } from '@oogabooga/graph'
import { type Address, zeroAddress } from 'viem'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { PriceHistoryRepository } from '../src/repository'
import type { PriceDataEntry } from '../src/types'

const priceDataEntries: PriceDataEntry[] = [
  {
    address: zeroAddress,
    block_number: '12345789108',
    price: '2001',
    chain_id: ChainId.BERACHAIN_BARTIO.toString(),
    timestamp: new Date(),
    created_at: new Date(),
  },
]

const priceDataMultipleEntries: PriceDataEntry[] = [
  {
    address: '0x',
    block_number: '12345789109',
    price: '2001',
    chain_id: ChainId.BERACHAIN_BARTIO.toString(),
    timestamp: new Date(),
    created_at: new Date(),
  },
  {
    address: '0xAddress5',
    block_number: '123457891010',
    price: '3001',
    chain_id: ChainId.BERACHAIN_BARTIO.toString(),
    timestamp: new Date(),
    created_at: new Date(),
  },
]

const priceDataSameBlockNumber: PriceDataEntry[] = [
  {
    address: '0xAddress3',
    block_number: '12345789108',
    price: '5001',
    chain_id: ChainId.BERACHAIN_BARTIO.toString(),
    timestamp: new Date(),
    created_at: new Date(),
  },
  {
    address: '0xAddress4',
    block_number: '12345789108',
    price: '6001',
    chain_id: ChainId.BERACHAIN_BARTIO.toString(),
    timestamp: new Date(),
    created_at: new Date(),
  },
]

// should only run locally not on PR
describe.skip('PriceHistoryRepository Integration Tests', () => {
  let repo: PriceHistoryRepository

  const testAssets = [
    zeroAddress,
    '0x',
    '0xAddress1',
    '0xAddress2',
    '0xAddress3',
    '0xAddress4',
    '0xAddress5',
    '0xNewAddress',
  ]

  beforeAll(async () => {
    repo = new PriceHistoryRepository(
      createCoreDb(''),
      ChainId.BERACHAIN_BARTIO,
    )
  })

  afterEach(async () => {
    await repo.db
      .delete(coreSchema.priceData)
      .where(inArray(coreSchema.priceData.address, testAssets as Address[]))
    await repo.db
      .delete(coreSchema.assets)
      .where(inArray(coreSchema.assets.address, testAssets as Address[]))
  })

  it('should insert a single price entry correctly', async () => {
    await repo.addTablesData([priceDataEntries[0]] as any)

    const insertedData = await repo.db
      .select()
      .from(coreSchema.priceData)
      .where(eq(coreSchema.priceData.address, zeroAddress))

    expect(insertedData.length).toBe(1)
    expect(insertedData[0].price.toString()).toBe('2001')
    expect(insertedData[0].block_number).toBe('12345789108')
  })

  it('should insert multiple price entries correctly', async () => {
    await repo.addTablesData(priceDataMultipleEntries as any)

    const insertedData = await repo.db
      .select()
      .from(coreSchema.priceData)
      .where(
        inArray(coreSchema.priceData.block_number, [
          '12345789109',
          '123457891010',
        ]),
      )

    expect(insertedData.length).toBe(priceDataMultipleEntries.length)

    priceDataMultipleEntries.forEach((entry) => {
      const foundEntry = insertedData.find(
        (data) => data.block_number === entry.block_number.toString(),
      )
      expect(foundEntry).toBeDefined()
      expect(foundEntry?.price.toString()).toBe(entry.price.toString())
    })
  })

  it('should handle duplicate block numbers by inserting correctly', async () => {
    await repo.addTablesData(priceDataSameBlockNumber as any)
    const insertedData = await repo.db
      .select()
      .from(coreSchema.priceData)
      .where(inArray(coreSchema.priceData.block_number, ['12345789108']))

    expect(insertedData.length).toBe(2)
    expect(insertedData[0].block_number).toBe('12345789108')
  })

  it('should create an asset when address does not exist', async () => {
    const newPriceData: PriceDataEntry = {
      address: '0xNewAddress',
      block_number: '12345789110',
      price: '7001',
      chain_id: ChainId.BERACHAIN_BARTIO.toString(),
      timestamp: new Date(),
      created_at: new Date(),
    }

    const existingAssetsBefore = await repo.db
      .select()
      .from(coreSchema.assets)
      .where(eq(coreSchema.assets.address, '0xNewAddress'))
    expect(existingAssetsBefore.length).toBe(0)

    await repo.addTablesData([newPriceData] as any)
    const existingAssetsAfter = await repo.db
      .select()
      .from(coreSchema.assets)
      .where(eq(coreSchema.assets.address, '0xNewAddress'))
    expect(existingAssetsAfter.length).toBe(1)

    const insertedPriceData = await repo.db
      .select()
      .from(coreSchema.priceData)
      .where(eq(coreSchema.priceData.address, '0xNewAddress'))

    expect(insertedPriceData.length).toBe(1)
    expect(insertedPriceData[0].price.toString()).toBe(7001n.toString())
  })
})
