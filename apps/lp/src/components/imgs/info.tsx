export const InfoIcon = ({
  className,
  fill = 'hsl(var(--primary))',
  width = 20,
  height = 20,
  onClick,
}: {
  className?: string
  fill?: string
  width?: number
  height?: number
  onClick?: (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => void
}) => (
  <svg
    className={className}
    width={width}
    height={height}
    viewBox="0 0 20 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    onClick={onClick}
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M4 10C4 6.68629 6.68629 4 10 4C13.3137 4 16 6.68629 16 10C16 13.3137 13.3137 16 10 16C6.68629 16 4 13.3137 4 10ZM10 2C5.58172 2 2 5.58172 2 10C2 14.4183 5.58172 18 10 18C14.4183 18 18 14.4183 18 10C18 5.58172 14.4183 2 10 2ZM11 6V8H9L9 6L11 6ZM11 10L11 14H9L9 11H8V9H10H11L11 10Z"
      fill={fill}
    />
  </svg>
)
