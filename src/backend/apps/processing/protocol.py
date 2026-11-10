"""IPC v1: JSON y bytes acotados; sin rutas elegidas por el cliente."""

import hashlib
import json
import socket
import struct
import time
import uuid

MAX_INPUT = 10 * 1024 * 1024
MAX_OUTPUT = 64 * 1024 * 1024
MAX_HEADER = 65536


class ProtocolError(ValueError):
    pass


class Channel:
    def __init__(self, connection, seconds=60):
        self.connection = connection
        self.deadline = time.monotonic() + seconds

    def timeout(self):
        remaining = self.deadline - time.monotonic()
        if remaining <= 0:
            raise TimeoutError()
        self.connection.settimeout(remaining)

    def read(self, size):
        result = bytearray()
        while len(result) < size:
            self.timeout()
            chunk = self.connection.recv(min(65536, size - len(result)))
            if not chunk:
                raise ProtocolError("incomplete")
            result.extend(chunk)
        return bytes(result)

    def send(self, data):
        self.timeout()
        self.connection.sendall(data)

    def receive_json(self):
        size = struct.unpack("!I", self.read(4))[0]
        if not 0 < size <= MAX_HEADER:
            raise ProtocolError("header_size")
        try:
            value = json.loads(self.read(size))
        except (ValueError, UnicodeError) as exc:
            raise ProtocolError("header_json") from exc
        if not isinstance(value, dict):
            raise ProtocolError("header_type")
        return value

    def send_json(self, value):
        data = json.dumps(value, allow_nan=False, separators=(",", ":")).encode()
        if len(data) > MAX_HEADER:
            raise ProtocolError("header_size")
        self.send(struct.pack("!I", len(data)) + data)


def request_header(header):
    if set(header) != {"version", "attempt_id", "digest", "size", "format"}:
        raise ProtocolError("request_fields")
    if header["version"] != 1 or header["format"] not in {"PDF", "JPEG", "PNG"}:
        raise ProtocolError("request_version")
    if type(header["size"]) is not int or not 0 < header["size"] <= MAX_INPUT:
        raise ProtocolError("input_size")
    if str(uuid.UUID(header["attempt_id"])) != header["attempt_id"]:
        raise ProtocolError("attempt_id")
    if not isinstance(header["digest"], str) or len(header["digest"]) != 64:
        raise ProtocolError("digest")
    return header


def exchange(path, attempt_id, digest, format, original):
    header = request_header(
        {
            "version": 1,
            "attempt_id": str(attempt_id),
            "digest": digest,
            "size": len(original),
            "format": format,
        }
    )
    with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as connection:
        channel = Channel(connection)
        channel.timeout()
        connection.connect(str(path))
        channel.send_json(header)
        channel.send(original)
        reply = channel.receive_json()
        if reply.get("version") != 1 or reply.get("attempt_id") != str(attempt_id):
            raise ProtocolError("response_identity")
        if reply.get("status") != "completed":
            if reply.get("status") not in {
                "timeout",
                "limit_exceeded",
                "engine_failed",
            }:
                raise ProtocolError("response_status")
            return reply, []
        manifests = reply.get("artifacts")
        if not isinstance(manifests, list) or not 1 <= len(manifests) <= 602:
            raise ProtocolError("artifacts")
        total = 0
        artifacts = []
        names = set()
        for item in manifests:
            if not isinstance(item, dict) or set(item) != {"name", "size", "digest"}:
                raise ProtocolError("manifest")
            name, size = item["name"], item["size"]
            if (
                not isinstance(name, str)
                or not name
                or len(name) > 100
                or any(c not in "abcdefghijklmnopqrstuvwxyz0123456789-." for c in name)
                or name in names
            ):
                raise ProtocolError("artifact_name")
            names.add(name)
            if type(size) is not int or size <= 0:
                raise ProtocolError("artifact_size")
            total += size
            if total > MAX_OUTPUT:
                raise ProtocolError("output_limit")
            data = channel.read(size)
            if hashlib.sha256(data).hexdigest() != item["digest"]:
                raise ProtocolError("artifact_integrity")
            artifacts.append((item, data))
        if "prediction.json" not in names:
            raise ProtocolError("missing_prediction")
        # La respuesta completa se delimita con un cierre, no solo con sus longitudes.
        if channel.read(4) != b"DONE":
            raise ProtocolError("incomplete_response")
        return reply, artifacts
