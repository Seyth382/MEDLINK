import contextlib
import io
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

import coordinator
from contract import read_json, write_json


class CoordinationTests(unittest.TestCase):
    def test_create_failure_preserves_error_without_false_duration(self):
        with tempfile.TemporaryDirectory() as directory:
            dest = Path(directory) / "attempt"
            with patch(
                "coordinator.docker",
                side_effect=subprocess.CalledProcessError(1, ["docker", "create"]),
            ):
                result = coordinator.execute("image", dest, command=["probe"])
            self.assertEqual(result["status"], "error")
            self.assertIsNone(result["duration_seconds"])
            self.assertFalse(result["container_created"])
            self.assertEqual(read_json(dest / "execution.json"), result)

    def test_cleanup_failures_preserve_record_and_attempt_later_steps(self):
        for failed_action in ("inspect", "wait", "rm"):
            with (
                self.subTest(action=failed_action),
                tempfile.TemporaryDirectory() as directory,
            ):
                actions = []

                def docker(action, *args, actions=actions, failed_action=failed_action):
                    actions.append(action)
                    if action == failed_action:
                        raise subprocess.CalledProcessError(1, ["docker", action])
                    data = [
                        {
                            "State": {"Running": True},
                            "Id": "id",
                            "Image": "image",
                            "Mounts": [],
                            "HostConfig": {},
                        }
                    ]
                    return subprocess.CompletedProcess(
                        [], 0, json.dumps(data) if action == "inspect" else "0", ""
                    )

                process = MagicMock()
                process.communicate.return_value = (b"", b"")
                process.returncode = 0
                process.poll.return_value = 0
                dest = Path(directory) / "attempt"
                with (
                    patch("coordinator.docker", side_effect=docker),
                    patch("coordinator.subprocess.Popen", return_value=process),
                ):
                    result = coordinator.execute("image", dest, command=["probe"])
                self.assertEqual(result["status"], "error")
                self.assertTrue(result["cleanup_errors"])
                self.assertIn("rm", actions)
                self.assertEqual(read_json(dest / "execution.json"), result)
                self.assertEqual(result["collected"], failed_action == "inspect")

    def test_protocol_continues_after_infrastructure_failure_without_duration(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            tool = root / "tools"
            dataset = root / "dataset"
            tool.mkdir()
            dataset.mkdir()
            write_json(tool / "config.json", {"configuration_id": "test"})
            write_json(tool / "assets.lock.json", {"assets": {}})
            write_json(
                dataset / "catalog.json",
                {
                    "cases": [
                        {"id": f"LAB-{i:02}", "file": f"files/LAB-{i:02}.pdf"}
                        for i in range(1, 13)
                    ]
                },
            )
            counter = 0

            def execute(image, dest, original=None, command=None):
                nonlocal counter
                dest.mkdir(parents=True)
                result = {
                    "status": "completed",
                    "duration_seconds": 1,
                    "container_created": True,
                    "collected": True,
                }
                if original is None:
                    write_json(
                        dest / "probe.json",
                        {
                            "tool_files": [],
                            "uid": 65532,
                            "network_isolated": True,
                            "python": "3.13.18",
                            "tool_hashes": {},
                            "model_hashes": {},
                        },
                    )
                else:
                    counter += 1
                    if counter == 1:
                        result.update(
                            status="error",
                            duration_seconds=None,
                            container_created=False,
                        )
                write_json(dest / "execution.json", result)
                return result

            def docker(action, *args):
                return subprocess.CompletedProcess(
                    [], 0, "image" if action == "image" else "{}", ""
                )

            with (
                patch.object(coordinator, "ROOT", tool),
                patch.object(coordinator, "DATASET", dataset),
                patch.object(coordinator, "RUNS", root / "runs"),
                patch.object(coordinator, "dataset_identity", return_value={}),
                patch.object(coordinator, "code_identity", return_value={}),
                patch.object(coordinator, "docker", side_effect=docker),
                patch.object(coordinator, "execute", side_effect=execute),
                patch.object(coordinator.platform, "system", return_value="Linux"),
                contextlib.redirect_stdout(io.StringIO()),
            ):
                run = coordinator.run("image")
            manifest = read_json(run / "completed.json")
            self.assertEqual(len(manifest["attempts"]), 72)
            self.assertEqual(manifest["attempts"][0]["status"], "error")
            self.assertIsNone(manifest["attempts"][0]["duration_seconds"])
            self.assertEqual(manifest["attempts"][-1]["case_id"], "LAB-12")


if __name__ == "__main__":
    unittest.main()
