import BondFormProvider from '@/app/bond/bond-form-provider'
import BondTypeTabs from '@/app/bond/bond-type-tabs'
import Confetti from '@/components/confeti/confetti'
import PatternLayout from '@/components/layouts/pattern-layout'
import ObCard from '@/components/ob-card/ob-card'
import Image from 'next/image'
import Link from 'next/link'

const Page = () => {
  return (
    <PatternLayout>
      <div className="w-full p-4 2xl:px-20 flex flex-col items-center justify-center">
        <ObCard
          containerClasses="mb-4! flex flex-col flex-1 lg:min-w-[520px] xl:min-w-[1200px] w-full max-w-[1200px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden  bg-[#1A1A1A]! pb-0! py-0!"
          contentClasses="flex flex-col justify-start items-center border-none grow py-0!"
          content={
            <div className="w-full flex flex-row px-4 justify-between items-center">
              <div>
                <p className="text-[26px] font-medium">
                  Prepare to bond – launching soon!
                </p>
                <p className="text-[13px] text-[#787878]">
                  You'll be able to bond your tokens within the first week.
                </p>
                <Link
                  href="https://t.co/C6R9L0cBYl"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <p className="text-[13px] underline hover:opacity-80 cursor-pointer">
                    Why?
                  </p>
                </Link>
              </div>
              <Image
                src="/airdrop-banner-bera-n.png"
                alt="airdrop bond bera"
                width={160}
                height={114}
              />
            </div>
          }
        />
        <div className="flex flex-row gap-2 w-full sm:w-fit">
          <BondFormProvider>
            <BondTypeTabs />
          </BondFormProvider>
          <Confetti />
        </div>
      </div>
    </PatternLayout>
  )
}

export default Page
