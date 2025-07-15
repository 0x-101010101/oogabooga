import type React from 'react'
import type { ReactNode } from 'react'
import { twMerge } from 'tailwind-merge'
import { berachain } from 'viem/chains'
import ObLoader from '@/components/ob-loader/ob-loader'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { isBeraChain } from '@/lib/utils'

interface ObCardProps {
  header?: string
  headerEndAdornment?: ReactNode
  content: ReactNode
  footer?: ReactNode
  containerClasses?: string
  contentClasses?: string
  isFetching?: boolean
}

const ObCard: React.FC<ObCardProps> = ({
  header,
  content,
  footer,
  headerEndAdornment,
  containerClasses = '',
  contentClasses = '',
  isFetching,
}) => {
  return (
    <Card className={`w-full border rounded-lg ${containerClasses}`}>
      {isFetching ? (
        <div className="flex flex-row w-full h-full justify-center items-center">
          <ObLoader />
        </div>
      ) : (
        <>
          {header && (
            <CardHeader className="p-2 lg:px-3.5 xl:px-7 sm:py-3 xl:pt-3 xl:pb-4 border-b flex flex-row justify-between items-center">
              <CardTitle
                className={twMerge(
                  'text-[15px] sm:text-[20px] xl:text-[26px] font-medium sm:font-normal',
                  isBeraChain(berachain.id) ? 'text-white' : '',
                )}
              >
                {header}
              </CardTitle>
              {headerEndAdornment}
            </CardHeader>
          )}
          <CardContent
            className={`p-2 lg:px-3.5 xl:px-7 border-b pb-6 ${contentClasses}`}
          >
            {content}
          </CardContent>
          {footer && (
            <CardFooter className="p-2 lg:px-3.5 xl:px-7 flex flex-col pb-7">
              {footer}
            </CardFooter>
          )}
        </>
      )}
    </Card>
  )
}

export default ObCard
