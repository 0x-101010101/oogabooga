const referralFees = {
  // Gummi
  4242424242: 0.005, // 0.5%
  // Bulla:
  2148000000: 0.001, // 0.1%
  // Add more fees here
  2148000001: 0.01, // 1%
} as const satisfies Record<number, number>

type ReferralFeeId = keyof typeof referralFees

export function getReferralFee(code: number): number {
  // Safe type cast
  return referralFees[code as ReferralFeeId] || 0
}
