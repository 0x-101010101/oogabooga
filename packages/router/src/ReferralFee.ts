const referralFees = {
  // Gummi
  4242424242: 0.005,
  // Add more fees here
} as const satisfies Record<number, number>

type ReferralFeeId = keyof typeof referralFees

export function getReferralFee(code: number): number {
  // Safe type cast
  return referralFees[code as ReferralFeeId] || 0
}
