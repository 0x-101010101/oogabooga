type PaginationProps = {
  page: number
  size: number
  total: number
  onPageChange: (page: number) => void
}

const Pagination = ({ page, size, total, onPageChange }: PaginationProps) => {
  const totalPages = Math.ceil(total / size)

  const handlePageChange = (newPage: number) => {
    if (newPage >= 0 && newPage < totalPages) {
      onPageChange(newPage)
    }
  }

  return (
    <div className="flex flex-row items-center justify-center mt-4 w-full">
      <div>
        <button
          onClick={() => handlePageChange(page - 1)}
          disabled={page === 0}
          className=" text-[#787878] text-[13px] disabled:opacity-50 cursor-pointer hover:text-white disabled:hover:text-[#787878] disabled:hover:cursor-not-allowed"
        >
          {'<'}
        </button>
        <span className="mx-2 text-[#787878] text-[13px]">
          Page {page + 1} of {totalPages}
        </span>
        <button
          onClick={() => handlePageChange(page + 1)}
          disabled={page === totalPages - 1}
          className=" text-[#787878] text-[13px] disabled:opacity-50 cursor-pointer hover:text-white disabled:hover:text-[#787878] disabled:hover:cursor-not-allowed"
        >
          {'>'}
        </button>
      </div>
    </div>
  )
}

export default Pagination
