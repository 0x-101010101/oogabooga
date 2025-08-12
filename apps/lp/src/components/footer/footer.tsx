'use client'
import Link from 'next/link'
import { Logo } from '@/components/imgs/logo'
import { usePageSize } from '@/hooks/use-page-size'

const Footer = () => {
  const { isMobile } = usePageSize()
  return (
    <footer className="flex flex-col gap-5 items-center justify-center w-full">
      <div className="w-full flex flex-col lg:flex-row justify-between items-center ">
        <div className="w-full lg:w-fit flex flex-row gap-4 items-center justify-between lg:justify-center">
          <Logo height={isMobile ? 20 : 30} width={isMobile ? 20 : 30} />

          <div className="flex flex-row gap-2 lg:gap-3">
            <Link
              href="/privacy-policy"
              className="text-[#787878] text-xs lg:text-[8px] hover:text-white"
              target="_blank"
            >
              PRIVACY POLICY
            </Link>
            <Link
              href="/legal-terms"
              className="text-[#787878] text-xs lg:text-[8px] hover:text-white"
              target="_blank"
            >
              LEGAL TERMS
            </Link>
          </div>
        </div>

        <p className="hidden lg:flex text-[8px] text-[#787878] ">
          2025 OOGA BOOGA. ALL RIGHTS RESERVED
        </p>
      </div>
    </footer>
  )
}

export default Footer
