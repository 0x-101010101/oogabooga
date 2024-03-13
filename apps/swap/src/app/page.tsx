'use client'

import BlackBear from '@/assets/images/black-bear.png'
import HeaderLogo from '@/assets/images/headerLogo.png'
import WhiteBear from '@/assets/images/white-bear.png'
import { Swap } from '@/components/Swap/Swap'
import Menu from '@/assets/icons/menu.svg'
import Image from 'next/image'

import sound1 from '@/assets/sounds/sound1.mp3'
import sound2 from '@/assets/sounds/sound2.mp3'
import sound3 from '@/assets/sounds/sound3.mp3'
import sound4 from '@/assets/sounds/sound4.mp3'
import sound5 from '@/assets/sounds/sound5.mp3'
import { useEffect, useState } from 'react'
import { ConnectButton } from '@/components/ConnectButton/ConnectButton'
import { useAccount, useContractRead } from 'wagmi'
import { registryAbi } from '@/utils/abi/registryAbi'
import { clsx } from 'clsx'
import styles from './page.module.css'

export default function Home() {
  const sounds = [sound1, sound2, sound3, sound4, sound5]
  const [isPlaying, setIsPlaying] = useState(false)
  const [isBlurred, setIsBlurred] = useState(true)
  const { address } = useAccount()
  const { data } = useContractRead({
    address: '0x7e470DfaA130Ba6597C63f2Bf3d880C7364bFc3a',
    abi: registryAbi,
    functionName: 'approved',
    args: [address]
  })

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

  useEffect(() => {
    if (data) {
      setIsBlurred(false)
    }
  }, [data])

  return (
    <>

      {/* Blurred screen */}

      {/* <div className={clsx(styles.blurred, !isBlurred && styles.notBlurred)} /> */}

      {/* Bears */}

      {/* <div className={styles.bears}> */}
      {/*  <Image src={WhiteBear} alt="WhiteBear" className={styles.whiteBear} /> */}
      {/*  <Image src={BlackBear} alt="BlackBear" className={styles.blackBear} /> */}
      {/*  /!* <Image src={HoneyLava} alt="HoneyLava" className={styles.honeyLava} /> *!/ */}
      {/* </div> */}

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
          <div className={styles.rightButtons}>
            <div className={styles.connectButtonWrapper}>
              <ConnectButton />
            </div>

            <div className={styles.mobileMenuButtonWrapper}>
              <Image style={{ color: 'white' }} src={Menu} alt="menu" width={24} height={24} />
            </div>

            {/* <div className={styles.mobileMenu}> */}

            {/*  <div className={styles.mobileMenuOption}>Simple Swap</div> */}
            {/*  <div className={styles.mobileMenuOption}> */}
            {/*    <span>Multi Asset Swap</span> */}
            {/*    <span className={styles.mobileMenuComingSoon}>(Coming soon)</span> */}
            {/*  </div> */}
            {/*  <div className={styles.mobileMenuOption}> */}
            {/*    <span>Gasless Swap</span> */}
            {/*    <span className={styles.mobileMenuComingSoon}>(Coming soon)</span> */}
            {/*  </div> */}
            {/*  <div className={styles.menuOption}> */}
            {/*    <span>Limit Order</span> */}
            {/*    <span className={styles.mobileMenuComingSoon}>(Coming soon)</span> */}
            {/*  </div> */}
            {/*  <div className={styles.menuOption}> */}
            {/*    <span>DCA</span> */}
            {/*    <span className={styles.mobileMenuComingSoon}> (Coming soon)</span> */}
            {/*  </div> */}
            {/*  */}
            {/* </div> */}

          </div>

        </div>
        <div className={styles.swapContainer}>
          <Swap />
        </div>

      </div>
    </>
  )
}
