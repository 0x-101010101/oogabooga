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

export interface PythPriceResponse {
  binary: Binary
  parsed: Asset[]
}
