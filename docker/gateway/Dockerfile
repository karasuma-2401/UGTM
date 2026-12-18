# Rebuild the upstream Caddy release with patched Go and dependencies until the
# upstream runtime image includes those fixes. Keep its runtime/data layout.
FROM golang:1.27.5-alpine@sha256:5f45016684b61f62471a0fb44e9f5db16a4583df2cd2897c8e601123415c124d AS build
WORKDIR /src
RUN go mod init ugtm-gateway \
    && go get github.com/caddyserver/caddy/v2@v2.11.9 golang.org/x/net@v0.64.0 \
        github.com/klauspost/compress@v1.20.2
COPY main.go .
RUN CGO_ENABLED=0 go build -mod=mod -trimpath -ldflags='-s -w' -o /out/caddy .

FROM caddy:2.11.9-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0
# Refresh the Alpine packages in the pinned runtime image. Explicit minimums
# make the build fail if a mirror cannot supply the security fixes.
RUN apk add --no-cache --upgrade \
    'busybox>=1.37.0-r32' \
    'busybox-binsh>=1.37.0-r32' \
    'ssl_client>=1.37.0-r32' \
    'libcrypto3>=3.5.10-r0' \
    'libssl3>=3.5.10-r0'
COPY --from=build /out/caddy /usr/bin/caddy
