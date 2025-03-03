import { passwordAuth } from '@oogabooga/auth'
import { Elysia, t, tAddress } from '@oogabooga/core/elysia'
import { TokenService } from '@oogabooga/tokens'
import { Jimp } from 'jimp'
import { chainClient, db, s3 } from '../config'

export const management = new Elysia()
  .decorate({
    ts: new TokenService(db),
    client: chainClient,
  })
  .use(passwordAuth('sDjmbGbYZpA1AywXpbetBS5lGNNq2OrPj+dySo6diAA='))
  .group('tags', { tags: ['tags'] }, (app) =>
    app
      .get('/', ({ ts }) => ts.getTags())
      .post('/:label', ({ ts, params: { label } }) => ts.addTag(label), {
        params: t.Object({ label: t.String() }),
      })
      .post(
        '/:label/:token',
        ({ ts, params: { label, token } }) => ts.addTokenTag(token, label),
        {
          params: t.Object({ label: t.String(), token: tAddress() }),
        },
      )
      .delete(
        '/:label/:token',
        ({ ts, params: { label, token } }) => ts.removeTokenTag(token, label),
        {
          params: t.Object({ label: t.String(), token: tAddress() }),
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
      .get('/', async ({ ts }) => {
        const res = await ts.getTokens()
        return res
      })
      .post(
        '/',
        async ({ ts, client, body: { address, tokenURI, tags } }) =>
          ts.addTokenWithTags(client, address, tokenURI, tags),
        {
          body: t.Object({
            address: tAddress(),
            tokenURI: t.String(),
            tags: t.Array(t.String()),
          }),
        },
      )
      .delete(
        '/:address',
        ({ params: { address }, ts }) => {
          return ts.removeToken(address)
        },
        {
          params: t.Object({ address: tAddress() }),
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
