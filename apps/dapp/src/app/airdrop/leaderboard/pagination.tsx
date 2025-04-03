import Image from 'next/image'

type PaginationProps = {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

const Pagination = ({ page, totalPages, onPageChange }: PaginationProps) => {
  const handlePreviousPage = () => {
    if (page > 1) {
      onPageChange(page - 1)
    }
  }

  const handleNextPage = () => {
    if (page < totalPages) {
      onPageChange(page + 1)
    }
  }

  return (
    <div className="flex flex-row justify-between w-full pt-1">
      <Image
        src="/icons/arrow-right.png"
        alt="arrow left"
        width={20}
        height={20}
        className={`transform rotate-180 cursor-pointer hover:opacity-60 ${
          page > 1 ? '' : ' opacity-40 hover:opacity-40! cursor-default!'
        }`}
        onClick={handlePreviousPage}
      />
      <p className="text-[13px]">
        Page {page} of {totalPages}
      </p>
      <Image
        src="/icons/arrow-right.png"
        alt="arrow right"
        width={20}
        height={20}
        className={` cursor-pointer hover:opacity-60 ${
          page < totalPages
            ? ''
            : ' opacity-40 hover:opacity-40! cursor-default!'
        }`}
        onClick={handleNextPage}
      />
    </div>
  )
}

export default Pagination
