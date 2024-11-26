import { Button } from '@/components/ui/button'
import { IS_DEV_ENV } from '@/config/env'
import { SOCIAL_MEDIA_LINKS } from '@/lib/constants'
import Link from 'next/link'
import { redirect } from 'next/navigation'

type ErrorProps = {
  error: Error & { digest?: string }
  reset: () => void
}

const ErrorMessage = ({ error }: ErrorProps) => (
  <div
    className="flex flex-col bg-slate-100 min-h-screen bg-cover z-0 justify-between w-full"
    style={{
      background: `url('/ob-bg.jpg') center center repeat black`,
      backgroundSize: `cover`,
    }}
  >
    <div className="flex flex-grow flex-col">
      <div className="flex flex-row justify-center items-center h-full text-center flex-grow">
        <div className="border bg-mainblack rounded-lg p-6 max-w-[450px] z-20">
          <h1 className="font-semibold text-2xl text-white mb-4">
            Oops! Something went wrong.
          </h1>
          <p className="text-sm text-mainblack-foreground pb-8">
            This is embarrassing but the app died. Use the button below to try
            again and contact us via Discord if the issue persists (best to copy
            details below).
          </p>
          {IS_DEV_ENV && (
            <textarea
              readOnly
              className="w-full p-2 mb-4 text-sm text-mainblack-foreground bg-gray-200 rounded min-h-[100px]"
              value={`Error: ${error.message}\nStack: ${error.stack || 'N/A'}`}
            />
          )}
          <div className="flex flex-col gap-2">
            <Button onClick={() => redirect('/')}>Try again</Button>
            <Link
              href={SOCIAL_MEDIA_LINKS.discord}
              className="text-primary underline"
              target="_blank"
            >
              Contact us via Discord
            </Link>
          </div>
        </div>
      </div>
    </div>
  </div>
)

export default ErrorMessage
