FROM python:3.11-slim

WORKDIR /app

COPY worker/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY worker /app/worker
COPY shared /app/shared

ENV PORT=8080
WORKDIR /app

CMD exec uvicorn worker.main:app --host 0.0.0.0 --port ${PORT}