import type { CallData } from '@/api/ob-api/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useObConfig } from '@/hooks/use-ob-config'
import { useObSendTransaction } from '@/hooks/use-ob-send-transaction'
import { useObSound } from '@/hooks/use-ob-sound'
import { formatAddressString } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useCallback } from 'react'

type RegisterOnchainProps = {
  registerCallData: CallData | null
  refetchRegistered: () => void
}

const RegisterOnchain = ({
  registerCallData,
  refetchRegistered,
}: RegisterOnchainProps) => {
  const { address } = useObConfig()
  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()

  const { sendTransaction, isPending } = useObSendTransaction({
    successMessage: 'Signed successfully',
    onSuccess: () => {
      setConfettiVisible(true)
      playOogaBooga()

      refetchRegistered()
    },
  })

  const handleSign = useCallback(async () => {
    if (!registerCallData) return

    sendTransaction({
      to: registerCallData.calldata.to,
      data: registerCallData.calldata.calldata,
    })
  }, [registerCallData, sendTransaction])

  return (
    <div
      className={`justify-between h-full flex flex-col gap-2 border-t md:border-t-0 pt-4 md:pt-0 mt-4 md:mt-0 md:border-l w-full border-[#404040] md:pl-8 ${registerCallData ? 'opacity-100' : 'opacity-75'} `}
    >
      <div className="flex flex-col gap-1">
        <p className="text-[#787878] text-[10px]">Step 2</p>
        <p className="text-white text-[20px]">Verify your wallet</p>
        <p className="text-[#787878] text-[13px]">
          This will be used only for verification
        </p>
      </div>
      <div className="flex flex-col md:flex-row gap-2 w-full md:min-w-[300px]">
        <div
          className={`flex flex-col gap-[1px] border rounded-lg overflow-hidden bg-[#404040] md:w-[150px]`}
        >
          <Input
            disabled={true}
            placeholder="Address"
            className="rounded-l-none w-full md:w-[400px] bg-[#404040] border-0"
            value={address ? formatAddressString(address) : ''}
          />
        </div>
        <Button
          className="h-[50px] w-full md:w-[90px]"
          onClick={handleSign}
          isLoading={isPending}
          disabled={!registerCallData}
        >
          Verify
        </Button>
      </div>
    </div>
  )
}

export default RegisterOnchain
