# KINECTRA LABS — Dual-Service Backend Architecture

The KINECTRA backend architecture is partitioned into two specialized services to optimize for both high-concurrency real-time WebSocket sensor streaming and relational session management:

```text
                  +-----------------------------------+
                  |   KINECTRA Unified Backend Suite   |
                  +-----------------+-----------------+
                                    |
            +-----------------------+-----------------------+
            |                                               |
            v                                               v
+-----------------------+                       +-----------------------+
|  Python FastAPI       |                       |  Node.js Express API  |
|  Sensor Fusion        |                       |  Session & Movement   |
|  Gateway (Port 8000)  |                       |  Service (Port 8085)  |
+-----------------------+                       +-----------------------+
| - 200 Hz Wearable IMU |                       | - Athlete Auth & JWT  |
| - Optical Landmark    |                       | - Signature Moves DTW |
| - Haptic Actuation    |                       | - Post-Session Recaps |
| - Vector Calculations |                       | - Coach Aryan Speech  |
+-----------------------+                       +-----------------------+
```

---

## Service 1: Python FastAPI Sensor Fusion Gateway

High-throughput asynchronous gateway built with FastAPI, WebSockets, OpenCV, and NumPy.

### Quickstart
```bash
cd backend
python -m venv venv
# Windows: .\venv\Scripts\activate | Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
python main.py
```
* Gateway runs at `http://localhost:8000` (Interactive Swagger docs at `http://localhost:8000/docs`).

### Key Endpoints
* `GET /api/healthz` — Gateway health & client connection metrics.
* `WS /ws/hardware` — Ingests 200 Hz MPU-6050 Euler orientation and collision spikes from ESP32.
* `WS /ws/telemetry` — Broadcasts synchronized fused telemetry to the frontend dashboard.
* `POST /api/session/start` & `POST /api/session/stop` — Session lifecycle control.

---

## Service 2: Node.js Express Athlete & Signature Move Service

Located in [`backend/node-api/`](node-api/).

### Quickstart
```bash
cd backend/node-api
npm install
npm run dev
```
* Service runs at `http://localhost:8085`.
* Handles athlete profiles, dynamic time warping for cricket signature shots (e.g. Dhoni helicopter shot), and speech synthesis.
