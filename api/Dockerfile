# syntax=docker/dockerfile:1
#
# Image: moulballon-api. Build it from the repository root with
#   docker build -t moulballon-api:local api
# or build the whole stack with `docker compose build`.

# Build the API as a static binary, cross-compiling for the target platform.
FROM --platform=$BUILDPLATFORM golang:1.27-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download
COPY . .
ARG VERSION=dev
ARG TARGETOS TARGETARCH
RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -trimpath -ldflags "-s -w -X main.version=${VERSION}" \
    -o /out/moulballon ./cmd/moulballon

# Minimal runtime: the binary and an unprivileged user. Alpine already ships the
# CA bundle (SMTP, S3, payment gateway); migrations and zoneinfo are embedded.
FROM alpine:3.25
LABEL org.opencontainers.image.title="moulballon-api" \
      org.opencontainers.image.description="Moul Ballon API, background worker and CLI" \
      org.opencontainers.image.source="https://github.com/usmhic/moulballon" \
      org.opencontainers.image.licenses="AGPL-3.0-or-later"
RUN addgroup -S moulballon && adduser -S -G moulballon -H moulballon \
    && mkdir -p /data/media && chown -R moulballon:moulballon /data
COPY --from=build /out/moulballon /usr/local/bin/moulballon
USER moulballon
ENV APP_ENV=production \
    HTTP_ADDR=:8080 \
    STORAGE_LOCAL_DIR=/data/media \
    LOG_FORMAT=json
VOLUME ["/data/media"]
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
    CMD ["moulballon", "healthcheck"]
ENTRYPOINT ["moulballon"]
CMD ["serve"]
