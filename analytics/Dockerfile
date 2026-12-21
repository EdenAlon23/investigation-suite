# syntax=docker/dockerfile:1
# Multi-stage: build deps in one stage, copy only the venv into a slim runtime. Smaller image = smaller attack surface.
FROM python:3.13-slim AS build
WORKDIR /app
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
COPY pyproject.toml ./
COPY src ./src
RUN pip install --no-cache-dir .

FROM python:3.13-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PATH="/opt/venv/bin:$PATH"
# Non-root user: a container escape or RCE does not start as root.
RUN groupadd --system app && useradd --system --gid app --no-create-home app
COPY --from=build /opt/venv /opt/venv
# pip is not needed at runtime, and it bundles its own copies of urllib3/msgpack/etc. that scanners (rightly) flag.
# Removed from BOTH the venv and the base interpreter (pip vendors old setuptools/urllib3/msgpack).
RUN rm -rf /opt/venv/lib/python3.13/site-packages/pip* /opt/venv/bin/pip* \
           /usr/local/lib/python3.13/site-packages/pip* /usr/local/bin/pip* \
           /usr/local/lib/python3.13/ensurepip
USER app
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s CMD python -c "import urllib.request;urllib.request.urlopen('http://127.0.0.1:8000/health/live')"
CMD ["uvicorn", "analytics.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
