import type { Address, Hex } from 'viem'

export type PriceWatcherAssetUpdate = {
  asset: Address
  feedId: string
  price: number
}

export type PriceWatcherCbParam = {
  updatedAssets: PriceWatcherAssetUpdate[]
  updatedFeeData: Hex
}

export type CallbackType<cbParam, cbReturn> = (p: cbParam) => cbReturn

export interface Price {
  price: string
  conf: string
  expo: number
  publish_time: number
}

export interface EmaPrice {
  price: string
  conf: string
  expo: number
  publish_time: number
}

export interface Metadata {
  slot: number
  proof_available_time: number
  prev_publish_time: number
}

export interface Asset {
  id: string
  price: Price
  ema_price: EmaPrice
  metadata: Metadata
}

export interface Binary {
  encoding: string
  data: string[]
}

export interface PriceRes {
  binary: Binary
  parsed: Asset[]
}
