ARG VERSION=2.6.1

FROM grafana/tempo:${VERSION}

# Run as root for Railway volume permissions (template uses docker-compose user: root)
USER root

COPY infra/monitoring/tempo/config.prod.yaml /etc/tempo/tempo.yaml

CMD ["-config.file=/etc/tempo/tempo.yaml", "-config.expand-env=true"]
