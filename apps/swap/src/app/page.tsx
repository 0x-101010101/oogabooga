'use client'

import WalletIcon from '@/assets/icons/wallet.svg'
import BlackBear from '@/assets/images/black-bear.png'
// import HoneyLava from '@/assets/images/honey-lava.png'
import HeaderLogo from '@/assets/images/headerLogo.png'
import WhiteBear from '@/assets/images/white-bear.png'
import { Swap } from '@/components/Swap/Swap'
import { ConnectButton } from '@rainbow-me/rainbowkit'
import Image from 'next/image'

import sound1 from '@/assets/sounds/sound1.mp3'
import sound2 from '@/assets/sounds/sound2.mp3'
import sound3 from '@/assets/sounds/sound3.mp3'
import sound4 from '@/assets/sounds/sound4.mp3'
import sound5 from '@/assets/sounds/sound5.mp3'
import { useState } from 'react'
import styles from './page.module.css'

export default function Home() {
  const sounds = [sound1, sound2, sound3, sound4, sound5]
  const [isPlaying, setIsPlaying] = useState(false)

  const playRandomSound = () => {
    if (!isPlaying) {
      const randomIndex = Math.floor(Math.random() * sounds.length)
      const audio = new Audio(sounds[randomIndex])
      audio.volume = 0.5
      setIsPlaying(true)
      audio.play()
      audio.addEventListener('ended', () => {
        setIsPlaying(false)
      })
    }
  }

  return (
    <>
      <div className={styles.bears}>
        <Image src={WhiteBear} alt="WhiteBear" className={styles.whiteBear} />
        <Image src={BlackBear} alt="BlackBear" className={styles.blackBear} />
        {/* <Image src={HoneyLava} alt="HoneyLava" className={styles.honeyLava} /> */}
      </div>

      <div className={styles.root}>
        <div className={styles.header}>
          <Image
            src={HeaderLogo}
            onClick={playRandomSound}
            alt="logo"
            width={64}
            height={64}
            className={styles.headerLogo}
          />
          <div className={styles.headerMenu}>
            <div className={styles.menuOption}>Simple Swap</div>
            <div className={styles.menuOption}>
              <span>Multi Asset Swap</span>
              <span className={styles.menuComingSoon}>(Coming soon)</span>
            </div>
            <div className={styles.menuOption}>
              <span>Gasless Swap</span>
              <span className={styles.menuComingSoon}>(Coming soon)</span>
            </div>
            <div className={styles.menuOption}>
              <span>Limit Order</span>
              <span className={styles.menuComingSoon}>(Coming soon)</span>
            </div>
            <div className={styles.menuOption}>
              <span>DCA</span>
              <span className={styles.menuComingSoon}> (Coming soon)</span>
            </div>
          </div>
          <ConnectButton.Custom>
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
                          className={styles.connectButton}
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
                          className={styles.connectButton}
                        >
                          <Image src={WalletIcon} alt="wallet" width={24} height={24} />
                          <span>Wrong network</span>
                        </button>
                      )
                    }

                    return (
                      <div
                        className={styles.connectButton}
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
          </ConnectButton.Custom>

        </div>
        <div className={styles.swapContainer}>
          <Swap />
        </div>

      </div>
    </>
  )
}
