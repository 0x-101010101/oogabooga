import type { Token } from '@/api/ob-api/types'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { BERA_EPSILON } from '@/lib/constants'
import { getNumberFromBigIntTokenAmount } from '@/lib/utils'
import { useEffect, useMemo, useState } from 'react'
import { Slider } from '../ui/slider'

type PercentSliderProps = {
  token: Token
  inputAmount: string
  setValue: (value: string) => void
  tokenBalance?: number | undefined
  isTradingCompetition?: boolean
}

const PercentSlider = ({
  token,
  inputAmount,
  setValue,
  tokenBalance,
  isTradingCompetition,
}: PercentSliderProps) => {
  const { data } = useTokenBalance({ token, isTradingCompetition })

  const balance = useMemo(
    () =>
      tokenBalance
        ? tokenBalance
        : getNumberFromBigIntTokenAmount(data?.value, data?.decimals),
    [data?.value, data?.decimals, tokenBalance],
  )

  const handleSliderMove = (percent: number) => {
    if (percent === 0) {
      setValue('')
    }

    if (!data && !tokenBalance) return

    let amount = Number(balance) * (percent / 100)
    let amountString = (
      token.isNative && percent === 100
        ? amount > BERA_EPSILON
          ? amount - BERA_EPSILON
          : ''
        : amount
    ).toString()

    if (amountString.includes('e') || amountString === '') return

    const parts = amountString.split('.')
    if (parts[1] && parts[1].length > 6) {
      parts[1] = parts[1].slice(0, 6)
      amountString = parts.join('.')
      amount = Number.parseFloat(amountString)
    }

    setValue(amount.toString())
  }

  const [sliderValue, setSliderValue] = useState<number[]>([0])
  const [isChangedBySlider, setIsChangedBySlider] = useState(false)
  const [isChangedByInput, setIsChangedByInput] = useState(true)

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (isChangedByInput) {
      setIsChangedByInput(false)
      return
    }

    handleSliderMove(sliderValue[0])
    setIsChangedBySlider(true)
  }, [sliderValue])

  //biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (isChangedBySlider) {
      setIsChangedBySlider(false)
      return
    }

    setIsChangedByInput(true)

    if (!inputAmount) {
      setSliderValue([0])
      return
    }

    const percent = Math.round(
      (Number(inputAmount) / (Number(balance) || 1)) * 100,
    )
    setSliderValue([percent])
  }, [inputAmount, balance])

  return (
    <>
      {balance ? (
        <div className="w-full mt-1.5">
          <div className="flex flex-col gap-2">
            <Slider
              defaultValue={[0]}
              max={100}
              step={1}
              value={sliderValue}
              onValueChange={setSliderValue}
            />

            <div className="flex justify-between text-xs">
              {[0, 25, 50, 75, 100].map((value, index) => (
                <div
                  onClick={() => handleSliderMove(value)}
                  key={index}
                  className={`hover:!text-white cursor-pointer mt-[-20px] h-[40px] pt-[18px] text-[10px] px-1 w-[50px] ${index === 0 ? 'pr-[0px]' : index === 1 ? 'pl-[8px]' : index === 3 ? 'pl-[28px]' : index === 4 ? 'pl-0 text-right' : 'pl-[16px]'} 
                        ${
                          sliderValue[0] === value
                            ? 'text-white'
                            : 'text-gray-500'
                        }
                      `}
                >
                  {value}%
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

export default PercentSlider
