import { reliableFetchJson } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import { CallExecutionError } from 'viem'

export async function extractCallAndDecodeError(
  err: Error,
): Promise<{ code: string; data: string; name?: string } | undefined> {
  if (err instanceof CallExecutionError) {
    const { success, data: parseResult } = z
      .object({ data: z.string() })
      .safeParse(err.walk())
    if (!success) return

    const data = parseResult.data
    const code = data.substring(0, 10)
    const [, res] = await reliableFetchJson(
      z.object({
        result: z.object({
          function: z.record(
            z.string(),
            z.array(z.object({ name: z.string() })).nullable(),
          ),
        }),
      }),
      new Request(
        `https://api.openchain.xyz/signature-database/v1/lookup?function=${parseResult.data}`,
      ),
    )
    if (!res) return { code, data, name: undefined }

    const entry = Object.values(res?.result.function)[0]
    if (!entry) return { code, data, name: undefined }

    return { code, data, name: entry[0].name }
  }
}
