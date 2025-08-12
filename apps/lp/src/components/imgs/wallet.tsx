export const Wallet = ({
  className,
  fill = 'hsl(var(--accent-foreground))',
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
    viewBox="0 0 21 21"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    onClick={onClick}
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M2.5 6.5C2.5 4.84315 3.84315 3.5 5.5 3.5H12.5C14.1569 3.5 15.5 4.84315 15.5 6.5C17.1569 6.5 18.5 7.84315 18.5 9.5V14.5C18.5 16.1569 17.1569 17.5 15.5 17.5H5.5C3.84315 17.5 2.5 16.1569 2.5 14.5V6.5ZM12.5 5.5C13.0523 5.5 13.5 5.94772 13.5 6.5H4.5C4.5 5.94772 4.94772 5.5 5.5 5.5H12.5ZM4.5 14.5V8.5H15.5C16.0523 8.5 16.5 8.94772 16.5 9.5V14.5C16.5 15.0523 16.0523 15.5 15.5 15.5H5.5C4.94772 15.5 4.5 15.0523 4.5 14.5ZM12.5 12.5L15.5 12.5V10.5L12.5 10.5L12.5 12.5Z"
      fill={fill}
    />
  </svg>
)
