import Image from 'next/image'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { getCurrentTheme } from '@/lib/theme'
import { AppTheme } from '@/lib/types'

export default function NotFound() {
  const theme = getCurrentTheme()
  const isHyperliquid = theme === AppTheme.HYPERLIQUID

  return (
    <div
      className="flex flex-1 justify-center items-center py-8 px-4"
      style={{
        background: `url('/pattern.png') repeat black`,
      }}
    >
      <div className="rounded-lg border bg-card text-card-foreground shadow-xs p-8 md:p-12 max-w-md w-full">
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-6">
            <div className="text-[100px] md:text-[140px] font-bold leading-none audiowide-regular text-primary opacity-20 select-none flex">
              <span>4</span>
              <span className="relative">
                0
                <Image
                  src={isHyperliquid ? '/crying-bera.png' : '/sad-bera.png'}
                  alt="Page not found"
                  width={80}
                  height={80}
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 drop-shadow-2xl md:w-25 md:h-25"
                />
              </span>
              <span>4</span>
            </div>
          </div>

          <h1 className="text-xl md:text-2xl font-bold text-white mb-3">
            {isHyperliquid
              ? 'Oops! Wrong Portal'
              : 'Ooga Booga... Page Not Found'}
          </h1>

          <p className="text-text-secondary mb-8 text-sm">
            {isHyperliquid
              ? "This page got lost in hyperspace. Let's get you back on track."
              : "Looks like this page wandered off into the jungle. Don't worry, we'll help you find your way back."}
          </p>

          <Link href="/" className="w-full">
            <Button className="w-full">
              {isHyperliquid ? 'Back to Trading' : 'Back to the Jungle'}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
