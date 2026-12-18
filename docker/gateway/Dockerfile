# Build Caddy with patched Go and dependencies.
FROM golang:1.27.5-alpine@sha256:5f45016684b61f62471a0fb44e9f5db16a4583df2cd2897c8e601123415c124d AS build
WORKDIR /src
RUN go mod init ugtm-gateway \
    && go get github.com/caddyserver/caddy/v2@v2.11.9 golang.org/x/net@v0.64.0 \
        github.com/klauspost/compress@v1.20.2
COPY main.go .
RUN CGO_ENABLED=0 go build -mod=mod -trimpath -ldflags='-s -w' -o /out/caddy .

# Static Caddy needs CA roots for ACME, but no shell or Alpine runtime.
FROM scratch
ENV XDG_CONFIG_HOME=/config XDG_DATA_HOME=/data
COPY --from=build /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
COPY --from=build /out/caddy /usr/bin/caddy
WORKDIR /srv
EXPOSE 80 443 443/udp 2019
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
