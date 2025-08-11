'use client'

import { usePathname } from 'next/navigation'
import NavigationLink from '@/components/header/navigation-link'
import { useObConfig } from '@/hooks/use-ob-config'

export function Navigation() {
  const path = usePathname()
  const { HEADER_NAVIGATION_LINKS } = useObConfig()

  return (
    <div className="hidden lg:flex flex-row gap-0">
      {HEADER_NAVIGATION_LINKS.map((link, i) => {
        const isActive = path === link.address

        return (
          <NavigationLink
            key={i}
            address={link.address}
            active={isActive}
            disabled={link.disabled}
            text={link.label}
            imgSrc={link.imgSrc}
            dropDownContent={link.dropDownContent}
            imgSize={14}
            imgClasses="relative top-[-10px] left-[0px]"
          />
        )
      })}
    </div>
  )
}
