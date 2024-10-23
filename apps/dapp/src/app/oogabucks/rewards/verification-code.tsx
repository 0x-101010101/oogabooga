import CopyLabel from '@/components/copy-label/copy-label'
type VerificationCodeProps = {
  pathPhrase: string | undefined
}

const VerificationCode = ({ pathPhrase }: VerificationCodeProps) => {
  if (!pathPhrase) return null

  return (
    <CopyLabel
      containerClasses="rounded-lg h-[40px] leading-[40px] border border-border px-[14px] w-fit"
      contentToCopy={pathPhrase}
      copyButtonText="Copy"
      labelText={pathPhrase}
      labelTextClasses="text-[13px] normal"
      isSeparated
    />
  )
}

export default VerificationCode
