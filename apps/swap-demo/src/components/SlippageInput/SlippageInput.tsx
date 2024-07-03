import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'

import Toast from '@/components/Toast/Toast'

import styles from './SlippageInput.module.scss'

type SlippageInputProps = {
  value: string
  onChange: (value: string) => void
}

export function SlippageInput(props: SlippageInputProps) {
  const { value, onChange } = props

  const [inputValue, setInputValue] = useState(value)

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = event.target.value.replace(/,/g, '.')
    const regex = /^\d*\.?\d{0,3}$/

    if (rawValue === '') {
      setInputValue('')

      return
    }

    if (regex.test(rawValue) && Number.parseFloat(rawValue) <= 100) {
      const [integerPart, decimalPart = ''] = rawValue.split('.')
      const isDecimalInProgress = rawValue.includes('.')
      const integerParsed = (Number.parseFloat(integerPart) || 0).toString()

      const formattedValue = `${integerParsed}${
        isDecimalInProgress || decimalPart ? `.${decimalPart}` : ''
      }`

      setInputValue(formattedValue)
    }
  }

  const handleInputBlur = () => {
    let newValue = inputValue.trim()
    if (newValue.endsWith('.') || newValue.endsWith(',')) {
      newValue = newValue.slice(0, -1)
    }

    if (newValue === '0')
      toast(<Toast text="The slippage tollerance can't be 0." />)

    if (Number.parseFloat(newValue) < 0.05)
      toast(
        <Toast text="This transaction is likely to fail as slippage tolerance is too low." />,
      )

    if (newValue === '' || Number.parseFloat(newValue) === 0) {
      newValue = '0.5'
    }

    setInputValue(newValue)
  }

  const handleInputClick = () => {
    if (Number.parseFloat(inputValue) === 0) {
      setInputValue('')
    }
  }

  useEffect(() => {
    onChange(inputValue)
  }, [inputValue, onChange])

  return (
    <div className={styles.root}>
      <label htmlFor="slippageInput" className={styles.label}>
        <input
          type="text"
          id="slippageInput"
          className={styles.input}
          value={inputValue}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          onClick={handleInputClick}
        />
      </label>
      <span
        className={styles.percent}
        onKeyUp={() => document?.getElementById('slippageInput')?.focus()}
        onClick={() => document?.getElementById('slippageInput')?.focus()}
      >
        %
      </span>
    </div>
  )
}
