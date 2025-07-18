'use client'
import { ConnectButton, useAccountModal } from '@rainbow-me/rainbowkit'
import { switchChain } from '@wagmi/core'
import Image from 'next/image'
import { useEffect } from 'react'
import { type Chain, extractChain } from 'viem'
import { useEnsName } from 'wagmi'
import { Wallet } from '@/components/imgs/wallet'
import { appChains, config } from '@/components/providers/providers'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { DEFAULT_CHAIN, DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { BERANAMES_DOMAIN_END } from '@/lib/constants'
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

const ObConnectButton = ({
  showNativeBalance,
  buttonClassName,
  fullWidth,
  label,
  hideTextXs,
  connectedButtonClasses,
  wrongNetworkLabel,
  customChainIds,
}: ObConnectButtonProps) => {
  const { allowedChainIDs, address, chainId } = useObConfig()
  const { isMobile } = usePageSize()

  const allowedButtonChains =
    ((customChainIds ? customChainIds : allowedChainIDs)?.map((chainId) =>
      extractChain({
        chains: appChains,
        id: chainId ?? DEFAULT_CHAIN_ID,
      }),
    ) as Chain[]) ?? []

  const { data: ensName, isFetching: isEnsNameFetching } = useEnsName({
    address,
    chainId: chainId,
    query: {
      enabled: !!chainId,
    },
  })

  const beranamesDomain = ensName?.replace('.bera', BERANAMES_DOMAIN_END)

  const { accountModalOpen } = useAccountModal()

  //biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    if (accountModalOpen) {
      const profileTitleElement = document.getElementById('rk_profile_title')
      if (profileTitleElement && beranamesDomain) {
        profileTitleElement.textContent = beranamesDomain
      }
    }
  }, [accountModalOpen])

  return (
    <ConnectButton.Custom>
      {({ account, chain, openAccountModal, openConnectModal, mounted }) => {
        const connected = mounted && account && chain

        const switchToDefaultChain = async () => {
          const defaultChainId = allowedChainIDs[0] ?? DEFAULT_CHAIN_ID
          try {
            await switchChain(config, { chainId: defaultChainId })
          } catch (error) {
            logger.error(error)
          }
        }

        if (account) {
          account.displayName = beranamesDomain
            ? beranamesDomain
            : account.displayName
        }

        return (
          <div
            {...(fullWidth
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
                    {(isBeraChain(DEFAULT_CHAIN_ID) ||
                      (isMobile && hideTextXs)) && (
                      <Wallet
                        width={20}
                        height={20}
                        className="xl:mr-2"
                        fill={
                          isBeraChain(DEFAULT_CHAIN_ID) ? undefined : 'black'
                        }
                      />
                    )}
                    <span className={hideTextXs ? `hidden lg:inline` : ''}>
                      {!mounted ? 'Connecting...' : 'Connect Wallet'}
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
                  <div
                    onClick={openAccountModal}
                    className={`flex flex-row h-[40px] cursor-pointer text-center bg-card xl:bg-transparent rounded-lg xl:rounded-none px-3 xl:px-0 justify-center items-center ${connectedButtonClasses}`}
                  >
                    {label && (
                      <p className="text-xs text-mainblack-foreground">
                        {label}
                      </p>
                    )}
                    <div className="flex flex-row gap-1">
                      {isEnsNameFetching ? (
                        <Skeleton className="h-[23px] w-[100px]" />
                      ) : (
                        <p className="font-medium text-[13px] xl:text-2xl text-white cursor-pointer text-secondary-foreground hover:text-primary">
                          {account.displayName}{' '}
                        </p>
                      )}{' '}
                      <Image
                        width={20}
                        height={20}
                        src="/icons/dropdown-icon.svg"
                        alt="Success"
                        className="hidden xl:flex"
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
