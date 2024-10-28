import { concat, numberToHex, verifyTypedData } from 'viem'
import { logger } from '../logger'
import type { PermitReqData } from './types.ts'

export async function isValidPermitSignature(permitData: PermitReqData) {
  if (!permitData) {
    return false
  }

  const {
    domain,
    message,
    permit: { r, s, v },
  } = permitData

  const signatureHash = concat([r, s, numberToHex(v)])

  try {
    return await verifyTypedData({
      address: message.owner,
      domain,
      primaryType: 'Permit',
      message,
      signature: signatureHash,
      types: {
        Permit: [
          {
            name: 'owner',
            type: 'address',
          },
          {
            name: 'spender',
            type: 'address',
          },
          {
            name: 'value',
            type: 'uint256',
          },
          {
            name: 'nonce',
            type: 'uint256',
          },
          {
            name: 'deadline',
            type: 'uint256',
          },
        ],
      },
    })
  } catch (e) {
    logger.error('Error verifying type data', e)
    return false
  }
}
