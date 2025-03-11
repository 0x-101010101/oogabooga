type MessageProps = {
  text: string
  classes?: string
}

const Message = ({ text, classes }: MessageProps) => {
  return (
    <div
      className={`flex flex-col h-full w-full justify-center items-center ${classes}`}
    >
      <p className="text-[12px] text-center text-[#787878]"> {text}</p>
    </div>
  )
}

export default Message
