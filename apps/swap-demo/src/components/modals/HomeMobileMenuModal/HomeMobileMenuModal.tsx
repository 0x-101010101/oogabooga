import CrossIcon from '@/assets/icons/cross.svg'
import HeaderLogo from '@/assets/images/headerLogo.png'
import { setIsHomeMobileMenuModalOpen, useModals } from '@/store/modals/model'
import * as Dialog from '@radix-ui/react-dialog'
import { clsx } from 'clsx'
import { useUnit } from 'effector-react'
import Image from 'next/image'
import styles from './HomeMobileMenuModal.module.scss'

export function HomeMobileMenuModal() {
  const { isHomeMobileMenuModalOpen } = useModals()

  const setIsHomeMobileMenuModalOpenEvt = useUnit(setIsHomeMobileMenuModalOpen)

  return (
    <Dialog.Root
      open={isHomeMobileMenuModalOpen}
      onOpenChange={(isOpen) => {
        setIsHomeMobileMenuModalOpenEvt(isOpen)
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={styles.dialogOverlay} />
        <Dialog.Content className={styles.dialogContent}>
          <Dialog.Title className={styles.dialogTop}>
            <Image
              src={HeaderLogo}
              alt="logo"
              width={48}
              height={48}
              className={styles.headerLogo}
            />
            <Dialog.Close asChild>
              <div className={styles.closeButtonContainer}>
                <Image
                  color="black"
                  className={styles.closeButton}
                  src={CrossIcon}
                  alt="x"
                />
              </div>
            </Dialog.Close>
          </Dialog.Title>

          <div className={styles.mobileMenu}>
            <div className={clsx(styles.mobileMenuOption, styles.chosen)}>
              Simple Swap
            </div>
            <div className={clsx(styles.mobileMenuOption, styles.disabled)}>
              <span>Multi Asset Swap</span>
              <span className={styles.mobileMenuComingSoon}>(Coming soon)</span>
            </div>
            <div className={clsx(styles.mobileMenuOption, styles.disabled)}>
              <span>Gasless Swap</span>
              <span className={styles.mobileMenuComingSoon}>(Coming soon)</span>
            </div>
            <div className={clsx(styles.mobileMenuOption, styles.disabled)}>
              <span>Limit Order</span>
              <span className={styles.mobileMenuComingSoon}>(Coming soon)</span>
            </div>
            <div className={clsx(styles.mobileMenuOption, styles.disabled)}>
              <span>DCA</span>
              <span className={styles.mobileMenuComingSoon}>
                {' '}
                (Coming soon)
              </span>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
