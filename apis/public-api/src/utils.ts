import { PrepareTransactionRequestReturnType } from 'viem'
import { z } from 'zod'

export const zNumber = z.number().or(z.string()).pipe(z.coerce.number())
export const zBigInt = z.bigint().or(zNumber).pipe(z.coerce.bigint())

export const formatPreparedTx = (tx: PrepareTransactionRequestReturnType) => {
  return {
    from: tx.from,
    to: tx.to,
    value: tx.value?.toString(),
    data: tx.data,
    gas: tx.gas?.toString(),
  }
}
