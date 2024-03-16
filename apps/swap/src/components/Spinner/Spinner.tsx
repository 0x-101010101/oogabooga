import Image from 'next/image'
import SpinnerIcon from '@/assets/icons/spinner.svg'
import styles from './Spinner.module.scss'

export function Spinner(props: { isLoading: boolean }) {
  const { isLoading } = props

  if (!isLoading) return null

  return (
    <Image src={SpinnerIcon} alt="loading" className={styles.spinner} />
  )
}
