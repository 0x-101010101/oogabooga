'use client'
import { appChains, config } from '@/components/providers/providers'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { DEFAULT_CHAIN, DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { BERANAMES_ABI } from '@/lib/abi/beranames-abi'
import { BERANAMES_DOMAIN_END } from '@/lib/constants'
import { logger } from '@/lib/pino'
import type { AllowedChainID } from '@/lib/types'
import { ConnectButton, useAccountModal } from '@rainbow-me/rainbowkit'
import { switchChain } from '@wagmi/core'
import Image from 'next/image'
import { useEffect } from 'react'
import { type Chain, extractChain } from 'viem'
import { useReadContract } from 'wagmi'

type ObConnectButtonProps = {
  showChainSelector?: boolean
  showNativeBalance?: boolean
  buttonClassName?: string
  connectedButtonClasses?: string
  fullWidth?: boolean
  label?: string
  hideTextXs?: boolean
  wrongNetworkLabel?: string
}

const ObConnectButton = ({
  showChainSelector,
  showNativeBalance,
  buttonClassName,
  fullWidth,
  label,
  hideTextXs,
  connectedButtonClasses,
  wrongNetworkLabel,
}: ObConnectButtonProps) => {
  const { address, chainId, allowedChainIDs } = useObConfig()

  const beranamesDomains = useReadContract({
    abi: BERANAMES_ABI,
    address: '0xBB57539243c4D35265fBF4B2F17d67219200450F',
    functionName: 'reverseLookup',
    args: [address!],
    query: {
      enabled: !!address && chainId === DEFAULT_CHAIN_ID,
    },
  })

  const domain = beranamesDomains?.data?.[0]
  const beranamesDomain = domain?.join('') + BERANAMES_DOMAIN_END

  const { accountModalOpen } = useAccountModal()

  //biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (accountModalOpen) {
      const profileTitleElement = document.getElementById('rk_profile_title')
      if (profileTitleElement && domain) {
        profileTitleElement.textContent = beranamesDomain
      }
    }
  }, [accountModalOpen])

  const allowedButtonChains =
    (allowedChainIDs?.map((chainId: AllowedChainID) =>
      extractChain({
        chains: appChains,
        id: chainId ?? DEFAULT_CHAIN_ID,
      }),
    ) as Chain[]) ?? []

  return (
    <ConnectButton.Custom>
      {({
        account,
        chain,
        openAccountModal,
        openChainModal,
        openConnectModal,
        authenticationStatus,
        mounted,
      }) => {
        const ready = mounted && authenticationStatus !== 'loading'
        const connected =
          ready &&
          account &&
          chain &&
          (!authenticationStatus || authenticationStatus === 'authenticated')

        const switchToDefaultChain = async () => {
          const defaultChainId = allowedChainIDs[0] ?? DEFAULT_CHAIN_ID
          try {
            await switchChain(config, { chainId: defaultChainId })
          } catch (error) {
            logger.error(error)
          }
        }

        if (account) {
          account.displayName = domain ? beranamesDomain : account.displayName
        }

        return (
          <div
            {...(!ready
              ? {
                  'aria-hidden': true,
                  style: {
                    opacity: 0,
                    pointerEvents: 'none',
                    userSelect: 'none',
                    width: '100%',
                  },
                }
              : fullWidth
                ? {
                    style: {
                      width: '100%',
                    },
                  }
                : {})}
          >
            {(() => {
              if (!connected) {
                return (
                  <Button
                    size="sm"
                    className={
                      fullWidth
                        ? `w-full ${buttonClassName ?? ''}`
                        : (buttonClassName ?? '')
                    }
                    onClick={openConnectModal}
                  >
                    <Image
                      width={20}
                      height={20}
                      src="/icons/wallet.svg"
                      alt="Funny bear"
                      className="sm:mr-2"
                    />
                    <span className={hideTextXs ? `hidden sm:inline` : ''}>
                      Connect wallet
                    </span>
                  </Button>
                )
              }

              if (
                chain?.unsupported ||
                (allowedButtonChains?.length
                  ? allowedButtonChains.find(
                      (allowedChain) => chain?.id === allowedChain.id,
                    ) === undefined
                  : false)
              ) {
                return (
                  <Button
                    className={
                      fullWidth
                        ? `w-full ${buttonClassName ?? ''}`
                        : (buttonClassName ?? '')
                    }
                    onClick={switchToDefaultChain}
                  >
                    {wrongNetworkLabel
                      ? wrongNetworkLabel
                      : `Switch network to ${
                          allowedButtonChains[0]?.name ?? DEFAULT_CHAIN.name
                        }`}
                  </Button>
                )
              }

              return (
                <div style={{ display: 'flex', gap: 12 }}>
                  {showChainSelector && (
                    <Button
                      variant="outline"
                      onClick={openChainModal}
                      style={{ display: 'flex', alignItems: 'center' }}
                      type="button"
                      className={
                        fullWidth
                          ? `w-full ${buttonClassName ?? ''}`
                          : (buttonClassName ??
                            '' +
                              'h-[40px] text-white bg-card sm:bg-transparent border-0 sm:border sm:!border-mainblack-foreground ')
                      }
                    >
                      {chain.hasIcon && (
                        <div
                          style={{
                            background: chain.iconBackground,
                            width: 12,
                            height: 12,
                            borderRadius: 999,
                            overflow: 'hidden',
                            marginRight: 4,
                          }}
                        >
                          {chain.iconUrl && (
                            <Image
                              alt={chain.name ?? 'Chain icon'}
                              src={chain.iconUrl}
                              width={12}
                              height={12}
                            />
                          )}
                        </div>
                      )}
                      {chain.name}
                    </Button>
                  )}

                  <div
                    onClick={openAccountModal}
                    className={`flex flex-row h-[40px] cursor-pointer text-center bg-card sm:bg-transparent rounded-lg sm:rounded-none px-3 sm:px-0 justify-center items-center ${connectedButtonClasses}`}
                  >
                    {label && (
                      <p className="text-xs text-mainblack-foreground">
                        {label}
                      </p>
                    )}
                    <div className="flex flex-row gap-1">
                      {beranamesDomains.isLoading ? (
                        <Skeleton className="h-[23px] w-[100px]" />
                      ) : (
                        <p className="font-medium text-[13px] sm:text-2xl text-white cursor-pointer text-secondary-foreground hover:text-primary">
                          {account.displayName}{' '}
                        </p>
                      )}{' '}
                      <Image
                        width={20}
                        height={20}
                        src="/icons/dropdown-icon.svg"
                        alt="Success"
                        className="hidden sm:flex"
                      />
                    </div>
                  </div>
                  {showNativeBalance && account.displayBalance
                    ? ` (${account.displayBalance})`
                    : ''}
                </div>
              )
            })()}
          </div>
        )
      }}
    </ConnectButton.Custom>
  )
}

export default ObConnectButton
