import * as Dialog from '@radix-ui/react-dialog'
import { setIsHomeMobileMenuModalOpen, useModals } from '@/store/modals/model'
import { useUnit } from 'effector-react'
import Image from 'next/image'
import CrossIcon from '@/assets/icons/cross.svg'
import { clsx } from 'clsx'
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
          <Dialog.Close asChild>
            <div className={styles.closeButtonContainer}>
              <Image color="black" className={styles.closeButton} src={CrossIcon} alt="x" />
            </div>
          </Dialog.Close>

          <div className={styles.mobileMenu}>

            <div className={clsx(styles.mobileMenuOption, styles.chosen)}>Simple Swap</div>
            <div className={styles.mobileMenuOption}>
              <span>Multi Asset Swap</span>
              <span className={styles.mobileMenuComingSoon}>(Coming soon)</span>
            </div>
            <div className={styles.mobileMenuOption}>
              <span>Gasless Swap</span>
              <span className={styles.mobileMenuComingSoon}>(Coming soon)</span>
            </div>
            <div className={styles.mobileMenuOption}>
              <span>Limit Order</span>
              <span className={styles.mobileMenuComingSoon}>(Coming soon)</span>
            </div>
            <div className={styles.mobileMenuOption}>
              <span>DCA</span>
              <span className={styles.mobileMenuComingSoon}> (Coming soon)</span>
            </div>

          </div>

        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
