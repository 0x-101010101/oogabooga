import Link from 'next/link'
import { getLiquidityProvidersList } from '@/api/ob-api/ob-api'
import type { LiquidityProvider } from '@/api/ob-api/types'
import PatternLayout from '@/components/layouts/pattern-layout'
import { DEFAULT_CHAIN, DEFAULT_CHAIN_ID } from '@/config/env'
import { logger } from '@/lib/pino'

//server fetching
async function getLiquidityProviders(): Promise<LiquidityProvider[]> {
  try {
    return await getLiquidityProvidersList(DEFAULT_CHAIN_ID)
  } catch (error) {
    if (typeof window === 'undefined') {
      logger.error('Failed to fetch liquidity providers:', error)
    }
    return []
  }
}

const Page = async () => {
  const liquidityProviders = await getLiquidityProviders()

  return (
    <PatternLayout>
      <div className=" text-gray-200 p-5 md:p-10">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl font-bold mb-6">FAQ</h1>
          <h2 className="text-2xl font-semibold mt-8 mb-4">
            How does Ooga Booga ensure the best rates?
          </h2>
          <p className="mb-4">
            Ooga Booga currently aggregates {liquidityProviders.length}+
            liquidity sources within the {DEFAULT_CHAIN.name} ecosystem,
            wrapping, bonding, depositing and swapping through multiple
            functions to achieve this.
          </p>

          <h2 className="text-2xl font-semibold mt-8 mb-4">
            Which liquidity sources does Ooga Booga currently aggregate?{' '}
          </h2>
          <p className="mb-4">
            Ooga Booga currently supports the following liquidity providers:
          </p>
          <div className="mb-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {liquidityProviders.map((provider, index) => (
              <span
                key={`${provider}-${index}`}
                className="bg-gray-800 px-3 py-1 rounded-md text-sm"
              >
                {provider}
              </span>
            ))}
          </div>
          <p className="mb-4">
            With more integrations coming soon to provide even better rates and
            liquidity.
          </p>

          <h2 className="text-2xl font-semibold mt-8 mb-4">
            What are the fees associated with using Ooga Booga?
          </h2>
          <p className="mb-4">
            Ooga Booga has a novel fee mechanism where a fee is only charged
            when Ooga Booga&apos;s price beats BEX and Kodiak&apos;s price by at
            least 0.15%, under the condition that both quotes are beaten by at
            least 0.15%, a 0.069% fee is taken from the total amount of tokens
            outputted. These fees are redistributed back to OOGA bonders.
          </p>

          <h2 className="text-2xl font-semibold mt-8 mb-4">
            What are the risks associated with using an aggregator?{' '}
          </h2>
          <p className="mb-4">
            The primary risks come from incorrect user settings; it is important
            to understand slippage and price impact. Output guards ensure that a
            minimum amount of output tokens are always achieved.
          </p>

          <h2 className="text-2xl font-semibold mt-8 mb-4">
            My transaction keeps failing. Where can I contact support?{' '}
          </h2>
          <p className="mb-4">Contact our team in Discord.</p>

          <h2 className="text-2xl font-semibold mt-8 mb-4">
            Can I revoke access to liquidity sources after I’ve used them and
            can I do this on Ooga Booga?
          </h2>
          <p className="mb-4">
            To use Ooga Booga, approvals for individual liquidity sources is
            inherently not required, so liquidity sources don’t have access or
            approvals in the first place. You can however revoke access to Ooga
            Booga’s router through tools such as{' '}
            <Link target="_blank" href="https://Revoke.cash">
              Revoke.cash
            </Link>
          </p>

          <h2 className="text-2xl font-semibold mt-8 mb-4">
            Will I get any points or rewards by using the aggregator?
          </h2>
          <p className="mb-4">Ooga Booga.</p>
        </div>
      </div>
    </PatternLayout>
  )
}

export default Page
