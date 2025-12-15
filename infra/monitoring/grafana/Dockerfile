ARG VERSION=11.3.1

FROM grafana/grafana-oss:${VERSION}

# USER root required if mounting volume at /var/lib/grafana
# Railway volumes mount with root ownership, default grafana user can't write
USER root

COPY infra/monitoring/grafana/datasources.prod.yaml /etc/grafana/provisioning/datasources/datasources.yaml
