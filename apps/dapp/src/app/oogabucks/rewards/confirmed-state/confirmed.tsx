import Claim from '@/app/oogabucks/rewards/confirmed-state/claim'
import SuccessfullyClaimed from '@/app/oogabucks/rewards/confirmed-state/successfully-claimed'
import ObLoader from '@/components/ob-loader/ob-loader'
import { CONFIG } from '@/config/env'
import { OOGA_BUCK_DISTRIBUTOR_ABI } from '@/lib/abi/ooga-buck-distributor'
import type { Signature } from '@oogabooga/oogabucks-api/src/type'
import { stringToHex } from 'viem'
import { useAccount, useReadContract } from 'wagmi'

type ConfirmedProps = {
  code: string
  calldata: Signature
}

const Confirmed = ({ code, calldata }: ConfirmedProps) => {
  const { address } = useAccount()
  const { data, isFetching } = useReadContract({
    abi: OOGA_BUCK_DISTRIBUTOR_ABI,
    address: CONFIG.OOGA_BUCKS_DISTRIBUTOR,
    functionName: 'usedCodes',
    args: [stringToHex(code)],
  })

  if (isFetching) return <ObLoader />

  if (address === data) return <SuccessfullyClaimed />

  return <Claim calldata={calldata} />
}

export default Confirmed
