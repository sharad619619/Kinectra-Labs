# KINECTRA LABS — Dual-Service Backend Architecture

The KINECTRA backend architecture is partitioned into two specialized services to optimize for high-frequency computer-vision processing, real-time sensor fusion, and relational session management:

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
|  Vision & Fusion      |                       |  Session & Movement   |
|  Gateway (Port 8000)  |                       |  Service (Port 8085)  |
+-----------------------+                       +-----------------------+
| - MediaPipe Pose      |                       | - Athlete Auth & JWT  |
| - OpenCV Frame Feeds  |                       | - Signature Moves DTW |
| - NumPy 3D Kinematics |                       | - Post-Session Recaps |
| - 4-Factor Scoring    |                       | - Coach Aryan Speech  |
| - 200 Hz Wearable IMU |                       | - Coach Review Audits |
+-----------------------+                       +-----------------------+
```

---

## Service 1: Python FastAPI Computer Vision & Biomechanics Gateway

Located in `backend/`. Built with FastAPI, Pydantic v2, MediaPipe Pose, OpenCV, and NumPy.

### Modular Package Layout

```text
backend/
├── main.py                  # Async FastAPI application & WebSocket connection hub
├── requirements.txt         # Production Python dependencies
├── api/
│   ├── __init__.py
│   └── routes.py            # REST endpoints for vision inference & session audits
├── biomechanics/
│   ├── __init__.py
│   ├── kinematics.py        # Vector math (2D/3D angles, lateral spine tilt, shoulder deviation)
│   └── scoring.py           # 4-factor kinetic scoring formula (posture, alignment, stability, efficiency)
├── vision/
│   ├── __init__.py
│   ├── pose_detector.py     # MediaPipe Pose extractor with graceful CPU fallback
│   └── video_processor.py   # OpenCV video decoder (MP4, WebM, MOV) & phase segmenter
├── services/
│   ├── __init__.py
│   └── ai_coach.py          # Multimodal Coach Aryan tactical feedback (Gemini API + rules)
├── schemas/
│   ├── __init__.py
│   ├── session.py           # Pydantic v2 data models for sessions, frames & reviews
│   └── vision.py            # Optical frame & video upload schemas
└── tests/
    ├── __init__.py
    ├── run_tests.py         # Automated test runner
    ├── test_kinematics.py   # Vector kinematics unit tests
    ├── test_scoring.py      # Technique scoring & injury warning unit tests
    └── test_vision.py       # Optical pose extractor & fallback unit tests
```

### Computer Vision & AI Architecture Status

| Framework / Model | Status | Role in KINECTRA Pipeline |
|---|---|---|
| **MediaPipe Pose** | **Production Integrated** | Real-time optical landmark extraction across 33 keypoints. |
| **OpenCV** | **Production Integrated** | Frame pre-processing, video container decoding (MP4/WebM/MOV), and FPS normalization. |
| **NumPy Kinematics** | **Production Integrated** | Mathematical vector dot-product angle solvers, spine tilt deviation, and angular velocity calculation. |
| **Google Gemini API** | **Production Integrated** | Multimodal AI Coach Aryan tactical analysis and audio-friendly TTS suggestions. |
| **YOLOv8** | *Evaluated / Planned* | Evaluated for multi-athlete multi-camera tracking in outdoor stadium scenarios. |
| **HRNet Pose** | *Evaluated / Planned* | Evaluated for high-resolution benchmark validation in sports biomechanics research labs. |

### Running the Python Backend

```bash
cd backend
python -m venv venv
# Windows: .\venv\Scripts\activate | Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
python main.py
```
* Gateway runs at `http://localhost:8000` (Interactive Swagger docs at `http://localhost:8000/docs`).

### Running the Python Unit Tests

```bash
python backend/tests/run_tests.py
```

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
