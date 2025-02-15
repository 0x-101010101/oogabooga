FROM caddy:2.9.1-alpine@sha256:012af45f65f5c4388b42555e9a2ee3ebaf23cc7417d64774a5de7f95dedcd092

COPY infra/internal-api/Caddyfile /etc/caddy/Caddyfile
# Copy the static files to host
COPY static/ static/

RUN caddy fmt --overwrite /etc/caddy/Caddyfile

CMD caddy run --config /etc/caddy/Caddyfile --adapter caddyfile 2>&1