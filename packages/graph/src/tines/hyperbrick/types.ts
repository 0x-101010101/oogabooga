export type Bin = {
  id: number
  priceQ128x128: bigint
  reserveX: bigint
  reserveY: bigint
  nextForY: number
  nextForX: number
}

export type BinMap = {
  [x: number]: Bin
}

export type BinRecord = Record<number, Record<number, number | bigint>>
