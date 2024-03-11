import Image from 'next/image'
import WalletIcon from '@/assets/icons/wallet.svg'
import { ConnectButton as RKConnectButton } from '@rainbow-me/rainbowkit'

import { clsx } from 'clsx'
import styles from './ConnectButton.module.scss'

type ConnectButtonProps = {
  classes: string;
}

export function ConnectButton(props: ConnectButtonProps) {
  const { classes } = props
  return (
    <RKConnectButton.Custom>
      {({
        account,
        chain,
        openAccountModal,
        openChainModal,
        openConnectModal,
        authenticationStatus,
        mounted
      }) => {
        // Note: If your app doesn't use authentication, you
        // can remove all 'authenticationStatus' checks
        const ready = mounted && authenticationStatus !== 'loading'
        const connected = ready
                    && account
                    && chain
                    && (!authenticationStatus
                        || authenticationStatus === 'authenticated')

        return (
          <div
            {...(!ready && {
              'aria-hidden': true,
              style: {
                opacity: 0,
                pointerEvents: 'none',
                userSelect: 'none'
              }
            })}
          >
            {(() => {
              if (!connected) {
                return (
                  <button
                    onClick={openConnectModal}
                    type="button"
                    className={clsx(styles.connectButton, classes)}
                  >
                    <Image src={WalletIcon} alt="wallet" width={24} height={24} />
                    <span>Connect wallet</span>
                  </button>
                )
              }

              if (chain.unsupported) {
                return (
                  <button
                    onClick={openChainModal}
                    type="button"
                    className={clsx(styles.connectButton, classes)}
                  >
                    <Image src={WalletIcon} alt="wallet" width={24} height={24} />
                    <span>Wrong network</span>
                  </button>
                )
              }

              return (
                <div
                  className={clsx(styles.connectButton, classes)}
                  style={{
                    paddingTop: 12,
                    paddingBottom: 12,
                    paddingLeft: 8,
                    paddingRight: 8
                  }}
                >
                  <button
                    onClick={openChainModal}
                    style={{
                      display: 'flex',
                      alignItems: 'center'
                    }}
                    type="button"
                  >
                    {chain.hasIcon && (
                    <div
                      style={{
                        background: chain.iconBackground,
                        width: 12,
                        height: 12,
                        borderRadius: 999,
                        overflow: 'hidden',
                        marginRight: 4
                      }}
                    >
                      {chain.iconUrl && (
                      <img
                        alt={chain.name ?? 'Chain icon'}
                        src={chain.iconUrl}
                        style={{
                          width: 12,
                          height: 12
                        }}
                      />
                      )}
                    </div>
                    )}
                    {chain.name}
                  </button>

                  <button onClick={openAccountModal} type="button">
                    {account.displayName}
                    {account.displayBalance
                      ? ` (${account.displayBalance})`
                      : ''}
                  </button>
                </div>
              )
            })()}
          </div>
        )
      }}
    </RKConnectButton.Custom>
  )
}
