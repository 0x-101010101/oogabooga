import * as Dialog from '@radix-ui/react-dialog'
import { setIsRoutesChartModalOpen, useModals } from '@/store/modals/model'
import { useUnit } from 'effector-react'
import Image from 'next/image'
import CrossIcon from '@/assets/icons/cross.svg'
import { RoutesChart } from '@/components/RoutesChart/RoutesChart'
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
          <Dialog.Title className={styles.dialogTop}>
            <Dialog.Close asChild>
              <div className={styles.closeButtonContainer}>
                <Image color="black" className={styles.closeButton} src={CrossIcon} alt="x" />
              </div>
            </Dialog.Close>
          </Dialog.Title>

          <RoutesChart />

        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
