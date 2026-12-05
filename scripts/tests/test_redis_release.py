import copy
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from release_fixtures import ROOT, manifest
from redis_release import bind_redis
from release import main as release_main


class RedisReleaseTests(unittest.TestCase):
    def prepare(self, root):
        data = manifest()
        data["rollback_policy"] = json.loads(
            (ROOT / "docker/release-policy.json").read_text()
        )
        (root / "release.json").write_text(json.dumps(data))
        (root / "docker").mkdir()
        compose = (ROOT / "docker/docker-compose.prod.yml").read_text()
        (root / "docker/docker-compose.prod.yml").write_text(compose)
        return data, compose, {
            "base_image": data["rollback_policy"]["infrastructure"]["redis"],
            "reference": "ghcr.io/example/ugtm-redis@sha256:" + "d" * 64,
        }

    def test_bundle_uses_scanned_digest_for_both_services_and_rescan_metadata(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            before, compose, record = self.prepare(root)
            bind_redis(root, record)
            after = json.loads((root / "release.json").read_text())
            self.assertEqual(
                after["rollback_policy"]["infrastructure"]["redis"], record["reference"]
            )
            after["rollback_policy"]["infrastructure"]["redis"] = record["base_image"]
            self.assertEqual(after, before)
            self.assertEqual(
                (root / "docker/docker-compose.prod.yml").read_text(),
                compose.replace(record["base_image"], record["reference"]),
            )
            for command in ("seal", "verify"):
                with patch("sys.argv", ["release.py", command, temporary]):
                    release_main()

    def test_rejects_wrong_base_owner_and_mutable_reference_without_changing_bundle(self):
        for field, value in (
            ("base_image", "redis:unexpected"),
            ("reference", "ghcr.io/other/ugtm-redis@sha256:" + "d" * 64),
            ("reference", "ghcr.io/example/ugtm-redis:latest"),
        ):
            with self.subTest(value=value), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                data, compose, record = self.prepare(root)
                invalid = copy.deepcopy(record)
                invalid[field] = value
                with self.assertRaises(ValueError):
                    bind_redis(root, invalid)
                self.assertEqual(json.loads((root / "release.json").read_text()), data)
                self.assertEqual((root / "docker/docker-compose.prod.yml").read_text(), compose)

    def test_rejects_a_compose_template_that_cannot_update_both_services(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            data, compose, record = self.prepare(root)
            (root / "docker/docker-compose.prod.yml").write_text(
                compose.replace(record["base_image"], "redis:unexpected", 1)
            )
            with self.assertRaises(ValueError):
                bind_redis(root, record)
            self.assertEqual(json.loads((root / "release.json").read_text()), data)
