import { parentPort } from 'node:worker_threads'
import { RouterWorker } from '@oogabooga/router'
import { ENABLE_WORKERS } from '../config'

new RouterWorker(parentPort, ENABLE_WORKERS)
