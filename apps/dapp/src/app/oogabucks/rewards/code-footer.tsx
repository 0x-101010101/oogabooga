const CodeFooter = ({ code }: { code: string }) => (
  <div className="flex flex-col justify-center items center border-t border-border w-full pt-[10px]">
    <p className="text-[#787878] text-[10px] font-medium text-center">
      Code used
    </p>
    <p className="text-white font-medium text-[21px] md:text-[26px] text-center">
      {code}
    </p>
  </div>
)

export default CodeFooter
