'use client'

import Menu from '@/assets/icons/menu.svg'
import HeaderLogo from '@/assets/images/headerLogo.png'
import { Swap } from '@/components/Swap/Swap'
import Image from 'next/image'

import sound1 from '@/assets/sounds/sound1.mp3'
import sound2 from '@/assets/sounds/sound2.mp3'
import sound3 from '@/assets/sounds/sound3.mp3'
import sound4 from '@/assets/sounds/sound4.mp3'
import sound5 from '@/assets/sounds/sound5.mp3'
import { setIsHomeMobileMenuModalOpen } from '@/store/modals/model'
import { clsx } from 'clsx'
import { useUnit } from 'effector-react'
import { useState } from 'react'

import styles from './page.module.css'

export default function Home() {
  const sounds = [sound1, sound2, sound3, sound4, sound5]
  const [isPlaying, setIsPlaying] = useState(false)
  const [isBlurred] = useState(false)
  const setIsHomeMobileMenuModalOpenEvt = useUnit(setIsHomeMobileMenuModalOpen)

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
      {/* Blurred screen */}
      <div className={clsx(styles.blurred, !isBlurred && styles.notBlurred)} />
      {/* Bears */}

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
          <div className={styles.rightButtons}>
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
