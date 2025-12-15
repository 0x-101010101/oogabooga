FROM grafana/grafana:11.3.1

# Environment variables for configuration
# These can be overridden at runtime via Railway env vars
ENV GF_PATHS_PROVISIONING=/etc/grafana/provisioning
ENV GF_AUTH_ANONYMOUS_ENABLED=false
ENV GF_SERVER_ROOT_URL=%(protocol)s://%(domain)s/

# Create provisioning directories
USER root
RUN mkdir -p /etc/grafana/provisioning/datasources /etc/grafana/provisioning/dashboards
USER grafana

# Copy production datasources config
COPY --chown=grafana:root infra/monitoring/grafana/datasources.prod.yaml /etc/grafana/provisioning/datasources/datasources.yaml

# Expose Grafana port
EXPOSE 3000

# Default entrypoint from base image handles startup
