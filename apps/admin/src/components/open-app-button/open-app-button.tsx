'use client'
import { Button } from '@/components/ui/button'

type OpenAppButtonProps = {
  eventName: string
  buttonText: string
}

const OpenAppButton = ({ buttonText }: OpenAppButtonProps) => {
  return <Button>{buttonText}</Button>
}

export default OpenAppButton
