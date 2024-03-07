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
        <div className={styles.connectButton}>
          <Image src={WalletIcon} alt="wallet" width={24} height={24} />
          {/* <span className={styles.connectWallet}>Connect wallet</span> */}
          <ConnectButton />
        </div>
      </div>
      <div className={styles.swapContainer}>
        <Swap />
      </div>
      <div className={styles.bears}>
        <Image src={WhiteBear} alt="WhiteBear" className={styles.whiteBear} />
        <Image src={BlackBear} alt="BlackBear" className={styles.blackBear} />
        {/* <Image src={HoneyLava} alt="HoneyLava" className={styles.honeyLava} /> */}
      </div>
    </div>
  )
}
