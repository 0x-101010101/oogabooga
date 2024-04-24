import Link from 'next/link'
import styles from './Toast.module.scss'

type Props = {
  link?: {
    text: string
    link: string
  }
  text: string
}

export default function Toast({ text, link }: Props) {
  return (
    <div className={styles.root}>
      <span>{text}</span>
      <br />
      {link && (
        <Link
          href={link.link}
          className={styles.link}
          rel="noopener noreferrer"
          target="_blank"
        >
          {link.text}
        </Link>
      )}
    </div>
  )
}
