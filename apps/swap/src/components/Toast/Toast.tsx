import Link from 'next/link'

type Props = {
  link?: {
    text: string,
    link: string
  },
  text: string,
}

export default function Toast({ text, link }: Props) {
  return (
    <div>
      <span>{text}</span>
      <br />
      {link && <Link href={link.link} rel="noopener noreferrer" target="_blank">{link.text}</Link>}
    </div>
  )
}
