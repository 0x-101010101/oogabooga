import Image from 'next/image'

type LeaderboardBadgeProps = {
  rank: number
  size?: number
  profileImageUrl?: string
}

const LeaderboardBadge = ({
  rank,
  size,
  profileImageUrl,
}: LeaderboardBadgeProps) => {
  const badgeSrc = `/icons/competition/${rank > 3 ? 4 : rank}-badge.png`

  if (profileImageUrl)
    return (
      <div style={{ height: size, width: size, position: 'relative' }}>
        {profileImageUrl && (
          <Image
            src={profileImageUrl}
            alt="Profile image"
            width={size ?? 25}
            height={size ?? 25}
            className="rounded-full"
          />
        )}
        <Image
          src={badgeSrc}
          alt={`Rank ${rank} badge`}
          width={15}
          height={15}
          className="absolute right-[17px] top-[-3px]"
        />
      </div>
    )

  return (
    <div style={{ height: size, width: size, position: 'relative' }}>
      <div style={{ height: size, width: size }}>
        <Image
          src={badgeSrc}
          alt={`Rank ${rank} badge`}
          width={size ?? 25}
          height={size ?? 25}
        />
      </div>
    </div>
  )
}

export default LeaderboardBadge
