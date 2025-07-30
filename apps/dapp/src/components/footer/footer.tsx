import Link from 'next/link'
import FooterLink from '@/components/footer/footer-link'
import { Logo } from '@/components/imgs/logo'
import SocialButtons from '@/components/social-buttons/social-buttons'
import { FOOTER_LINKS } from '@/lib/constants/constants'

const Footer = () => {
  return (
    <footer className="sm:border-t p-4 sm:py-4 2xl:px-20 flex flex-row items-center header-shadow bg-mainblack z-20 justify-center">
      <div className="w-full max-w-(--breakpoint-xl) flex flex-col sm:flex-row justify-between gap-4">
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
          </div>

          <div className="flex flex-row gap-1 items-center justify-center sm:justify-start">
            <Link
              href="/privacy-policy"
              className="text-mainblack-foreground text-[10px] hidden sm:flex hover:text-white mr-2"
              target="_blank"
            >
              PRIVACY POLICY
            </Link>

            <SocialButtons size={20} containerClasses="gap-1!" />
          </div>
        </div>

        <div className="flex flex-col items-center sm:items-end gap-2">
          <div className="hidden sm:flex flex-row gap-2 items-center">
            <p
              className={`audiowide-regular text-[18px] leading-[18px]  text-primary text-left sm:text-right`}
            >
              OOGA
              <br />
              BOOGA
            </p>
            <Logo height={37} width={31} />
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
