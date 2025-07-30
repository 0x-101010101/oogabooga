import Image from 'next/image'
import type { SortingType } from '@/lib/constants/constants'

type SortingHeaderProps = {
  header: string
  sortingType: SortingType | undefined
  headerClasses?: string
  containerClasses?: string
}

const SortingHeader = ({
  header,
  sortingType,
  headerClasses,
  containerClasses,
}: SortingHeaderProps) => {
  return (
    <div
      className={`hover:opacity-80 flex flex-row w-full justify-end cursor-pointer ${containerClasses}`}
    >
      {sortingType && (
        <Image
          style={{
            transform:
              sortingType === 'desc' ? 'rotate(0deg)' : 'rotate(180deg)',
          }}
          src="/icons/dropdown-icon.svg"
          alt="Sort Type"
          width={20}
          height={20}
        />
      )}
      <p className={`${headerClasses}`}>{header}</p>
    </div>
  )
}

export default SortingHeader
