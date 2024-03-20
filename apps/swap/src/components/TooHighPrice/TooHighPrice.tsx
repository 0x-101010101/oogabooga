import * as Checkbox from '@radix-ui/react-checkbox'
import CheckIcon from '@/assets/icons/check-white.svg'
import Image from 'next/image'
import styles from './TooHighPrice.module.scss'

export function TooHighPrice(props: { onChange: () => void }) {
  const { onChange } = props
  return (
    <div className={styles.root}>
      <div className={styles.text}>
        I understand I may loose a portion of my funds due to high price impact.
      </div>
      <Checkbox.Root onCheckedChange={onChange} className={styles.checkboxRoot} defaultChecked={false}>
        <Checkbox.Indicator className={styles.checkboxIndicator}>
          <Image src={CheckIcon} alt="." />
        </Checkbox.Indicator>
      </Checkbox.Root>
    </div>
  )
}
