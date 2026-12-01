"""Bind the scanned Redis digest into both Compose services and release metadata."""

import argparse
from pathlib import Path

from release import DIGEST, read, validate, write


def bind_redis(directory, record):
    directory = Path(directory)
    manifest_path = directory / "release.json"
    manifest = validate(read(manifest_path))
    base = manifest["rollback_policy"]["infrastructure"]["redis"]
    reference = record.get("reference", "")
    owner = manifest["repository"].split("/")[0].lower()
    prefix = f"ghcr.io/{owner}/ugtm-redis@"
    if (
        record.get("base_image") != base
        or not reference.startswith(prefix)
        or not DIGEST.fullmatch(reference[len(prefix):])
    ):
        raise ValueError("Redis scan record does not match the release")
    compose_path = directory / "docker/docker-compose.prod.yml"
    compose = compose_path.read_text(encoding="utf-8")
    original = f"    image: {base}"
    if compose.splitlines().count(original) != 2:
        raise ValueError("Expected both Redis services to use the reviewed base image")
    compose = "\n".join(
        f"    image: {reference}" if line == original else line
        for line in compose.splitlines()
    ) + "\n"
    manifest["rollback_policy"]["infrastructure"]["redis"] = reference
    compose_path.write_text(compose, encoding="utf-8")
    write(manifest_path, manifest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(__doc__)
    parser.add_argument("directory")
    parser.add_argument("record")
    args = parser.parse_args()
    bind_redis(args.directory, read(args.record))
