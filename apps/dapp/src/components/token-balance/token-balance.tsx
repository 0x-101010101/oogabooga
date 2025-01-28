type TokenBalanceProps = {
  balance?: number
}

const TokenBalance = ({ balance }: TokenBalanceProps) => {
  return (
    <div className="flex justify-end text-[12px] text-mainblack-foreground">
      <small> {balance?.toFixed(6)}</small>
    </div>
  )
}

export default TokenBalance
