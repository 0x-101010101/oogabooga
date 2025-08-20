'use client'

import { ConnectButton, useAccountModal } from '@rainbow-me/rainbowkit'
import { switchChain } from '@wagmi/core'
import Image from 'next/image'
import { useEffect, useMemo } from 'react'
import { type Chain, extractChain } from 'viem'
import { useEnsName } from 'wagmi'
import { Wallet } from '@/components/imgs/wallet'
import { appChains, config } from '@/components/providers/providers'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { DEFAULT_CHAIN, DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { BERANAMES_DOMAIN_END } from '@/lib/constants/constants'
import { logger } from '@/lib/pino'
import type { AllowedChainID } from '@/lib/types'
import { isBeraChain } from '@/lib/utils'

type ObConnectButtonProps = {
  showNativeBalance?: boolean
  buttonClassName?: string
  connectedButtonClasses?: string
  fullWidth?: boolean
  label?: string
  hideTextXs?: boolean
  wrongNetworkLabel?: string
  customChainIds?: AllowedChainID[]
}

// Helper components moved outside main component
const ConnectWalletButton = ({
  onConnect,
  buttonClasses,
  shouldShowWalletIcon,
  hideTextXs,
}: {
  onConnect: () => void
  buttonClasses: string
  shouldShowWalletIcon: boolean
  hideTextXs?: boolean
}) => (
  <Button size="sm" className={buttonClasses} onClick={onConnect}>
    {shouldShowWalletIcon && (
      <Wallet
        width={20}
        height={20}
        className="xl:mr-2"
        fill={isBeraChain(DEFAULT_CHAIN_ID) ? undefined : 'black'}
      />
    )}
    <span className={hideTextXs ? 'hidden lg:inline' : ''}>Connect Wallet</span>
  </Button>
)

const SwitchNetworkButton = ({
  buttonClasses,
  wrongNetworkLabel,
  allowedButtonChains,
  switchToDefaultChain,
}: {
  buttonClasses: string
  wrongNetworkLabel?: string
  allowedButtonChains: Chain[]
  switchToDefaultChain: () => void
}) => {
  const networkName =
    wrongNetworkLabel ||
    `Switch network to ${allowedButtonChains[0]?.name ?? DEFAULT_CHAIN.name}`

  return (
    <Button className={buttonClasses} onClick={switchToDefaultChain}>
      {networkName}
    </Button>
  )
}

const ConnectedAccountButton = ({
  account,
  onOpenAccountModal,
  showNativeBalance,
  connectedButtonClasses,
  beranamesDomain,
  label,
  isEnsNameFetching,
}: {
  account: any
  onOpenAccountModal: () => void
  showNativeBalance: boolean
  connectedButtonClasses: string
  beranamesDomain?: string
  label?: string
  isEnsNameFetching?: boolean
}) => {
  const displayName = beranamesDomain || account.displayName

  return (
    <div style={{ display: 'flex', gap: 12 }}>
      <div
        onClick={onOpenAccountModal}
        className={`flex flex-row h-[40px] cursor-pointer text-center bg-card xl:bg-transparent rounded-lg xl:rounded-none px-3 xl:px-0 justify-center items-center ${connectedButtonClasses}`}
      >
        {label && <p className="text-xs text-mainblack-foreground">{label}</p>}
        <div className="flex flex-row gap-1">
          {isEnsNameFetching ? (
            <Skeleton className="h-[23px] w-[100px]" />
          ) : (
            <p className="font-medium text-[13px] xl:text-2xl text-white cursor-pointer text-secondary-foreground hover:text-primary">
              {displayName}
            </p>
          )}
          <Image
            width={20}
            height={20}
            src="/icons/dropdown-icon.svg"
            alt="Dropdown"
            className="hidden xl:flex"
          />
        </div>
      </div>
      {showNativeBalance && account.displayBalance && (
        <span>{` (${account.displayBalance})`}</span>
      )}
    </div>
  )
}

const ObConnectButton = ({
  showNativeBalance = false,
  buttonClassName = '',
  fullWidth = false,
  label,
  hideTextXs = false,
  connectedButtonClasses = '',
  wrongNetworkLabel,
  customChainIds,
}: ObConnectButtonProps) => {
  const { allowedChainIDs, address, chainId } = useObConfig()
  const { isMobile } = usePageSize()
  const { accountModalOpen } = useAccountModal()

  const allowedButtonChains = useMemo(() => {
    const chainIds = customChainIds || allowedChainIDs
    return (
      (chainIds?.map((id) =>
        extractChain({
          chains: appChains,
          id: id ?? DEFAULT_CHAIN_ID,
        }),
      ) as Chain[]) || []
    )
  }, [customChainIds, allowedChainIDs])

  const { data: ensName, isFetching: isEnsNameFetching } = useEnsName({
    address,
    chainId,
    query: {
      enabled: !!chainId && isBeraChain(DEFAULT_CHAIN_ID),
    },
  })

  const beranamesDomain = useMemo(
    () => ensName?.replace('.bera', BERANAMES_DOMAIN_END),
    [ensName],
  )

  const buttonClasses = useMemo(
    () => (fullWidth ? `w-full ${buttonClassName}` : buttonClassName),
    [fullWidth, buttonClassName],
  )

  const shouldShowWalletIcon = useMemo(
    () => isBeraChain(DEFAULT_CHAIN_ID) || (isMobile && hideTextXs),
    [isMobile, hideTextXs],
  )

  useEffect(() => {
    if (accountModalOpen && beranamesDomain) {
      const profileTitleElement = document.getElementById('rk_profile_title')
      if (profileTitleElement) {
        profileTitleElement.textContent = beranamesDomain
      }
    }
  }, [accountModalOpen, beranamesDomain])

  const switchToDefaultChain = async () => {
    const defaultChainId = allowedChainIDs[0] ?? DEFAULT_CHAIN_ID
    try {
      await switchChain(config, { chainId: defaultChainId })
    } catch (error) {
      logger.error('Failed to switch chain:', error)
    }
  }

  const isChainUnsupported = (chain: any) => {
    if (chain?.unsupported) return true

    if (allowedButtonChains?.length) {
      return !allowedButtonChains.find(
        (allowedChain) => chain?.id === allowedChain.id,
      )
    }

    return false
  }

  return (
    <ConnectButton.Custom>
      {({ account, chain, openAccountModal, openConnectModal, mounted }) => {
        const connected = mounted && account && chain

        if (account && beranamesDomain) {
          account.displayName = beranamesDomain
        }

        const containerStyle = fullWidth ? { width: '100%' } : {}

        return (
          <div style={containerStyle}>
            {!connected && (
              <ConnectWalletButton
                onConnect={openConnectModal}
                buttonClasses={buttonClasses}
                shouldShowWalletIcon={shouldShowWalletIcon}
                hideTextXs={hideTextXs}
              />
            )}

            {connected && isChainUnsupported(chain) && (
              <SwitchNetworkButton
                buttonClasses={buttonClasses}
                wrongNetworkLabel={wrongNetworkLabel}
                allowedButtonChains={allowedButtonChains}
                switchToDefaultChain={switchToDefaultChain}
              />
            )}

            {connected && !isChainUnsupported(chain) && (
              <ConnectedAccountButton
                account={account}
                onOpenAccountModal={openAccountModal}
                showNativeBalance={showNativeBalance}
                connectedButtonClasses={connectedButtonClasses}
                beranamesDomain={beranamesDomain}
                label={label}
                isEnsNameFetching={isEnsNameFetching}
              />
            )}
          </div>
        )
      }}
    </ConnectButton.Custom>
  )
}

export default ObConnectButton
