import FooterLink from '@/components/footer/footer-link'
import SocialButtons from '@/components/social-buttons/social-buttons'
import { FOOTER_LINKS } from '@/lib/constants'
import Image from 'next/image'
import Link from 'next/link'

const Footer = () => {
  return (
    <footer className="sm:border-t p-4 sm:py-4 2xl:px-20 flex flex-row items-center header-shadow bg-mainblack z-20 justify-center">
      <div className="w-full max-w-screen-xl flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <div className="flex flex-row gap-6 sm:gap-12 mb-2 flex-wrap items-center">
            {FOOTER_LINKS.map((link, index) => (
              <FooterLink key={index} link={link} />
            ))}

            <FooterLink
              link={{
                text: 'PRIVACY POLICY',
                subText: 'LEGAL TERMS',
                link: '/privacy-policy',
              }}
              visibleXs
            />
            <FooterLink
              link={{
                text: 'SECURITY AUDIT',
                subText: 'POWERED BY ZELLIC',
                link: 'https://github.com/Zellic/publications/blob/master/Ooga%20Booga%20-%20Zellic%20Audit%20Report.pdf',
              }}
              visibleXs
            />
          </div>

          <div className="flex flex-row gap-1 items-center justify-center sm:justify-start">
            <Link
              href="/privacy-policy"
              className="text-mainblack-foreground text-[10px] hidden sm:flex hover:text-white mr-2"
              target="_blank"
            >
              PRIVACY POLICY
            </Link>

            <SocialButtons size={20} containerClasses="!gap-1" />
          </div>
        </div>

        <div className="flex flex-col items-center sm:items-end gap-2">
          <div className="hidden sm:flex flex-row gap-2 items-center">
            <p className="audiowide-regular text-[18px] leading-[18px]  text-primary text-left sm:text-right">
              OOGA
              <br />
              BOOGA
            </p>
            <Image src="/logo.svg" alt="Logo" width={31} height={37} />
          </div>
          <p className="text-[10px] text-white sm:text-mainblack-foreground py-1">
            2024 OOGA BOOGA. ALL RIGHTS RESERVED
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
