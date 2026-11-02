# KINECTRA LABS

### **AI-Powered Sports Biomechanics & Performance Intelligence**

> *“Talent exists everywhere. Access does not.”*

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Frontend](https://img.shields.io/badge/Frontend-React%2019%20%7C%20TypeScript%20%7C%20Vite%20%7C%20TailwindCSS-orange.svg)](frontend/)
[![Backend](https://img.shields.io/badge/Backend-FastAPI%20%7C%20WebSockets%20%7C%20Node.js%20%7C%20OpenCV-green.svg)](backend/)
[![AI-Vision](https://img.shields.io/badge/AI%20Vision-MediaPipe%20Pose%20(33%20Landmarks)%20%7C%20Gemini%20Multimodal-purple.svg)](ai/)
[![Hardware](https://img.shields.io/badge/Hardware-ESP32%20%7C%20MPU--6050%20%7C%20OLED%20%7C%20Buzzer-blue.svg)](hardware/)
[![Firmware](https://img.shields.io/badge/Firmware-Arduino%20C%2B%2B%20%7C%20FreeRTOS%20PlatformIO-indigo.svg)](hardware/BatSense/)

---

## 📌 Executive Summary

**KINECTRA Labs** is an open, production-engineered SportsTech intelligence platform designed to democratize elite athletic biomechanics analysis. Combining browser-based edge computer vision, rule-based sports kinematics, and a modular IoT wearable hardware ecosystem (**BatSense**), KINECTRA diagnoses kinetic chain inefficiencies in real time and delivers sub-second tactile, visual, and acoustic coaching feedback.

---

# PART A — SOFTWARE PLATFORM

The KINECTRA software platform operates as an autonomous, client-side vision intelligence engine. It runs entirely in modern web browsers without requiring proprietary motion-capture suits, expensive force plates, or external hardware sensors.

```text
                                OPTICAL VISION PIPELINE
                                
      Camera Feed / MP4 Video ────► [MediaPipe Vision Tasks (WASM)]
                                                │
                                                ▼
                                    33 Skeletal 3D Landmarks
                                                │
                                                ▼
                                    Kinematic Angle Calculations
                           (Elbow Extension, Knee Brace, Spine Tilt)
                                                │
                                                ▼
                                    Velocity-Gated Snapshot Trigger
                               (Captures apex frame when hands move)
                                                │
                                                ▼
                                  Dynamic Time Warping (DTW) Engine
                              (Compares trajectory with pro signature moves)
                                                │
                                                ▼
                                   Kinematic Scoring Algorithm
                                    S_overall = 0.30 S_posture 
                                              + 0.25 S_alignment 
                                              + 0.25 S_stability 
                                              + 0.20 S_efficiency
                                                │
                                                ▼
                                    AI Coach Aryan Voice Alert
                                    (< 1 sec audio correction)
```

---

## 1. Problem Statement
High-performance biomechanics laboratories require multi-camera Vicon optoelectronic motion capture setups costing upwards of \$50,000, staffed by dedicated biomechanists. Grassroots athletes and developing cricketers cannot access or interpret this data. During intense training sessions in cricket nets, athletes cannot continuously stare at laptop screens; uncorrected postural flaws (such as hyperextended lumbar lateral tilt or collapsed front knees) lead to chronic overuse injuries like lumbar spondylolysis and repetitive strain.

## 2. Software Solution
KINECTRA delivers an instant, hands-free computer vision coaching agent. Utilizing client-side WebAssembly, KINECTRA tracks 33 skeletal body landmarks at 30–60 FPS directly on the athlete's device. When an action occurs, the platform automatically triggers high-resolution technique snapshots, calculates kinetic chain angles, and delivers real-time spoken coaching corrections through **Coach Aryan**.

## 3. Key Software Capabilities

- **Live Camera & Video Upload Analysis (`/analysis`)**: Real-time markerless pose estimation from standard webcams or uploaded sports MP4 footage.
- **33-Point Human Pose Landmark Tracking**: Full-body spatial localization powered by MediaPipe Pose with local offline WASM runtimes.
- **Velocity-Gated Snapshot Triggering**: Automatically detects athletic delivery strokes and captures images only when the user executes high-velocity arm movements.
- **ICC Law 17.2 Legal Elbow Extension Monitoring**: Instant verification of arm extension compliance ($165^\circ\text{--}180^\circ$, $< 15^\circ$ flexion delta).
- **Landing Knee Brace Stability**: Evaluates front-leg rigidity during front-foot contact ($140^\circ\text{--}165^\circ$).
- **Lumbar Spine Tilt Safety Tracking**: Calculates lateral trunk lean relative to the gravity axis, warning against shear strain above $25^\circ$.
- **Pro Athlete Signature Moves (`/signature-moves`)**: Compare stroke trajectories against iconic benchmarks (e.g., MS Dhoni's Helicopter Shot) via Dynamic Time Warping (DTW).
- **AI Coach Avatar**: Dynamic expressive animated avatar delivering acoustic coaching cues.
- **Software-Only Demonstration Mode**: Seamlessly demonstrates all computer vision, angle solvers, and scorecards without requiring hardware sensors.

---

## 4. Biomechanical Scoring Methodology

KINECTRA implements a mathematically normalized 4-factor scoring framework:

$$S_{\text{overall}} = 0.30 \cdot S_{\text{posture}} + 0.25 \cdot S_{\text{alignment}} + 0.25 \cdot S_{\text{stability}} + 0.20 \cdot S_{\text{efficiency}}$$

* **Posture ($S_{\text{posture}}$)**: Elbow extension legal boundary compliance ($165^\circ\text{--}180^\circ$) and neutral spine posture ($8^\circ\text{--}22^\circ$).
* **Alignment ($S_{\text{alignment}}$)**: Shoulder rotational axis alignment relative to the target delivery corridor ($\le 12^\circ$ deviation).
* **Stability ($S_{\text{stability}}$)**: Firm landing knee brace ($\ge 148^\circ$) for ground reaction force absorption.
* **Efficiency ($S_{\text{efficiency}}$)**: Dynamic wrist whip speed ($> 1.8\text{ m/s}$) and angular kinetic chain energy transfer.

> [!NOTE]
> Read the complete mathematical derivations and research citations in [`docs/scoring-methodology.md`](docs/scoring-methodology.md) and [`docs/biomechanics-research.md`](docs/biomechanics-research.md).

---

## 5. Software Quickstart & Local Development

### Prerequisites
- Node.js 18+ (Node 20+ recommended)
- Python 3.10+ (for backend gateway)

### Step 1: Run the Frontend Application
```bash
cd frontend
npm install
npm run dev
```
* The platform opens at **`http://localhost:24564`** (or `http://localhost:5173`).
* Navigate to **`/analysis`** to test live camera motion tracking.
* Navigate to **`/hardware`** to test the BatSense telemetry visualizer.

### Step 2: Run the Backend Services (Optional)
```bash
# Terminal 1: Python FastAPI Gateway (Port 8000)
cd backend
python -m venv venv
pip install -r requirements.txt
python main.py

# Terminal 2: Node.js Express API (Port 8085)
cd backend/node-api
npm install
npm run dev
```

---

# PART B — HARDWARE ECOSYSTEM (BatSense)

The hardware layer operates as an independent, modular IoT telemetry node designed to capture high-frequency inertial movement ($200\text{ Hz}$) that exceeds the frame rate of standard 30 FPS cameras.

```text
                                HARDWARE IOT PIPELINE
                                
       InvenSense MPU-6050 ────► [ESP32 Core 0: I2C DMP FIFO @ 200 Hz]
                                                │
                                                ▼
                                [ESP32 Core 1: Wi-Fi WebSocket Client]
                                                │
                                                ▼
                                 FastAPI Sensor Fusion Gateway
                                (Synchronizes IMU Euler + Optical)
                                                │
                                                ▼
                                   Impact Collision Detection
                                   (Linear acceleration > 6.5g)
                                                │
                                                ▼
                                   Bi-directional Feedback
                              - HYT-1203C Active Buzzer Melody
                              - ERM Haptic Pulse on Wrist
                              - SSD1306 0.96" OLED Display
```

---

## 1. BatSense Module Overview
**BatSense** is an ultra-lightweight sensor package that clamps securely to the top of a cricket bat handle or straps onto the athlete's wrist.

Two hardware revisions are provided:
1. **BatSense V2 (Self-Contained Training Sensor)**:
   - Includes on-board **SSD1306 OLED (128x64)** for immediate telemetry readouts on the bat.
   - Includes an **HYT-1203C active buzzer** driven via a 2N2222 transistor for acoustic swing and session alerts.
   - 4 status LEDs (Green, Blue, Red, Yellow) and 2 tactile buttons for shot selection (`DRIVE`, `PULL`, `CUT`, `DEFENSIVE`, `GENERAL`).
2. **BatSense V1 / Badge (High-Rate Wi-Fi Streaming Node)**:
   - Dual-core FreeRTOS C++ PlatformIO firmware.
   - Streams 200 Hz DMP quaternions over low-latency WebSockets to the Python gateway.
   - ERM coin vibration motor for silent tactile alerts.

---

## 2. BatSense V2 Pinout & Electrical Schematics

| Signal | ESP32 GPIO | Connected Peripheral | Electrical Function |
| :--- | :--- | :--- | :--- |
| **I2C SDA** | `GPIO 21` | MPU-6050 SDA / OLED SDA | High-speed I2C Data ($4.7\text{ k}\Omega$ pullup) |
| **I2C SCL** | `GPIO 22` | MPU-6050 SCL / OLED SCL | High-speed I2C Clock ($4.7\text{ k}\Omega$ pullup) |
| **Buzzer Driver**| `GPIO 23` | 2N2222 Base via $1\text{ k}\Omega$ | Active buzzer low-side switch |
| **Green LED** | `GPIO 25` | 3mm LED via $220\Omega$ | Active recording indicator |
| **Blue LED** | `GPIO 26` | 3mm LED via $220\Omega$ | Session complete indicator |
| **Red LED** | `GPIO 27` | 3mm LED via $220\Omega$ | Sensor error indicator |
| **Yellow LED** | `GPIO 32` | 3mm LED via $220\Omega$ | System ready indicator |
| **Start/Stop** | `GPIO 18` | Tactile Button to GND | Internal pullup with $45\text{ ms}$ debounce |
| **Activity Sel**| `GPIO 19` | Tactile Button to GND | Shot category selector |

---

## 3. How to Flash BatSense Firmware

### Option A: Flash BatSense V2 (Arduino IDE)
1. Open [`hardware/BatSense/firmware/BatSense_V2.ino`](hardware/BatSense/firmware/BatSense_V2.ino) in Arduino IDE 2.x.
2. Select **ESP32 Dev Module** from `Tools -> Board`.
3. Install required libraries: `Adafruit SSD1306` and `Adafruit GFX`.
4. Click **Upload**.

### Option B: Flash FreeRTOS Wi-Fi Streamer (PlatformIO)
```bash
cd hardware/firmware
pio run --target upload
```

---

# 📊 System Telemetry & Circuit Schematics

### 1. Real-Time Biomechanics Dashboard
![Telemetry Dashboard](demo/screenshots/telemetry_dashboard.svg)

### 2. BatSense Circuit & Pinout Schematic
![Hardware Schematic](demo/screenshots/hardware_schematic.svg)

### 3. Post-Session Scouting Report & Drill Prescriptions
![Scouting Report](demo/screenshots/session_breakdown.svg)

---

# 📚 Research Foundations & Literature Citations

KINECTRA's kinematic thresholds are informed by peer-reviewed sports science literature:

1. **Penn, M. J., & Spratford, W. (2012)**. *Are current coaching recommendations for cricket batting technique supported by biomechanical research?* Sports Biomechanics, 11(3), 311–323. [DOI: 10.1080/14763141.2011.638390](https://doi.org/10.1080/14763141.2011.638390).
2. **Stuelcken, M., Portus, M., & Mason, B. (2010)**. *Relationships between technique and bat speed, post-impact ball speed, and carry distance during a range hitting task in cricket.* Journal of Sports Sciences, 28(10), 1047–1056. [DOI: 10.1080/02640414.2010.490076](https://doi.org/10.1080/02640414.2010.490076).
3. **Noorbhai, H. (2020)**. *A Systematic Review of the Batting Backlift Technique in Cricket.* Sports Medicine - Open, 6(1), Article 33. [DOI: 10.1186/s40798-020-00277-3](https://doi.org/10.1186/s40798-020-00277-3).
4. **Felton, P. J., et al. (2023)**. *Optimal initial position and technique for the front foot contact phase of cricket fast bowling.* Journal of Sports Sciences, 41(9), 856–866. [DOI: 10.1080/02640414.2023.2243760](https://doi.org/10.1080/02640414.2023.2243760).
5. **Zhang, Y., Ferdinands, R. E., & Edwards, S. (2022)**. *Lumbar spinal loading during bowling in cricket: a kinetic analysis.* Sports Biomechanics, 21(8), 985–1002. [DOI: 10.1080/14763141.2020.1743343](https://doi.org/10.1080/14763141.2020.1743343).

*Comprehensive literature analysis and ICC Law 17.2 parameters are documented in [`docs/biomechanics-research.md`](docs/biomechanics-research.md).*

---

# 🚀 Deployment Information

* **Frontend**: Optimized for 1-click deployment on **[Vercel](https://vercel.com/new)** using [`vercel.json`](vercel.json) with client-side SPA rewrites.
* **Backend**: Persistently deployable to Render, Fly.io, Railway, or AWS EC2 via Python virtual environment or Docker.
* Complete deployment procedures and environment configurations are in [`docs/deployment.md`](docs/deployment.md).

---

# 📄 License & Intellectual Property

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for complete terms.

Engineered with precision by **Sharad Singh** ([@sharad619619](https://github.com/sharad619619)).
