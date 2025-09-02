import { heapStats } from 'bun:jsc'
import { Elysia } from '@oogabooga/core/elysia'
import { nanoseconds } from 'bun'
import { extractor } from '../../extractor'

export const memoryAnalysis = new Elysia({ prefix: '/memory' })
  .get('/usage', () => {
    const startTime = nanoseconds()

    const globalUsage = extractor.getMemoryUsage()

    const bunHeapStats = heapStats()

    const extractors = {
      balV2omposableStable:
        extractor.extractorComposableStableBalancerV2?.getDetailedMemoryAnalysis(),
      balV2FxPool:
        extractor.extractorFxPoolBalancerV2?.getDetailedMemoryAnalysis(),
      balV2Weighted:
        extractor.extractorWeightedBalancerV2?.getDetailedMemoryAnalysis(),
      uniV2: extractor.extractorV2?.getDetailedMemoryAnalysis(),
      uniV3: extractor.extractorV3?.getDetailedMemoryAnalysis(),
      algebra: extractor.extractorAlg?.getDetailedMemoryAnalysis(),
      izumi: extractor.extractorIz?.getDetailedMemoryAnalysis(),
      beradrome: extractor.extractorBeradrome?.getDetailedMemoryAnalysis(),
      berp: extractor.extractorBerp?.getDetailedMemoryAnalysis(),
      bex: extractor.extractorBex?.getDetailedMemoryAnalysis(),
      brownFi: extractor.extractorBrownFi?.getDetailedMemoryAnalysis(),
      brownFiV2: extractor.extractorBrownFiV2?.getDetailedMemoryAnalysis(),
      honeySwap: extractor.extractorHoneySwap?.getDetailedMemoryAnalysis(),
      honeySwapV2: extractor.extractorHoneySwapV2?.getDetailedMemoryAnalysis(),
      marginal: extractor.extractorMarginal?.getDetailedMemoryAnalysis(),
      weBera: extractor.extractorWeBera?.getDetailedMemoryAnalysis(),
      panda: extractor.extractorPanda?.getDetailedMemoryAnalysis(),
      origamiV2: extractor.extractorOrigamiV2?.getDetailedMemoryAnalysis(),
      pendle: extractor.extractorPendle?.getDetailedMemoryAnalysis(),
      openState: extractor.extractorOpenState?.getDetailedMemoryAnalysis(),
      infrared: extractor.extractorInfrared?.getDetailedMemoryAnalysis(),
      obric: extractor.extractorObric?.getDetailedMemoryAnalysis(),
      nabla: extractor.extractorNabla?.getDetailedMemoryAnalysis(),
      valantis: extractor.extractorValantis?.getDetailedMemoryAnalysis(),
      velodrome: extractor.extractorVelodrome?.getDetailedMemoryAnalysis(),
      curveStable: extractor.extractorCurveStable?.getDetailedMemoryAnalysis(),
      woofi: extractor.extractorWoofi?.getDetailedMemoryAnalysis(),
      curveV2: extractor.extractorCurveV2?.getDetailedMemoryAnalysis(),
      erc4626: extractor.extractorERC4626?.getDetailedMemoryAnalysis(),
      khype: extractor.extractorKhype?.getDetailedMemoryAnalysis(),
      hyperBeatStable:
        extractor.extractorHyperBeatStable?.getDetailedMemoryAnalysis(),
      hyperBrick: extractor.extractorHyperBrick?.getDetailedMemoryAnalysis(),
      balancerV3StablePool:
        extractor.extractorBalancerV3StablePool?.getDetailedMemoryAnalysis(),
      burve: extractor.extractorBurve?.getDetailedMemoryAnalysis(),
    }

    const totalPools = Object.values(extractors).reduce(
      (sum, ext) => sum + (ext?.poolCount || 0),
      0,
    )

    const durationNs = nanoseconds() - startTime

    return {
      timestamp: new Date().toISOString(),
      global: {
        ...globalUsage,
        totalPools,
        requestStats: {
          started: extractor.requestStartedNum,
          finished: extractor.requestFinishedNum,
          failed: extractor.requestFailedNum,
          pending: extractor.requestStartedNum - extractor.requestFinishedNum,
        },
        extractorStatus: {
          started: extractor.isStarted(),
          prefetchComplete: extractor.prefetchComplete,
        },
        bunHeapStats: {
          heapSize: Math.round(bunHeapStats.heapSize / 1024 / 1024),
          heapCapacity: Math.round(bunHeapStats.heapCapacity / 1024 / 1024),
          extraMemorySize: Math.round(
            bunHeapStats.extraMemorySize / 1024 / 1024,
          ),
          objectCount: bunHeapStats.objectCount,
          protectedObjectCount: bunHeapStats.protectedObjectCount,
          objectTypeCounts: bunHeapStats.objectTypeCounts,
        },
        responseTimeNs: durationNs,
        responseTimeMs: durationNs / 1_000_000,
      },
      extractors,
    }
  })
  .get('/snapshots', () => {
    const globalSnapshots = extractor.getMemorySnapshots()

    const snapshots = {
      balV2ComposableStable:
        extractor.extractorComposableStableBalancerV2?.getMemorySnapshots() ||
        [],
      balV2FxPool:
        extractor.extractorFxPoolBalancerV2?.getMemorySnapshots() || [],
      balV2Weighted:
        extractor.extractorWeightedBalancerV2?.getMemorySnapshots() || [],
      uniV2: extractor.extractorV2?.getMemorySnapshots() || [],
      uniV3: extractor.extractorV3?.getMemorySnapshots() || [],
      algebra: extractor.extractorAlg?.getMemorySnapshots() || [],
      izumi: extractor.extractorIz?.getMemorySnapshots() || [],
      beradrome: extractor.extractorBeradrome?.getMemorySnapshots() || [],
      berp: extractor.extractorBerp?.getMemorySnapshots() || [],
      bex: extractor.extractorBex?.getMemorySnapshots() || [],
      brownFi: extractor.extractorBrownFi?.getMemorySnapshots() || [],
      brownFiV2: extractor.extractorBrownFiV2?.getMemorySnapshots() || [],
      honeySwap: extractor.extractorHoneySwap?.getMemorySnapshots() || [],
      honeySwapV2: extractor.extractorHoneySwapV2?.getMemorySnapshots() || [],
      marginal: extractor.extractorMarginal?.getMemorySnapshots() || [],
      weBera: extractor.extractorWeBera?.getMemorySnapshots() || [],
      panda: extractor.extractorPanda?.getMemorySnapshots() || [],
      origamiV2: extractor.extractorOrigamiV2?.getMemorySnapshots() || [],
      pendle: extractor.extractorPendle?.getMemorySnapshots() || [],
      openState: extractor.extractorOpenState?.getMemorySnapshots() || [],
      infrared: extractor.extractorInfrared?.getMemorySnapshots() || [],
      obric: extractor.extractorObric?.getMemorySnapshots() || [],
      nabla: extractor.extractorNabla?.getMemorySnapshots() || [],
      valantis: extractor.extractorValantis?.getMemorySnapshots() || [],
      velodrome: extractor.extractorVelodrome?.getMemorySnapshots() || [],
      curveStable: extractor.extractorCurveStable?.getMemorySnapshots() || [],
      woofi: extractor.extractorWoofi?.getMemorySnapshots() || [],
      curveV2: extractor.extractorCurveV2?.getMemorySnapshots() || [],
      erc4626: extractor.extractorERC4626?.getMemorySnapshots() || [],
      khype: extractor.extractorKhype?.getMemorySnapshots() || [],
      hyperBeatStable:
        extractor.extractorHyperBeatStable?.getMemorySnapshots() || [],
      hyperBrick: extractor.extractorHyperBrick?.getMemorySnapshots() || [],
      balancerV3StablePool:
        extractor.extractorBalancerV3StablePool?.getMemorySnapshots() || [],
      burve: extractor.extractorBurve?.getMemorySnapshots() || [],
    }

    return {
      timestamp: new Date().toISOString(),
      global: globalSnapshots,
      snapshots,
    }
  })
  .post('/gc', () => {
    const beforeGC = extractor.getMemoryUsage()

    if (global.gc) {
      global.gc()
      const afterGC = extractor.getMemoryUsage()

      return {
        timestamp: new Date().toISOString(),
        gcTriggered: true,
        before: beforeGC,
        after: afterGC,
        recovered: {
          heapUsed: beforeGC.heapUsed - afterGC.heapUsed,
          rss: beforeGC.rss - afterGC.rss,
          external: beforeGC.external - afterGC.external,
        },
      }
    }

    return {
      timestamp: new Date().toISOString(),
      gcTriggered: false,
      message: 'Garbage collection not available. Start with --expose-gc flag.',
      current: beforeGC,
    }
  })
