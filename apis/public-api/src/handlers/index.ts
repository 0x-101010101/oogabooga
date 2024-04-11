import { Hono } from 'hono'
import { apiAuth } from '~/middleware/auth'
import approve from './approve'
import swap from './swap'

const app = new Hono()

app.use(apiAuth)

app.route('', swap)
app.route('/approve', approve)

export default app
