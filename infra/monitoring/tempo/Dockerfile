FROM grafana/tempo:2.6.1

# Copy production config
COPY infra/monitoring/tempo/config.prod.yaml /etc/tempo/tempo.yaml

# Create directories for data persistence
USER root
RUN mkdir -p /var/tempo/wal /var/tempo/blocks /var/tempo/generator/wal && \
    chown -R 10001:10001 /var/tempo
USER 10001:10001

# Expose ports:
# 3200 - HTTP server (queries, health)
# 4317 - OTLP gRPC receiver
# 4318 - OTLP HTTP receiver
# 9095 - gRPC server (internal)
EXPOSE 3200 4317 4318 9095

# Run with env var expansion enabled
CMD ["-config.file=/etc/tempo/tempo.yaml", "-config.expand-env=true"]
