import { SM_SCREEN_WIDTH, XL_2_SCREEN_WIDTH } from '@/lib/constants'
import type { Token } from '@/lib/types'
import type { DefaultError } from '@tanstack/query-core'
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { Address } from 'viem'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// rounds amount to integer, 2 decimals if its 123.123123 or - 123.123123, to significantFigures = 3 if its 0.000023423423 -> 0.0000234
export const roundAmount = (
  amount: number | string | undefined,
  significantFigures = 3,
): number => {
  if (!amount) return 0

  const numAmount = Number(amount)

  if (Number.isInteger(numAmount)) return numAmount

  if (numAmount > -1 && numAmount < 1) {
    const multiplier =
      10 **
      (significantFigures - Math.floor(Math.log10(Math.abs(numAmount))) - 1)

    return Math.round(numAmount * multiplier) / multiplier
  }

  return Math.round(numAmount * 100) / 100
}
export const getImageSize = (pageHeight: number, pageWidth: number) => {
  if (pageWidth > SM_SCREEN_WIDTH) {
    if (pageWidth > XL_2_SCREEN_WIDTH) {
      return Math.round(pageHeight / 2)
    } else {
      return 300
    }
  } else {
    return 200
  }
}

export const formatNumber = (number: number) => {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2 }).format(
    number,
  )
}
