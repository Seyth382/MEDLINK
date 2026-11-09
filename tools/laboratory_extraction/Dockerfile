FROM python:3.13.18-slim-bookworm@sha256:281d39ff02e3b389401586134ff9e6572954687822a58055ec07a60ded4e0b7f AS python-tools
RUN pip install --no-cache-dir uv==0.13.6
ENV UV_PROJECT_ENVIRONMENT=/opt/venv UV_PYTHON_DOWNLOADS=never \
    PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 \
    PATH="/opt/venv/bin:$PATH" OMP_THREAD_LIMIT=2 OMP_NUM_THREADS=2 \
    OPENBLAS_NUM_THREADS=2 MKL_NUM_THREADS=2 HOME=/tmp
WORKDIR /tool
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --locked

FROM python-tools AS native-build
RUN rm /etc/apt/sources.list.d/debian.sources
RUN printf 'deb [check-valid-until=no] https://snapshot.debian.org/archive/debian/20261108T000000Z bookworm main\ndeb [check-valid-until=no] https://snapshot.debian.org/archive/debian/20261108T000000Z bookworm-updates main\ndeb [check-valid-until=no] https://snapshot.debian.org/archive/debian-security/20261108T000000Z bookworm-security main\n' > /etc/apt/sources.list
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential cmake pkg-config libleptonica-dev ca-certificates \
    && dpkg-query -W > /native-build-packages.txt
COPY downloads/tesseract.tar.gz /tmp/tesseract.tar.gz
COPY assets.lock.json /tmp/assets.lock.json
RUN python -c 'import hashlib,json,pathlib; p=pathlib.Path("/tmp/tesseract.tar.gz"); lock=json.load(open("/tmp/assets.lock.json")); assert hashlib.sha256(p.read_bytes()).hexdigest()==lock["assets"]["tesseract.tar.gz"]["sha256"]'
RUN mkdir /tmp/tesseract && tar -xzf /tmp/tesseract.tar.gz -C /tmp/tesseract --strip-components=1 \
    && cmake -S /tmp/tesseract -B /tmp/build -DCMAKE_BUILD_TYPE=Release \
    -DBUILD_TRAINING_TOOLS=OFF -DBUILD_TESTS=OFF -DOPENMP_BUILD=ON \
    -DCMAKE_INSTALL_PREFIX=/opt/tesseract \
    && cmake --build /tmp/build -j2 && cmake --install /tmp/build

FROM python-tools AS evaluation
RUN rm /etc/apt/sources.list.d/debian.sources
RUN printf 'deb [check-valid-until=no] https://snapshot.debian.org/archive/debian/20261108T000000Z bookworm main\ndeb [check-valid-until=no] https://snapshot.debian.org/archive/debian/20261108T000000Z bookworm-updates main\ndeb [check-valid-until=no] https://snapshot.debian.org/archive/debian-security/20261108T000000Z bookworm-security main\n' > /etc/apt/sources.list
RUN apt-get update && apt-get install -y --no-install-recommends liblept5 libgomp1 \
    && dpkg-query -W > /native-runtime-packages.txt \
    && rm -rf /var/lib/apt/lists/*
COPY --from=native-build /opt/tesseract /opt/tesseract
RUN mkdir -p /models/tessdata/configs && cp /opt/tesseract/share/tessdata/configs/tsv /models/tessdata/configs/tsv
COPY --from=native-build /native-build-packages.txt /native-build-packages.txt
ENV PATH="/opt/tesseract/bin:/opt/venv/bin:$PATH" \
    LD_LIBRARY_PATH=/opt/tesseract/lib TESSDATA_PREFIX=/models/tessdata
COPY models/ /models/
COPY assets.lock.json config.json ./
# El contexto copiado al extractor excluye coordinador, comparador y referencias.
COPY extractor/ ./extractor/
COPY contract.py worker.py ./
USER 65532:65532
ENTRYPOINT ["python", "/tool/worker.py"]
