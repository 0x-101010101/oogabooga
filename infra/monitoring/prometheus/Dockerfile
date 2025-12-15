ARG VERSION=v2.54.1

FROM prom/prometheus:${VERSION}

# Run as root for Railway volume permissions (template uses docker-compose user: root)
USER root

COPY infra/monitoring/prometheus/config.prod.yml /etc/prometheus/prometheus.yml

CMD ["--config.file=/etc/prometheus/prometheus.yml", \
     "--storage.tsdb.path=/prometheus", \
     "--storage.tsdb.retention.time=15d", \
     "--web.enable-lifecycle", \
     "--web.enable-remote-write-receiver"]
