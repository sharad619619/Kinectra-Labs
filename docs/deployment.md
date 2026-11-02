# KINECTRA LABS — Deployment & Production Hosting Guide

This guide details the deployment architecture for KINECTRA Labs, separating the static client-side frontend from the persistent WebSocket backend gateway.

---

## 1. Hosting Architecture Overview

```text
               +----------------------------------+
               |  Vercel Global Edge Network     |
               |  (React 19 + Vite + MediaPipe)   |
               +-----------------+----------------+
                                 |
           HTTPS REST API Calls  |  WSS Real-Time Telemetry
                                 v
               +-----------------+----------------+
               |  Persistent Backend Gateway      |
               |  (FastAPI + WebSockets / Node)   |
               |  Hosted on Render / Fly.io / EC2 |
               +-----------------+----------------+
                                 |
                        PostgreSQL Database
```

> [!NOTE]
> Vercel is optimized for frontend static web assets and serverless functions. Because KINECTRA's hardware telemetry relies on **long-lived persistent WebSocket connections** (`/ws/hardware` at 200 Hz), the FastAPI gateway must run on a persistent container or virtual machine service (such as Render, Fly.io, Railway, or AWS EC2), while the frontend is deployed to Vercel.

---

## 2. Frontend Deployment on Vercel

### Step 1: Connect Repository to Vercel
1. Log in to your [Vercel Dashboard](https://vercel.com/new) with your GitHub account.
2. Select **Import Git Repository** and choose **`sharad619619/Kinectra-Labs`**.

### Step 2: Configure Project Settings
* **Framework Preset**: `Vite`
* **Root Directory**: `frontend` *(or leave as repository root if using root `vercel.json`)*
* **Build Command**: `npm run build`
* **Output Directory**: `dist`
* **Install Command**: `npm install`

### Step 3: Configure Environment Variables
In your Vercel Project Settings under **Environment Variables**, define:
```env
VITE_API_URL=https://your-backend-api.onrender.com
VITE_WS_URL=wss://your-backend-api.onrender.com
```

### Step 4: Client-Side SPA Rewrites (`vercel.json`)
To ensure deep links (e.g., `/analysis`, `/signature-learn`, `/hardware`) resolve correctly on page refresh without throwing 404 errors, ensure `vercel.json` is in the deployment root:
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/" }
  ]
}
```

---

## 3. Persistent Backend Deployment (Render / Fly.io / Railway / EC2)

### Option A: Render (Web Service)
1. In the [Render Dashboard](https://dashboard.render.com), click **New Web Service**.
2. Connect `https://github.com/sharad619619/Kinectra-Labs`.
3. Set:
   - **Root Directory**: `backend`
   - **Environment**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Add environment variables:
   - `CORS_ORIGINS`: `https://kinectra-labs.vercel.app,http://localhost:5173`

### Option B: Docker Container (Fly.io / AWS EC2)
Use the included backend Docker configuration:
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ .
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

---

## 4. Software-Only Demonstration Mode
When presenting in environments where the physical BatSense hardware is unavailable:
1. The frontend automatically detects when `VITE_WS_URL` is unreachable.
2. It transitions to **Autonomous Vision Mode**.
3. All camera feeds, 33-point skeletal landmark trackers, technique scoring, and Coach Aryan voice recommendations operate 100% client-side in the browser.

---

## 5. Troubleshooting & FAQ
* **Camera Permission Blocked**: Ensure the site is served over HTTPS; modern browsers strictly disable `getUserMedia()` on unencrypted HTTP connections (except `localhost`).
* **WebSocket Disconnection (1006)**: Verify your backend hosting service supports WebSocket upgrade headers (`Upgrade: websocket`, `Connection: Upgrade`).
