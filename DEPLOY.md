# Salma Studio — Run & Deploy Guide

Zero pip dependencies. Runs on Python 3.9+ stdlib with built-in SQLite (`salma_studio.db`).

---

## 1. Run Locally on M2 Mac

```bash
cd "salma-studio"
python3 server.py
```

- Storefront (Instagram bio preview): `http://127.0.0.1:8787/`
- Studio & CNC CAD workspace: `http://127.0.0.1:8787/studio`
- Client Proof & UPI Approval page: `http://127.0.0.1:8787/proof?id=SLM-1004`
- Shop-floor Job Ticket: `http://127.0.0.1:8787/ticket?id=SLM-1001`

To access from a phone on the same Wi-Fi:
```bash
HOST=0.0.0.0 PORT=8787 python3 server.py
```

---

## 2. One-Click Deploy on Render (Singapore Region — Fast in Chennai & KL)

1. Push the `salma-studio/` folder to a private GitHub repo.
2. Open [Render Dashboard](https://dashboard.render.com/) → **New → Blueprint** and select the repo (`render.yaml` is picked up automatically).
3. *(Optional)* Attach a Render Persistent Disk mounted at `/var/data` and set `SALMA_DB_PATH=/var/data/salma_studio.db` so orders survive redeploys.
4. *(Optional)* Add `GEMINI_API_KEY` in Environment Variables (or paste it inside **Studio → Website CMS → AI Settings**).
5. Paste your live `https://salma-designs-studio.onrender.com` URL into Salma's Instagram bio!

---

## 3. Deploy on Railway or Fly.io

### Railway
1. Connect the repo in [Railway](https://railway.app/). Railway detects `Dockerfile` automatically.
2. Add a Volume at `/data` and set `SALMA_DB_PATH=/data/salma_studio.db`.
3. Railway injects `PORT` and `server.py` binds `HOST=0.0.0.0` automatically.

### Fly.io
```bash
fly launch --no-deploy --region sin
fly volumes create salma_data --size 1 --region sin
fly secrets set SALMA_DB_PATH=/data/salma_studio.db HOST=0.0.0.0
fly deploy
```

---

## 4. Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `HOST` | `127.0.0.1` (`0.0.0.0` in Docker) | Bind interface |
| `PORT` | `8787` | HTTP port |
| `SALMA_DB_PATH` | `./salma_studio.db` | SQLite database file path |
| `GEMINI_API_KEY` | *(empty)* | Optional key for `/api/ai/generate-image` |
