FROM grafana/alloy:v1.5.1

COPY infra/monitoring/alloy/config.prod.alloy /etc/alloy/config.alloy

# Expose OTLP ports
# 4317 - OTLP gRPC
# 4318 - OTLP HTTP
# 12345 - Alloy UI/health
EXPOSE 4317 4318 12345

# Run Alloy with the config
# --server.http.listen-addr for health checks and UI
# --stability.level for production stability
CMD ["run", \
     "--server.http.listen-addr=0.0.0.0:12345", \
     "--stability.level=generally-available", \
     "/etc/alloy/config.alloy"]
