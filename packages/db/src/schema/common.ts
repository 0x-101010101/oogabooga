import { bigint, customType } from 'drizzle-orm/pg-core'
import type { Address } from 'viem'

export const blockNumber = (columnName: string) =>
  bigint(columnName, { mode: 'number' })

export const address = customType<{ data: Address; driverData: string }>({
  dataType() {
    return 'varchar(42)'
  },
  toDriver(value: Address): string {
    return value as string
  },
  fromDriver(value: string): Address {
    return value as Address
  },
})

export const numericInt = customType<{
  data: bigint
  driverData: string
}>({
  dataType() {
    return 'numeric(78, 0)'
  },
  toDriver(value: bigint): string {
    return value.toString()
  },
  fromDriver(value: string): bigint {
    return BigInt(value)
  },
})

/*
  This is used only to enforce typing on queries done on goldsky created tables.
*/
export const goldskyNumericInt = customType<{
  data: bigint
  driverData: string
}>({
  dataType() {
    return 'numeric'
  },
  toDriver(value: bigint): string {
    return value.toString()
  },
  fromDriver(value: string): bigint {
    return BigInt(value)
  },
})
