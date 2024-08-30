import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type React from 'react'
import type { ReactNode } from 'react'

interface ObCardProps {
  header?: string
  headerEndAdornment?: ReactNode
  content: ReactNode
  footer?: ReactNode
  containerClasses?: string
  contentClasses?: string
}

const ObCard: React.FC<ObCardProps> = ({
  header,
  content,
  footer,
  headerEndAdornment,
  containerClasses = '',
  contentClasses = '',
}) => {
  return (
    <Card className={`w-full border rounded-lg m-2 ${containerClasses}`}>
      {header && (
        <CardHeader className="p-2 lg:px-3.5 xl:px-7 sm:py-3 xl:pt-3 xl:pb-4 border-b flex flex-row justify-between items-center">
          <CardTitle className="text-[15px] sm:text-[20px] xl:text-[26px] font-medium sm:font-normal">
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
    </Card>
  )
}

export default ObCard
