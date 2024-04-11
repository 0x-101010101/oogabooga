import { z } from 'zod'

export const zNumber = z.number().or(z.string()).pipe(z.coerce.number())
export const zBigInt = z.bigint().or(zNumber).pipe(z.coerce.bigint())
