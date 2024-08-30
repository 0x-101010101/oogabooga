'use client'
import { Button } from '@/components/ui/button'
import posthog from 'posthog-js'
import React from 'react'

type OpenAppButtonProps = {
  eventName: string
  buttonText: string
}

const OpenAppButton = ({ eventName, buttonText }: OpenAppButtonProps) => {
  return (
    <Button
      onClick={() => {
        posthog.capture(eventName, {
          user_name: 'Max the Hedgehog',
        })
      }}
    >
      {buttonText}
    </Button>
  )
}

export default OpenAppButton
