'use client'

import NavigationLink from '@/components/header/navigation-link'
import { HEADER_NAVIGATION_LINKS } from '@/components/header/navigation/constant'
import { CONFIG } from '@/config/env'
import { usePathname } from 'next/navigation'

export function Navigation() {
  const path = usePathname()

  return (
    <div className="hidden md:flex flex-row gap-4">
      {HEADER_NAVIGATION_LINKS.filter((item) =>
        CONFIG.IS_OOGA_BUCKS_ENABLED ? true : item.label !== 'Ooga Bucks',
      ).map((link, i) => {
        const isActive =
          path === link.address ||
          (path.includes('oogabucks') &&
            path.includes(link.address.substring(1)) &&
            link.address.substring(1) !== '')

        return (
          <NavigationLink
            key={i}
            address={link.address}
            active={isActive}
            text={link.label}
            imgSrc={link.imgSrc}
            imgSize={14}
            imgClasses="relative top-[-10px] left-[0px]"
          />
        )
      })}
    </div>
  )
}
