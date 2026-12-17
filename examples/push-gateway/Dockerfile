# syntax=docker/dockerfile:1

FROM --platform=$BUILDPLATFORM golang:1.27-alpine AS build
WORKDIR /src
COPY go.mod ./
COPY *.go ./
ARG TARGETOS TARGETARCH
RUN --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -trimpath -ldflags "-s -w" -o /out/push-gateway .

FROM alpine:3.23
RUN addgroup -S gateway && adduser -S -G gateway -H gateway
COPY --from=build /out/push-gateway /usr/local/bin/push-gateway
USER gateway
EXPOSE 9000
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
    CMD ["push-gateway", "healthcheck"]
ENTRYPOINT ["push-gateway"]
