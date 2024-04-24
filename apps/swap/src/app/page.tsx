'use client'

import Menu from '@/assets/icons/menu.svg'
import BlackBear from '@/assets/images/black-bear.png'
import HeaderLogo from '@/assets/images/headerLogo.png'
import WhiteBear from '@/assets/images/white-bear.png'
import { Swap } from '@/components/Swap/Swap'
import Image from 'next/image'

import sound1 from '@/assets/sounds/sound1.mp3'
import sound2 from '@/assets/sounds/sound2.mp3'
import sound3 from '@/assets/sounds/sound3.mp3'
import sound4 from '@/assets/sounds/sound4.mp3'
import sound5 from '@/assets/sounds/sound5.mp3'
import { ConnectButton } from '@/components/ConnectButton/ConnectButton'
import { setIsHomeMobileMenuModalOpen } from '@/store/modals/model'
import { registryAbi } from '@/utils/abi/registryAbi'
import { clsx } from 'clsx'
import { useUnit } from 'effector-react'
import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { useAccount, useReadContract } from 'wagmi'

import styles from './page.module.css'

export default function Home() {
  const sounds = [sound1, sound2, sound3, sound4, sound5]
  const [isPlaying, setIsPlaying] = useState(false)
  const [isBlurred, setIsBlurred] = useState(true)
  const setIsHomeMobileMenuModalOpenEvt = useUnit(setIsHomeMobileMenuModalOpen)

  const { address } = useAccount()
  const { data } = useReadContract({
    address: '0x7e470DfaA130Ba6597C63f2Bf3d880C7364bFc3a',
    abi: registryAbi,
    functionName: 'approved',
    args: [address || '0x'],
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
    if (data === true) {
      setIsBlurred(false)
      // TODO: Add error style to this toast
    } else if (data === false) {
      setIsBlurred(true)
      toast('Address is ineligible for private beta.')
    }
  }, [data])

  return (
    <>
      {/* Blurred screen */}
      <div className={clsx(styles.blurred, !isBlurred && styles.notBlurred)} />
      {/* Bears */}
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
            <a className={styles.menuOption} href="/">
              Simple Swap
            </a>
            <div className={clsx(styles.menuOption, styles.disabled)}>
              <span>Multi Asset Swap</span>
              <span className={styles.menuComingSoon}>(Coming soon)</span>
            </div>
            <div className={clsx(styles.menuOption, styles.disabled)}>
              <span>Gasless Swap</span>
              <span className={styles.menuComingSoon}>(Coming soon)</span>
            </div>
            <div className={clsx(styles.menuOption, styles.disabled)}>
              <span>Limit Order</span>
              <span className={styles.menuComingSoon}>(Coming soon)</span>
            </div>
            <div className={clsx(styles.menuOption, styles.disabled)}>
              <span>DCA</span>
              <span className={styles.menuComingSoon}> (Coming soon)</span>
            </div>
          </div>
          <div className={styles.rightButtons}>
            <div className={styles.connectButtonWrapper}>
              <ConnectButton />
            </div>

            {!isBlurred && (
              <div
                className={styles.mobileMenuButtonWrapper}
                onKeyDown={() => setIsHomeMobileMenuModalOpenEvt(true)}
                onClick={() => setIsHomeMobileMenuModalOpenEvt(true)}
              >
                <Image
                  style={{ color: 'white' }}
                  src={Menu}
                  alt="menu"
                  width={24}
                  height={24}
                />
              </div>
            )}
          </div>
        </div>
        <div className={styles.swapContainer}>
          <Swap />
        </div>
      </div>
    </>
  )
}
