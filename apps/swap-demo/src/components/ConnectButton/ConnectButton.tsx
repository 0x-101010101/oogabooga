import WalletIcon from '@/assets/icons/wallet.svg'
import { ConnectButton as RKConnectButton } from '@rainbow-me/rainbowkit'
import Image from 'next/image'

import { formatAddress } from '@/utils/address'
import * as Popover from '@radix-ui/react-popover'
import styles from './ConnectButton.module.scss'

export function ConnectButton() {
  return (
    <RKConnectButton.Custom>
      {({
        account,
        chain,
        openAccountModal,
        openChainModal,
        openConnectModal,
        authenticationStatus,
        mounted,
      }) => {
        // Note: If your app doesn't use authentication, you
        // can remove all 'authenticationStatus' checks
        const ready = mounted && authenticationStatus !== 'loading'
        const connected =
          ready &&
          account &&
          chain &&
          (!authenticationStatus || authenticationStatus === 'authenticated')

        return (
          <div
            {...(!ready && {
              'aria-hidden': true,
              style: {
                opacity: 0,
                pointerEvents: 'none',
                userSelect: 'none',
              },
            })}
          >
            {(() => {
              if (!connected) {
                return (
                  <button
                    onClick={openConnectModal}
                    type="button"
                    className={styles.connectButton}
                  >
                    <Image
                      src={WalletIcon}
                      alt="wallet"
                      width={24}
                      height={24}
                    />
                    <span className={styles.buttonTitle}>Connect wallet</span>
                  </button>
                )
              }

              if (chain.unsupported) {
                return (
                  <button
                    onClick={openChainModal}
                    type="button"
                    className={styles.connectButton}
                  >
                    <Image
                      src={WalletIcon}
                      alt="wallet"
                      width={24}
                      height={24}
                    />
                    <span>Wrong network</span>
                  </button>
                )
              }

              return (
                <Popover.Root>
                  <Popover.Trigger asChild>
                    <button type="button" className={styles.connectButton}>
                      <Image
                        src={WalletIcon}
                        alt="wallet"
                        width={24}
                        height={24}
                      />
                      <span className={styles.buttonTitle}>
                        {formatAddress(account?.address)}
                      </span>
                    </button>
                  </Popover.Trigger>
                  <Popover.Anchor />
                  <Popover.Portal>
                    <Popover.Content
                      className={styles.popoverContent}
                      sideOffset={4}
                    >
                      <button
                        type="button"
                        onClick={openAccountModal}
                        className={styles.myAccountBtn}
                      >
                        My account
                      </button>
                      <button type="button" onClick={openChainModal}>
                        Chain info
                      </button>
                      <Popover.Arrow className={styles.popoverArrow} />
                    </Popover.Content>
                  </Popover.Portal>
                </Popover.Root>
              )

              // return (
              //   <div
              //     className={styles.connectButton}
              //     style={{
              //       paddingTop: 12,
              //       paddingBottom: 12,
              //       paddingLeft: 8,
              //       paddingRight: 8
              //     }}
              //   >
              //     <button
              //       onClick={openChainModal}
              //       style={{
              //         display: 'flex',
              //         alignItems: 'center'
              //       }}
              //       type="button"
              //     >
              //       {chain.hasIcon && (
              //       <div
              //         style={{
              //           background: chain.iconBackground,
              //           width: 12,
              //           height: 12,
              //           borderRadius: 999,
              //           overflow: 'hidden',
              //           marginRight: 4
              //         }}
              //       >
              //         {chain.iconUrl && (
              //         <img
              //           alt={chain.name ?? 'Chain icon'}
              //           src={chain.iconUrl}
              //           style={{
              //             width: 12,
              //             height: 12
              //           }}
              //         />
              //         )}
              //       </div>
              //       )}
              //       {chain.name}
              //     </button>
              //
              //     <button onClick={openAccountModal} type="button">
              //       {account.displayName}
              //       {account.displayBalance
              //         ? ` (${account.displayBalance})`
              //         : ''}
              //     </button>
              //   </div>
              // )
            })()}
          </div>
        )
      }}
    </RKConnectButton.Custom>
  )
}
