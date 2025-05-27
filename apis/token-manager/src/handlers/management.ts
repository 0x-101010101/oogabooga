import { passwordAuth } from '@oogabooga/auth'
import { Elysia, t, tAddress, tEnumNumberLiteral } from '@oogabooga/core/elysia'
import { TOKEN_LIST_SUPPORTED_CHAIN_IDS } from '@oogabooga/tokens'
import { Jimp } from 'jimp'
import {
  DEFAULT_CHAIN_ID,
  IMAGE_DOMAIN,
  publicClients,
  s3,
  tokenService,
} from '../config'

export const management = new Elysia()
  .decorate({
    publicClients: publicClients,
    ts: tokenService,
  })
  .use(passwordAuth('sDjmbGbYZpA1AywXpbetBS5lGNNq2OrPj+dySo6diAA='))
  .group('tags', { tags: ['tags'] }, (app) =>
    app
      .get('/', ({ ts }) => ts.getTags())
      .post('/:label', ({ ts, params: { label } }) => ts.addTag(label), {
        params: t.Object({ label: t.String() }),
      })
      .post(
        '/:label/:token/:chainId',
        ({ ts, params: { label, token, chainId } }) =>
          ts.addTokenTag(chainId, token, label),
        {
          params: t.Object({
            label: t.String(),
            token: tAddress(),
            chainId: tEnumNumberLiteral(TOKEN_LIST_SUPPORTED_CHAIN_IDS),
          }),
        },
      )
      .delete(
        '/:label/:token/:chainId',
        ({ ts, params: { label, token, chainId } }) =>
          ts.removeTokenTag(chainId, token, label),
        {
          params: t.Object({
            label: t.String(),
            token: tAddress(),
            chainId: tEnumNumberLiteral(TOKEN_LIST_SUPPORTED_CHAIN_IDS),
          }),
        },
      )
      .patch(
        '/:label',
        ({ ts, params: { label }, body: { newLabel } }) =>
          ts.renameTag(label, newLabel),
        {
          params: t.Object({ label: t.String() }),
          body: t.Object({ newLabel: t.String() }),
        },
      )
      .delete('/:label', ({ ts, params: { label } }) => ts.removeTag(label), {
        params: t.Object({ label: t.String() }),
      }),
  )
  .group('tokens', { tags: ['tokens'] }, (app) =>
    app
      .get(
        '/',
        async ({ ts, query: { chainId = DEFAULT_CHAIN_ID } }) => {
          const res = await ts.getTokens(chainId)
          return res
        },
        {
          query: t.Object({
            chainId: t.Optional(
              tEnumNumberLiteral(
                TOKEN_LIST_SUPPORTED_CHAIN_IDS,
                DEFAULT_CHAIN_ID,
              ),
            ),
          }),
        },
      )
      .post(
        '/',
        async ({
          ts,
          publicClients,
          body: {
            chainId = DEFAULT_CHAIN_ID,
            address,
            tokenURI,
            tags,
            onTwap = true,
          },
        }) =>
          ts.addTokenWithTags({
            chainId,
            client: publicClients[chainId],
            address,
            tokenURI,
            tags,
            onTwap,
          }),
        {
          body: t.Object({
            chainId: t.Optional(
              t.UnionEnum(TOKEN_LIST_SUPPORTED_CHAIN_IDS, {
                default: DEFAULT_CHAIN_ID,
              }),
            ),
            address: tAddress(),
            tokenURI: t.String({ default: `${IMAGE_DOMAIN}/` }),
            tags: t.Array(t.String()),
            onTwap: t.Optional(t.BooleanString({ default: true })),
          }),
        },
      )
      .delete(
        '/:address',
        ({ params: { address }, body: { chainId = DEFAULT_CHAIN_ID }, ts }) => {
          return ts.removeToken(chainId, address)
        },
        {
          params: t.Object({ address: tAddress() }),
          body: t.Object({
            chainId: t.Optional(
              t.UnionEnum(TOKEN_LIST_SUPPORTED_CHAIN_IDS, {
                default: DEFAULT_CHAIN_ID,
              }),
            ),
          }),
        },
      ),
  )
  .post(
    'image',
    async ({ body }) => {
      const name = body.image.name.replaceAll(' ', '')
      if (await s3.file(name).exists()) {
        throw new Error('File already exists')
      }

      const image = await (await Jimp.read(await body.image.arrayBuffer()))
        .resize({
          h: 256,
          w: 256,
        })
        .getBuffer('image/png')

      await s3.file(name).write(image)

      return `https://images.oogabooga.io/${name}`
    },
    {
      parse: 'formdata',
      body: t.Object({
        image: t.File(),
      }),
      tags: ['image'],
    },
  )
