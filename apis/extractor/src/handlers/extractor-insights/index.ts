import type { Request, Response } from 'express'
import extractor from '../../extractor.js'

async function handler(_: Request, res: Response) {
  return res.json({
    composableStableBalancerV2Extractor: Array.from(
      extractor.extractorComposableStableBalancerV2?.poolMap || [],
      ([address, poolTracker]) => ({ address, poolTracker }),
    ),
    FxPoolBalancerV2Extractor: Array.from(
      extractor.extractorFxPoolBalancerV2?.poolMap || [],
      ([address, poolTracker]) => ({ address, poolTracker }),
    ),
    weightedBalancerV2: Array.from(
      extractor.extractorWeightedBalancerV2?.poolMap || [],
      ([address, poolTracker]) => ({ address, poolTracker }),
    ),
    panda: Array.from(
      extractor.extractorPanda?.poolMap || [],
      ([address, poolTracker]) => ({ address, poolTracker }),
    ),
    honeySwapV2: Array.from(
      extractor.extractorHoneySwapV2?.poolMap || [],
      ([address, poolTracker]) => ({ address, poolTracker }),
    ),
    beradrome: Array.from(
      extractor.extractorBeradrome?.poolMap || [],
      ([address, poolState]) => ({ address, poolState }),
    ),
    uniV2: Array.from(
      extractor.extractorV2?.poolMap || [],
      ([address, poolState]) => ({ address, poolState }),
    ),
    uniV3: Array.from(
      extractor.extractorV3?.poolMap || [],
      ([address, poolState]) => ({ address, poolState }),
    ),
  })
}

export default handler
