FROM python:3.11-slim

WORKDIR /app

COPY cad_engine.py db.py server.py ./
COPY public ./public

ENV HOST=0.0.0.0 \
    PORT=8787 \
    PYTHONUNBUFFERED=1

EXPOSE 8787

CMD ["python3", "server.py"]
