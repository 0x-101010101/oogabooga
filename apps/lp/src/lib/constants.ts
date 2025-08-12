import type { FootLink } from '@/lib/types'

export const XL_2_SCREEN_WIDTH = 1536
export const SM_SCREEN_WIDTH = 640
export const WRAPPED_NATIVE_TOKEN_ADDRESS =
  '0x7507c1dc16935B82698e4C63f2746A2fCf994dF8'

export const FOOTER_LINKS: FootLink[] = [
  { text: 'TERMS OF USE', subText: 'LEGAL TERMS', link: '/terms-of-use' },
  {
    text: 'DOCS',
    subText: 'LEARN MORE',
    link: 'https://docs.oogabooga.io/',
  },
  {
    text: 'SECURITY AUDIT',
    subText: 'ZELLIC REPORT',
    link: 'https://github.com/Zellic/publications/blob/master/Ooga%20Booga%20-%20Zellic%20Audit%20Report.pdf',
  },
]

export enum Breakpoints {
  XS = 'xs',
  SM = 'sm',
  MD = 'md',
  LG = 'lg',
  XL = 'xl',
  XXL = '2xl',
}

export const BREAKPOINTS: { [key in Breakpoints]: number } = {
  [Breakpoints.XS]: 0,
  [Breakpoints.SM]: 640,
  [Breakpoints.MD]: 768,
  [Breakpoints.LG]: 1024,
  [Breakpoints.XL]: 1280,
  [Breakpoints.XXL]: 1536,
}
