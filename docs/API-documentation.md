# KINECTRA LABS — API & Communication Protocols Documentation

This document defines the REST endpoints, WebSocket communication contracts, payload schemas, and error codes for KINECTRA's backend architecture.

---

## 1. FastAPI Sensor Fusion & Hardware Gateway (`backend/main.py`)

### A. REST Endpoints

#### 1. System Health Check
* **Endpoint**: `GET /api/healthz`
* **Response**: `200 OK`
```json
{
  "status": "ok",
  "service": "kinectra-gateway",
  "active_hardware_clients": 1,
  "active_frontend_clients": 2,
  "uptime_seconds": 1420
}
```

#### 2. Start Athlete Session
* **Endpoint**: `POST /api/session/start`
* **Request Body**:
```json
{
  "athlete_name": "Sharad Singh",
  "sport": "bowling",
  "dominant_hand": "right",
  "skill_level": "intermediate"
}
```
* **Response**: `200 OK`
```json
{
  "session_id": "ses_7f3b9c1a-2e4d-4f11-9a2c",
  "status": "active",
  "start_time": 1729938100.42
}
```

#### 3. Ingest Optical Telemetry Frame
* **Endpoint**: `POST /api/session/ingest`
* **Request Body**:
```json
{
  "session_id": "ses_7f3b9c1a-2e4d-4f11-9a2c",
  "timestamp": 1729938105.12,
  "angles": {
    "elbow_angle": 168.4,
    "knee_angle": 152.1,
    "spine_tilt": 18.2,
    "shoulder_alignment": 12.0
  },
  "hand_speed": 1.95,
  "phase": "Delivery Apex"
}
```
* **Response**: `200 OK`

#### 4. Stop Session & Generate Summary
* **Endpoint**: `POST /api/session/stop`
* **Request Body**: `{"session_id": "ses_7f3b9c1a-2e4d-4f11-9a2c"}`
* **Response**: `200 OK` (Returns SessionSummaryResponse schema).

---

### B. WebSocket Communication Contracts

#### 1. Hardware Sensor Stream (`WS /ws/hardware`)
Connected by the ESP32 wearable microcontroller.

* **Inbound Telemetry Packet (ESP32 ➔ Gateway @ 200 Hz)**:
```json
{
  "timestamp_ms": 124850,
  "yaw": 14.82,
  "pitch": -6.15,
  "roll": 3.48,
  "accel_x_g": 0.12,
  "accel_y_g": 0.08,
  "accel_z_g": 0.98,
  "total_g": 1.05,
  "impact_detected": false
}
```

* **Outbound Haptic Command (Gateway ➔ ESP32)**:
```json
{
  "type": "HAPTIC_ALERT",
  "duration_ms": 150,
  "reason": "ILLEGAL_ELBOW_FLEXION",
  "intensity": 255
}
```

#### 2. Frontend Real-Time Stream (`WS /ws/telemetry`)
Connected by the React dashboard to stream fused data at 30–60 FPS.

* **Outbound Telemetry Broadcast (Gateway ➔ Frontend)**:
```json
{
  "timestamp": 1729938105.12,
  "fused_metrics": {
    "elbow_angle": 168.4,
    "knee_angle": 152.1,
    "spine_tilt": 18.2,
    "technique_score": 92,
    "hand_speed": 1.95,
    "imu": {
      "yaw": 14.82,
      "pitch": -6.15,
      "roll": 3.48,
      "total_g": 1.05,
      "impact": false
    }
  },
  "deviation_warning": null
}
```

---

## 2. Node.js API Service Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Authenticate athlete/coach with credentials |
| `GET` | `/api/auth/me` | Fetch active user session profile |
| `GET` | `/api/signature/moves` | Retrieve catalog of pro athlete signature movement benchmarks |
| `POST` | `/api/signature/process` | Execute Dynamic Time Warping (DTW) pose sequence alignment |
| `POST` | `/api/speech/synthesize` | Generate low-latency Coach Aryan MP3 voice audio buffer |
