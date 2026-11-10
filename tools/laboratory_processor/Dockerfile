FROM python:3.13.18-slim-bookworm@sha256:281d39ff02e3b389401586134ff9e6572954687822a58055ec07a60ded4e0b7f
RUN pip install --no-cache-dir uv==0.13.6
ENV UV_PROJECT_ENVIRONMENT=/opt/venv UV_PYTHON_DOWNLOADS=never \
    PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 \
    PATH="/opt/venv/bin:$PATH" OMP_THREAD_LIMIT=2 OMP_NUM_THREADS=2 \
    OPENBLAS_NUM_THREADS=2 MKL_NUM_THREADS=2 HOME=/tmp
WORKDIR /tool
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --locked --no-dev
COPY models/ /models/
COPY config.json assets.lock.json contract.py protocol.py limits.py worker.py supervisor.py ./
COPY extractor/ ./extractor/
RUN python -c 'import hashlib,json,pathlib; r=pathlib.Path("/models"); a=json.load(open("assets.lock.json"))["assets"]; assert set(p.name for p in r.iterdir())==set(a); assert all(len((r/n).read_bytes())==v["bytes"] and hashlib.sha256((r/n).read_bytes()).hexdigest()==v["sha256"] for n,v in a.items())'
RUN python -c 'import hashlib,json,pathlib,importlib.metadata,platform; paths=[p for root in ("/tool","/models") for p in pathlib.Path(root).rglob("*") if p.is_file()]; json.dump({"python":platform.python_version(),"packages":{n:importlib.metadata.version(n) for n in ("rapidocr","onnxruntime","pypdfium2","Pillow")},"hashes":{str(p):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(paths)},"configuration":json.load(open("config.json"))},open("identity.json","w"))'
RUN mkdir /ipc && chown 65532:65532 /ipc && chmod 770 /ipc
USER 65532:65532
ENTRYPOINT ["python", "/tool/supervisor.py"]
