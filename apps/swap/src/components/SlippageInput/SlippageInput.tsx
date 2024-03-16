import { useEffect, useState } from 'react'
import styles from './SlippageInput.module.scss'

type SlippageInputProps = {
  value: string;
  onChange: (value: string) => void;
}

export function SlippageInput(props: SlippageInputProps) {
  const { value, onChange } = props

  const [inputValue, setInputValue] = useState(value)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let newValue = e.target.value

    if (!Number.isNaN(Number(newValue))) {
      newValue = Math.min(100, Number(newValue)).toString()
    } else return

    setInputValue(newValue)
  }

  const handleInputBlur = () => {
    if (inputValue === '' || parseInt(inputValue, 10) === 0) {
      setInputValue('0')
    }
  }

  const handleInputClick = () => {
    if (parseInt(inputValue, 10) === 0) {
      setInputValue('')
    }
  }

  useEffect(() => {
    onChange(inputValue)
  }, [inputValue])

  return (
    <div className={styles.root}>
      <input
        type="number"
        className={styles.input}
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleInputBlur}
        onClick={handleInputClick}
        min="0"
        max="100"
      />
      <span className={styles.percent}>%</span>
    </div>
  )
}
