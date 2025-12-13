import {
  DiagConsoleLogger,
  DiagLogLevel,
  diag,
  metrics,
} from '@opentelemetry/api'
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http'
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http'
import { resourceFromAttributes } from '@opentelemetry/resources'
import {
  MeterProvider,
  PeriodicExportingMetricReader,
} from '@opentelemetry/sdk-metrics'
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base'
import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node'
import { ATTR_SERVICE_NAME } from '@opentelemetry/semantic-conventions'

const logLevel =
  process.env['OTEL_LOG_LEVEL'] === 'debug'
    ? DiagLogLevel.DEBUG
    : DiagLogLevel.INFO

diag.setLogger(new DiagConsoleLogger(), logLevel)

const serviceName = process.env['RAILWAY_SERVICE_NAME']
const otlpEndpoint = process.env['OTEL_EXPORTER_OTLP_ENDPOINT']

if (!serviceName || !otlpEndpoint) {
  throw new Error(
    'OpenTelemetry configuration missing: RAILWAY_SERVICE_NAME and OTEL_EXPORTER_OTLP_ENDPOINT must be set',
  )
}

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
