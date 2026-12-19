FROM python:3.12-slim-trixie

WORKDIR /service

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

# The base image can predate Debian's glibc, shadow, and OpenSSL security updates.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        libc6 \
        libc-bin \
        login.defs \
        passwd \
        libgomp1 \
        zlib1g \
        libzstd1 \
        libssl3t64 \
        openssl \
        openssl-provider-legacy \
    && for package in libc6 libc-bin; do \
        dpkg --compare-versions "$(dpkg-query -W -f='${Version}' "$package")" ge '2.41-12+deb13u6' || exit 1; \
    done \
    && for package in login.defs passwd; do \
        dpkg --compare-versions "$(dpkg-query -W -f='${Version}' "$package")" ge '1:4.17.5-0+deb13u1' || exit 1; \
    done \
    && for package in libssl3t64 openssl openssl-provider-legacy; do \
        dpkg --compare-versions "$(dpkg-query -W -f='${Version}' "$package")" ge '3.5.10-1~deb13u1' || exit 1; \
    done \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
COPY requirements ./requirements
RUN python -m pip install --no-cache-dir -r requirements/cpu-worker.txt

COPY app ./app
COPY configs ./configs
COPY scripts ./scripts
COPY sql ./sql
COPY training ./training
# Optional classifier artifacts are provisioned separately, never copied from a developer machine.
RUN useradd --uid 10001 --create-home ai \
    && mkdir -p /data ./artifacts \
    && chown -R ai:ai /data ./artifacts
USER ai
ENV DATA_DIR=/data

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
