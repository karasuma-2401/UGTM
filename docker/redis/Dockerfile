ARG REDIS_BASE=redis:7.4.12-bookworm@sha256:6b645a37f49b0546582468706b32e71a8b7fbb5ba4583d0f9e27a8004716b738
FROM ${REDIS_BASE}

# The upstream Redis binary and entrypoint stay intact. Refresh Debian packages
# even if upstream has not rebuilt its image since the security advisories.
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && dpkg --compare-versions "$(dpkg-query -W -f='${Version}' zlib1g)" ge '1:1.2.13.dfsg-1+deb12u1' \
    && dpkg --compare-versions "$(dpkg-query -W -f='${Version}' libzstd1)" ge '1.5.4+dfsg2-5+deb12u1' \
    && for package in libpam0g libpam-runtime libpam-modules libpam-modules-bin; do \
        dpkg --compare-versions "$(dpkg-query -W -f='${Version}' "$package")" ge '1.5.2-6+deb12u3' || exit 1; \
    done \
    && rm -rf /var/lib/apt/lists/*
