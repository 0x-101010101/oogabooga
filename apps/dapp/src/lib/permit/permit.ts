import { signTypedData } from '@wagmi/core'
import { config } from '@/components/providers/providers'
import { PERMIT_VERSION } from '@/lib/constants/constants'
import { PRIMARY_TYPE, types } from '@/lib/permit/constant'
import { splitECDSASignature } from '@/lib/utils'
import type { Domain, Eip2612Props, PermitData, PermitMessage } from '../types'

export const signGaslessPermit = async ({
  contractAddress,
  erc20Name,
  ownerAddress,
  spenderAddress,
  value,
  deadline,
  nonce,
  chainId,
}: Eip2612Props): Promise<PermitData> => {
  const domain: Domain = {
    name: erc20Name,
    chainId: chainId,
    verifyingContract: contractAddress,
    version: PERMIT_VERSION,
  }

  const message: PermitMessage = {
    owner: ownerAddress,
    spender: spenderAddress,
    value,
    nonce,
    deadline,
  }

  const signature = await signTypedData(config, {
    account: ownerAddress,
    message,
    domain,
    primaryType: PRIMARY_TYPE,
    types,
  })

  return {
    permit: { ...splitECDSASignature(signature), value, deadline },
    signatureHash: signature,
    domain,
    message,
  }
}
