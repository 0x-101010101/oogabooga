import { DEFAULT_CHAIN_ID } from '@/lib/constants'
import { useAccount } from 'wagmi'

export const useConnectedAccount = () => {
  const { address, chainId } = useAccount()

  return { isConnected: !!address && chainId === DEFAULT_CHAIN_ID }
}
