'use client'

import Menu from '@/assets/icons/menu.svg'
import { Swap } from '@/components/Swap/Swap'
import Image from 'next/image'

import { setIsHomeMobileMenuModalOpen } from '@/store/modals/model'
import { clsx } from 'clsx'
import { useUnit } from 'effector-react'
import { useState } from 'react'

import styles from './page.module.css'

export default function Home() {
  const [isBlurred] = useState(false)
  const setIsHomeMobileMenuModalOpenEvt = useUnit(setIsHomeMobileMenuModalOpen)

  return (
    <>
      {/* Blurred screen */}
      <div className={clsx(styles.blurred, !isBlurred && styles.notBlurred)} />
      {/* Bears */}

      <div className={styles.root}>
        <div className={styles.header}>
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
