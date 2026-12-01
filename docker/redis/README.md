# Patched Redis infrastructure image

`docker/release-policy.json` pins the reviewed upstream Redis 7.4.12 Bookworm
image. Publish Images builds this Dockerfile on native ARM64 (the production
infrastructure architecture) on every run, without caching the Debian upgrade.
The build checks the minimum fixed PAM, zstd and zlib versions and keeps the
upstream Redis binary, entrypoint and `/data` volume.

The workflow checks password authentication, queue operations and AOF persistence
across container recreation before scanning the exact candidate digest with Trivy.
HIGH/CRITICAL findings with available fixes still fail the release.

Only after a successful scan, `scripts/redis_release.py` replaces both Redis image
references in the release bundle's Compose file and the Redis reference in its
release metadata. The source Compose file is a template containing the pinned
upstream base; production must use the sealed release bundle. Production rescans
read the patched Redis digest from that bundle's metadata.

No application settings, Redis command arguments or named data volumes change.
The existing production infrastructure scan covers ARM64; this custom image is
not an AMD64 development image.

Fixed-version references:
- https://security-tracker.debian.org/tracker/CVE-2025-6020
- https://security-tracker.debian.org/tracker/CVE-2026-124851
- https://security-tracker.debian.org/tracker/CVE-2026-85091
