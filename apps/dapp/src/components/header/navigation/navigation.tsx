'use client'

import NavigationLink from '@/components/header/navigation-link'
import { NavigationLabels } from '@/components/header/navigation/constant'
import { CONFIG } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePathname } from 'next/navigation'

export function Navigation() {
  const path = usePathname()
  const { HEADER_NAVIGATION_LINKS } = useObConfig()

  return (
    <div className="hidden lg:flex flex-row gap-0">
      {HEADER_NAVIGATION_LINKS.filter(
        (item) =>
          (CONFIG.IS_OOGA_BUCKS_ENABLED
            ? true
            : item.label !== NavigationLabels.OogaBucks) &&
          (CONFIG.IS_TRADING_COMPETITION_ENABLED
            ? true
            : item.label !== NavigationLabels.TradeAThon),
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
