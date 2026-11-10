"""Inspección local acotada del contenedor ficticio; no imprime secretos."""

import json
import subprocess
from pathlib import Path

name = "medlink-feat012-laboratory-1"
data = json.loads(subprocess.check_output(["docker", "inspect", name]))[0]
host = data["HostConfig"]
assert host["NetworkMode"] == "none" and host["ReadonlyRootfs"]
assert host["Memory"] == host["MemorySwap"] == 4294967296
assert host["NanoCpus"] == 2000000000 and host["PidsLimit"] == 128
assert host["CapDrop"] == ["ALL"] and host["SecurityOpt"] == ["no-new-privileges:true"]
assert data["Config"]["User"] == "65532:65532"
assert not any(
    "POSTGRES" in v or "SECRET" in v or "TOKEN" in v for v in data["Config"]["Env"]
)
assert {m["Destination"] for m in data["Mounts"]} == {"/ipc"}
probe = json.loads(
    subprocess.check_output(
        [
            "docker",
            "exec",
            name,
            "python",
            "-c",
            "import json,os,pathlib; "
            'print(json.dumps({"uid":os.getuid(),'
            '"interfaces":{p.name:(p/"operstate").read_text().strip() '
            'for p in pathlib.Path("/sys/class/net").iterdir() if p.is_dir()},'
            '"temporary_files":[p.name for p in pathlib.Path("/tmp").iterdir()],'
            '"socket_mode":oct(pathlib.Path("/ipc/laboratory.sock").stat().st_mode'
            " & 0o777)}))",
        ]
    )
)
assert (
    all(state == "down" for name, state in probe["interfaces"].items() if name != "lo")
    and probe["temporary_files"] == []
    and probe["socket_mode"] == "0o660"
)
result = {
    "image": data["Image"],
    "restart_count": data["RestartCount"],
    "resources": {
        k: host[k]
        for k in (
            "NetworkMode",
            "ReadonlyRootfs",
            "Memory",
            "MemorySwap",
            "NanoCpus",
            "PidsLimit",
            "CapDrop",
            "SecurityOpt",
            "Tmpfs",
        )
    },
    "mounts": [
        {"destination": m["Destination"], "type": m["Type"]} for m in data["Mounts"]
    ],
    "probe": probe,
}
logs = subprocess.check_output(["docker", "logs", name], stderr=subprocess.STDOUT)
assert not logs
result["logs_empty"] = True
Path("docs/evidence/FEAT-012/runtime.json").write_text(
    json.dumps(result, indent=2) + "\n"
)
print("Recursos, aislamiento, temporales y logs verificados.")
