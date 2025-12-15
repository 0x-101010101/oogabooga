FROM prom/prometheus:v2.54.1

# Copy production config
COPY infra/monitoring/prometheus/config.prod.yml /etc/prometheus/prometheus.yml

# Expose Prometheus port
EXPOSE 9090

# Run with remote write receiver enabled (required for Alloy/Tempo to push metrics)
CMD ["--config.file=/etc/prometheus/prometheus.yml", \
     "--storage.tsdb.path=/prometheus", \
     "--storage.tsdb.retention.time=15d", \
     "--web.console.libraries=/etc/prometheus/console_libraries", \
     "--web.console.templates=/etc/prometheus/consoles", \
     "--web.enable-lifecycle", \
     "--web.enable-remote-write-receiver"]
