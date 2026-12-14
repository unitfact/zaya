FROM nginx:alpine

LABEL org.opencontainers.image.source="https://github.com/unitfact/zaya-speech"
LABEL org.opencontainers.image.description="Zaya Speech landing page"

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY site/ /usr/share/nginx/html/

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/healthz || exit 1
