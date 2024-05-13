import CrossIcon from '@/assets/icons/cross.svg'
import { RoutesChart } from '@/components/RoutesChart/RoutesChart'
import { setIsRoutesChartModalOpen, useModals } from '@/store/modals/model'
import * as Dialog from '@radix-ui/react-dialog'
import { useUnit } from 'effector-react'
import Image from 'next/image'
import styles from './RoutesChartModal.module.scss'

export function RoutesChartModal() {
  const { isRoutesChartModalOpen } = useModals()

  const setIsRoutesChartModalOpenEvt = useUnit(setIsRoutesChartModalOpen)

  return (
    <Dialog.Root
      open={isRoutesChartModalOpen}
      onOpenChange={(isOpen) => {
        setIsRoutesChartModalOpenEvt(isOpen)
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={styles.dialogOverlay} />
        <Dialog.Content className={styles.dialogContent}>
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

          <h3 className={styles.modalTitle}>Route Chart</h3>

          <RoutesChart />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
