'use client'
import { appChains, config } from '@/components/providers/providers'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { DEFAULT_CHAIN, DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { BERANAMES_DOMAIN_END } from '@/lib/constants'
import { logger } from '@/lib/pino'
import type { AllowedChainID } from '@/lib/types'
import { isBerachainMainnet } from '@/lib/utils'
import { ConnectButton, useAccountModal } from '@rainbow-me/rainbowkit'
import { switchChain } from '@wagmi/core'
import Image from 'next/image'
import { useEffect } from 'react'
import { type Chain, extractChain } from 'viem'
import { useEnsName } from 'wagmi'

type ObConnectButtonProps = {
  showChainSelector?: boolean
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
  showChainSelector,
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
      enabled: !isBerachainMainnet(chainId) && !!chainId,
    },
  })

  const beranamesDomain = ensName?.replace('.bera', BERANAMES_DOMAIN_END)

  const { accountModalOpen } = useAccountModal()

  //biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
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
          account.displayName = beranamesDomain
            ? beranamesDomain
            : account.displayName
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
                      className="xl:mr-2"
                    />
                    <span className={hideTextXs ? `hidden xl:inline` : ''}>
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
                              'h-[40px] text-white bg-card xl:bg-transparent border-0 xl:border xl:border-mainblack-foreground! ')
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
