import {
  DiagConsoleLogger,
  DiagLogLevel,
  diag,
  metrics,
} from '@opentelemetry/api'

const serviceName = process.env['RAILWAY_SERVICE_NAME']
const otlpEndpoint = process.env['OTEL_EXPORTER_OTLP_ENDPOINT']

// Skip OTEL initialization if env vars are not set
if (!serviceName || !otlpEndpoint) {
  diag.info(
    '[OTEL] Skipping OpenTelemetry initialization: RAILWAY_SERVICE_NAME and OTEL_EXPORTER_OTLP_ENDPOINT not set',
  )
} else {
  // Dynamic imports to avoid loading OTEL modules when not needed
  const { OTLPMetricExporter } = await import(
    '@opentelemetry/exporter-metrics-otlp-http'
  )
  const { OTLPTraceExporter } = await import(
    '@opentelemetry/exporter-trace-otlp-http'
  )
  const { resourceFromAttributes } = await import('@opentelemetry/resources')
  const { MeterProvider, PeriodicExportingMetricReader } = await import(
    '@opentelemetry/sdk-metrics'
  )
  const { BatchSpanProcessor } = await import('@opentelemetry/sdk-trace-base')
  const { NodeTracerProvider } = await import('@opentelemetry/sdk-trace-node')
  const { ATTR_SERVICE_NAME } = await import(
    '@opentelemetry/semantic-conventions'
  )

  const logLevel =
    process.env['OTEL_LOG_LEVEL'] === 'debug'
      ? DiagLogLevel.DEBUG
      : DiagLogLevel.INFO

  diag.setLogger(new DiagConsoleLogger(), logLevel)

  const resource = resourceFromAttributes({
    [ATTR_SERVICE_NAME]: serviceName,
    'deployment.environment': process.env['NODE_ENV'],
  })

  const traceExporter = new OTLPTraceExporter({
    url: `${otlpEndpoint}/v1/traces`,
  })

  const batchProcessor = new BatchSpanProcessor(traceExporter, {
    maxQueueSize: 2048,
    maxExportBatchSize: 512,
    scheduledDelayMillis: 5000,
    exportTimeoutMillis: 30000,
  })

  const tracerProvider = new NodeTracerProvider({
    resource,
    spanProcessors: [batchProcessor],
  })

  tracerProvider.register()

  const metricExporter = new OTLPMetricExporter({
    url: `${otlpEndpoint}/v1/metrics`,
  })

  const metricReader = new PeriodicExportingMetricReader({
    exporter: metricExporter,
    exportIntervalMillis: 10000,
  })

  const meterProvider = new MeterProvider({
    resource,
    readers: [metricReader],
  })

  metrics.setGlobalMeterProvider(meterProvider)

  diag.info(`OpenTelemetry initialized for service: ${serviceName}`)
  diag.info(`Exporting traces to: ${otlpEndpoint}/v1/traces`)
  diag.info(`Exporting metrics to: ${otlpEndpoint}/v1/metrics`)

  const shutdown = async () => {
    try {
      await Promise.all([tracerProvider.shutdown(), meterProvider.shutdown()])
      diag.info('OpenTelemetry providers shut down successfully')
    } catch (error) {
      diag.error('Error shutting down OpenTelemetry providers', error)
    }
  }

  process.on('SIGTERM', shutdown)
  process.on('SIGINT', shutdown)
}
