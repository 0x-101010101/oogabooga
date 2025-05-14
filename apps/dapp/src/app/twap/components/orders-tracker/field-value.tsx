import TokenInfo from '@/components/token-info/token-info'
import { isEqualAddress } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import type { Address } from 'viem'

type FieldValueProps = {
  fieldName: string
  fieldValue: string
  tokenAddress?: string
}

const FieldValue = ({
  fieldName,
  fieldValue,
  tokenAddress,
}: FieldValueProps) => {
  const tokenList = useOBStore.use.tokenList()
  const token = tokenAddress
    ? tokenList.find((token) =>
        isEqualAddress(token.address, tokenAddress as Address),
      )
    : undefined

  return (
    <div className="flex flex-col justify-start items-start gap-[5px] ">
      <div className="text-[#787878]  text-[10px] font-medium leading-[10px]">
        {fieldName}
      </div>
      <div className="text-white text-[13px] font-medium leading-[20px] w-full flex flex-row gap-1 items-center justify-start">
        <p className="m-0"> {fieldValue}</p>
        {token?.tokenURI && (
          <TokenInfo
            address={token.address as Address}
            hideSymbol
            imageSize={15}
            disableExtraMt
          />
        )}
      </div>
    </div>
  )
}

export default FieldValue
