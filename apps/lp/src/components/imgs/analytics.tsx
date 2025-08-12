export const AnalyticsIco = ({
  className,
  fill = 'hsl(var(--primary))',
  width = 25,
  height = 30,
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
    fill="none"
    height={height}
    viewBox="0 0 24 24"
    width={width}
    xmlns="http://www.w3.org/2000/svg"
    onClick={onClick}
  >
    <path
      d="M8 16V11M12 16V8M16 16V14M18 4L6 4C4.89543 4 4 4.89543 4 6V18C4 19.1046 4.89543 20 6 20H18C19.1046 20 20 19.1046 20 18V6C20 4.89543 19.1046 4 18 4Z"
      stroke={fill}
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="2"
    />
  </svg>
)
