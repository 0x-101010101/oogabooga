import Image from 'next/image'
import Link from 'next/link'

type LeaderboardBadgeProps = {
  rank: number
  size?: number
  profileImageUrl?: string
  username?: string
}

const LeaderboardBadge = ({
  rank,
  size,
  profileImageUrl,
  username,
}: LeaderboardBadgeProps) => {
  const badgeSrc = `/icons/competition/${rank > 3 ? 4 : rank}-badge.png`
  const tweeterUrl = `https://x.com/${username}`

  if (profileImageUrl && username)
    return (
      <Link href={tweeterUrl} target="_blank">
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
            className="absolute right-[-4px] top-[-3px]"
          />
        </div>
      </Link>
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
