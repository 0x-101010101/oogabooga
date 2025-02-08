import { Elysia, t, tAddress } from '@oogabooga/core/elysia'
import { Jimp } from 'jimp'
import { chainClient, db, s3 } from '../config'
import { TokenService } from '../service'

export const management = new Elysia()
  .decorate({
    ts: new TokenService(db, chainClient),
  })
  .group('tags', { tags: ['tags'] }, (app) =>
    app
      .get('/', ({ ts }) => ts.getTags())
      .post('/:label', ({ ts, params: { label } }) => ts.addTag(label), {
        params: t.Object({ label: t.String() }),
      })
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
      .get('/', ({ ts }) => {
        return ts.getTokens()
      })
      .post(
        '/',
        async ({ ts, body: { address, tokenURI, tags } }) => {
          await ts.addToken(address, tokenURI)
          for (const tag of tags) {
            await ts.addTokenTag(address, tag)
          }
          return ts.getToken(address)
        },
        {
          body: t.Object({
            address: tAddress(),
            tokenURI: t.String(),
            tags: t.Array(t.String()),
          }),
        },
      )
      .delete(
        '/',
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
