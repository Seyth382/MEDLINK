"""Controles reales de aislamiento y supervisión; no son métricas de motores."""

import argparse
import uuid

from contract import read_json, write_json
from coordinator import DATASET, RUNS, docker, execute


def main(image):
    root = RUNS / ("preflight-" + uuid.uuid4().hex[:8])
    root.mkdir(parents=True, exist_ok=False)
    probe = execute(
        image, root / "probe", command=["python", "/tool/worker.py", "probe"]
    )
    assert probe["status"] == "completed", probe
    data = read_json(root / "probe/probe.json")
    assert data["uid"] == 65532
    assert data["network_isolated"]
    assert data["memory_limit"].strip() == str(4 * 1024**3)
    assert data["pids_limit"].strip() == "128"
    assert data["cpu_limit"].split() == ["200000", "100000"]
    assert "Django" not in data["packages"]
    assert not any("compare" in p or "coordinator" in p for p in data["tool_files"])
    host = probe["inspection"]["HostConfig"]
    assert host["ReadonlyRootfs"] and host["NetworkMode"] == "none"
    assert host["CapDrop"] == ["ALL"]
    assert "no-new-privileges:true" in host["SecurityOpt"]
    assert len(probe["inspection"]["Mounts"]) == 1
    hanging_code = (
        "import pathlib,subprocess,time; "
        "child=subprocess.Popen(['python','-c','import time; time.sleep(3600)']); "
        "pathlib.Path('/output/partial.txt').write_text(str(child.pid)); "
        "time.sleep(3600)"
    )
    hanging = execute(
        image, root / "timeout", command=["python", "-c", hanging_code], deadline=2
    )
    assert hanging["status"] == "timeout"
    assert (root / "timeout/partial.txt").exists()
    assert hanging["collected"]
    assert docker("inspect", hanging["container"], check=False).returncode != 0
    failure = execute(
        image,
        root / "error",
        command=["python", "-c", "raise RuntimeError('fallo controlado')"],
    )
    assert failure["status"] == "error" and failure["collected"]
    smoke = []
    for engine in ("tesseract", "rapidocr"):
        for case in ("LAB-01.pdf", "LAB-02.png"):
            original = DATASET / "files" / case
            result = execute(
                image,
                root / engine / case,
                original=original,
                command=[
                    "python",
                    "/tool/worker.py",
                    engine,
                    f"/input/document{original.suffix}",
                ],
            )
            assert result["status"] == "completed", result
            assert len(result["inspection"]["Mounts"]) == 2
            smoke.append({"engine": engine, "file": case, "status": result["status"]})
    write_json(
        root / "checks.json",
        {
            "isolation": True,
            "timeout_with_descendant": True,
            "partial_preserved": True,
            "error_recorded": True,
            "smoke": smoke,
        },
    )
    print(root, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--image", default="medlink-extraction:local-v2")
    main(parser.parse_args().image)
