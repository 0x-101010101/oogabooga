import CopyLabel from '@/components/copy-label/copy-label'
import ExplorerLink from '@/components/explorer-link/explorer-link'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { formatAddressString } from '@/lib/utils'
import type { Address } from 'viem'
import { useChainId, useEnsName } from 'wagmi'

type ExplorerCopyAddressProps = {
  address: Address
}

const ExplorerCopyAddress = ({ address }: ExplorerCopyAddressProps) => {
  const chainId = useChainId()

  const { data: ensName } = useEnsName({
    address,
    chainId: chainId ?? DEFAULT_CHAIN_ID,
  })

  console.log({ ensName, address })

  return (
    <div className="flex flex-row gap-1">
      <p className="text-[14px] font-medium">
        {ensName ? ensName : formatAddressString(address)}
      </p>
      <CopyLabel
        contentToCopy={address}
        copyIconSize={10}
        successMessage="From address copied to clipboard"
      />
      <ExplorerLink address={address} iconSize={13} isAddress />
    </div>
  )
}

export default ExplorerCopyAddress
