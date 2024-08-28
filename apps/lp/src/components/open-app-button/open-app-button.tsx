'use client'
import React from 'react'
import posthog from 'posthog-js'
import { Button } from '@/components/ui/button'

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
