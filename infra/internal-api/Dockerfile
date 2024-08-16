FROM caddy:2.7.4-alpine

COPY infra/internal-api/Caddyfile /etc/caddy/Caddyfile
# Copy the static files to host
COPY static/ static/

RUN caddy fmt --overwrite /etc/caddy/Caddyfile

CMD caddy run --config /etc/caddy/Caddyfile --adapter caddyfile 2>&1