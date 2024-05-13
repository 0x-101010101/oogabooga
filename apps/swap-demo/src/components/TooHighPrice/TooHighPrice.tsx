import CheckIcon from '@/assets/icons/check-white.svg'
import * as Checkbox from '@radix-ui/react-checkbox'
import Image from 'next/image'
import styles from './TooHighPrice.module.scss'

type Props = {
  onCheck: (checked: boolean) => void
  checked: boolean
}

export function TooHighPrice({ onCheck, checked }: Props) {
  return (
    <div className={styles.root}>
      <div className={styles.text}>
        I understand I may loose a portion of my funds due to high price impact.
      </div>
      <Checkbox.Root
        onCheckedChange={onCheck}
        className={styles.checkboxRoot}
        checked={checked}
      >
        <Checkbox.Indicator className={styles.checkboxIndicator}>
          <Image src={CheckIcon} alt="." />
        </Checkbox.Indicator>
      </Checkbox.Root>
    </div>
  )
}
