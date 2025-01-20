import { reliableFetchJson } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { z } from '@oogabooga/core/zod'
import NodeCache from 'node-cache'
import { TWITTER_TOKEN } from '../config'

export const twitterCache = new NodeCache()

const fetchTwitterProfilePictures = async (profiles: string[]) => {
  if (profiles.length === 0) {
    return []
  }
  // Create a local cache with lite sql
  const batchSize = 100
  return _.parallel(
    10,
    _.range(0, profiles.length, (i) => i, batchSize).toArray(),
    async (i) => {
      const usernamesBatch = profiles.slice(i, i + batchSize)
      const params = new URLSearchParams([
        ['usernames', usernamesBatch.join(',')],
        ['user.fields', 'profile_image_url'],
      ])
      const req = new Request(
        `https://api.x.com/2/users/by?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${TWITTER_TOKEN}`,
          },
        },
      )
      const [err, res] = await reliableFetchJson(
        z.object({
          data: z.array(
            z.object({
              username: z.string(),
              profile_image_url: z.string(),
            }),
          ),
        }),
        req,
      )
      if (err) {
        logger.error('Failed to get profile picture', err)
        return []
      }
      return res?.data
    },
  ).then((res) => res.flat())
}

export const getTwitterProfilePicturesCached = async (usernames: string[]) => {
  // Check if in cache
  const profiles = usernames.map((username) => {
    const twitterProfileUrl = twitterCache.get<string>(username)
    if (twitterProfileUrl) {
      return { username, twitterProfileUrl }
    }
    return { username }
  })

  const twitterProfiles = new Map<string, string>()

  // Add the cached profiles
  profiles
    .filter((x) => x.twitterProfileUrl !== undefined)
    .forEach((x) => twitterProfiles.set(x.username, x.twitterProfileUrl))

  const profilesNotCached = profiles
    .filter((x) => !x.twitterProfileUrl)
    .map(({ username }) => username)

  // Find the profiles if any
  const newProfiles = await fetchTwitterProfilePictures(profilesNotCached)
  newProfiles.forEach((profile) => {
    // Add to cache
    twitterCache.set(profile.username, profile.profile_image_url)
    // Add to results
    twitterProfiles.set(profile.username, profile.profile_image_url)
  })
  if (newProfiles.length > 0) {
    logger.info(`Fetched ${newProfiles.length} new twitter profiles`)
  }

  return twitterProfiles
}
