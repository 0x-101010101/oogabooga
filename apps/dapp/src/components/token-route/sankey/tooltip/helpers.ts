import { roundAmount } from '@/lib/utils'

export const formatPoolName = (poolName?: string) => {
  if (!poolName) {
    return ''
  }

  const poolNameArr = poolName.split(' ')
  if (poolNameArr.length > 1) {
    const percentage = poolNameArr[1].includes('/')
      ? poolNameArr[1]
      : poolNameArr[1].replace('%', '')

    return `${poolNameArr[0]} ${roundAmount(percentage, 3)}%`
  } else {
    return poolName
  }
}
