import Image from 'next/image'
import { Button } from '@/components/ui/button'

type UserOutOfTabProps = {
  onResume: () => void
}

const UserOutOfTab = ({ onResume }: UserOutOfTabProps) => {
  return (
    <div className="flex flex-col justify-center items-center gap-4 text-center">
      <Image
        src="/animations/helix-bera.gif"
        alt="Bera out of the tab"
        width={350}
        height={350}
      />

      <div>
        <p className="text-[20px] font-medium text-white leading-[40px]">
          Live Updates Are Paused.
        </p>
        <p className="text-[#9DA7B5] text-[13px] ">
          Real-time data fetching has been temporarily stopped to reduce
          background activity. Click the button to resume live pricing and
          routing suggestions.
        </p>
      </div>

      <Button onClick={onResume} size="sm" className="px-4! text-[13px]">
        <Image
          src="/icons/refrash-black.svg"
          alt="refresh"
          width={20}
          height={20}
          className="mr-1"
        />
        Resume
      </Button>
    </div>
  )
}

export default UserOutOfTab
