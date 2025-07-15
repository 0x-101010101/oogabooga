import { format } from 'date-fns'
import { type Address, zeroAddress } from 'viem'
import { formatLargeNumber } from '@/lib/utils'

export const formatNumberTick = (value: number, isUSD?: boolean) => {
  const formattedValue =
    value > 1000
      ? formatLargeNumber(value)
      : value.toLocaleString('en-US').replace(/,/g, ' ')

  return isUSD ? `$${formattedValue}` : formattedValue
}

export const formatDateTick = (value: string) => {
  return format(new Date(value), 'MMM dd, yyyy')
}

export const beraColors = [
  '#BFBF40',
  '#BF6A40',
  '#BF9540',
  '#7D4D36',
  '#40BFBF',
  '#40BF6A',
  '#4095BF',
  '#364D7D',
  '#40BF95',
  '#40BF40',
  '#95BF40',
  '#7D7D36',
  '#BF4040',
  '#BF40BF',
  '#6A40BF',
  '#9540BF',
  '#7D364D',
  '#40BFBF',
  '#40BF95',
  '#40BF40',
  '#95BF40',
  '#7D7D36',
]

export const hyperliquidColors = [
  '#26A69A',
  '#00BCD4',
  '#FFC107',
  '#009688',
  '#4DD0E1',
  '#4DB6AC',
  '#8BC34A',
  '#0097A7',
  '#80CBC4',
  '#2196F3',
  '#00796B',
  '#26C6DA',
  '#FF9800',
  '#006064',
  '#3F51B5',
  '#64FFDA',
]

export const buildLink = (toToken: Address) => {
  return `/?fromToken=${zeroAddress}&toToken=${toToken}&amount=1`
}

export const getRgbaColor = (hex: string, alpha: number): string => {
  const r = Number.parseInt(hex.slice(1, 3), 16)
  const g = Number.parseInt(hex.slice(3, 5), 16)
  const b = Number.parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
