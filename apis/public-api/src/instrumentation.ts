import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node'
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-proto'
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto'
import { Resource } from '@opentelemetry/resources'
import {
  ConsoleMetricExporter,
  PeriodicExportingMetricReader,
} from '@opentelemetry/sdk-metrics'
/*instrumentation.ts*/
// Require dependencies
import { NodeSDK } from '@opentelemetry/sdk-node'
import { ConsoleSpanExporter } from '@opentelemetry/sdk-trace-node'
import {
  SEMRESATTRS_SERVICE_NAME,
  SEMRESATTRS_SERVICE_VERSION,
} from '@opentelemetry/semantic-conventions'
import { BUN_ENV, OTEL_EXPORTER_OTLP_ENDPOINT } from '~/config.ts'

export const openTelemetry = new NodeSDK(
  BUN_ENV === 'development'
    ? {
        traceExporter: new ConsoleSpanExporter(),
        metricReader: new PeriodicExportingMetricReader({
          exporter: new ConsoleMetricExporter(),
        }),
        instrumentations: [getNodeAutoInstrumentations()],
      }
    : {
        resource: new Resource({
          [SEMRESATTRS_SERVICE_NAME]: 'public-api',
          [SEMRESATTRS_SERVICE_VERSION]: '0.1.0',
        }),
        traceExporter: new OTLPTraceExporter({
          url: `http://${OTEL_EXPORTER_OTLP_ENDPOINT}/v1/traces`,
        }),
        metricReader: new PeriodicExportingMetricReader({
          exporter: new OTLPMetricExporter({
            url: `http://${OTEL_EXPORTER_OTLP_ENDPOINT}/v1/metrics`,
          }),
        }),
        instrumentations: [getNodeAutoInstrumentations()],
      },
)
