import { generateHeapSnapshot, type HeapSnapshot } from 'bun'

// Memory profiling mixin for extractors
export class MemoryProfiler {
  private memorySnapshots: Array<{
    timestamp: number
    snapshot: HeapSnapshot
    label: string
  }> = []
  private readonly logPrefix: string

  constructor(logPrefix: string) {
    this.logPrefix = logPrefix
  }

  getMemoryUsage(poolCount: number, additionalStats?: Record<string, unknown>) {
    return {
      extractor: this.logPrefix,
      poolCount,
      ...additionalStats,
    }
  }

  getDetailedMemoryAnalysis(
    poolCount: number,
    poolsByStatus: Record<string, number>,
    additionalStats?: Record<string, unknown>,
  ) {
    return {
      extractor: this.logPrefix,
      poolCount,
      poolsByStatus,
      ...additionalStats,
      snapshots: this.getMemorySnapshots(),
    }
  }

  takeMemorySnapshot(label: string) {
    const snapshot = generateHeapSnapshot()
    this.memorySnapshots.push({
      timestamp: Date.now(),
      snapshot,
      label: `${this.logPrefix}-${label}`,
    })

    if (this.memorySnapshots.length > 10) {
      this.memorySnapshots = this.memorySnapshots.slice(-10)
    }
  }

  getMemorySnapshots() {
    return this.memorySnapshots.map((s) => ({
      label: s.label,
      timestamp: s.timestamp,
      snapshotSize: JSON.stringify(s.snapshot).length,
      nodeCount: s.snapshot.nodes?.length || 0,
      edgeCount: s.snapshot.edges?.length || 0,
      preview: {
        nodeCount: s.snapshot.nodes?.length || 0,
        edgeCount: s.snapshot.edges?.length || 0,
        rootIndex: s.snapshot.version,
        nodeFields: s.snapshot.nodes.slice(0, 5),
      },
    }))
  }
}
