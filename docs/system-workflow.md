# KINECTRA LABS — System Workflow & Architecture Dataflow

This document details the end-to-end engineering architecture, processing stages, and data synchronization pipelines of the KINECTRA Sports Biomechanics Platform.

---

## 1. System Topology Overview

KINECTRA operates a dual-stream architecture engineered for real-time sports environments:

```mermaid
flowchart TD
    subgraph Stream1 ["Optical Computer Vision Pipeline (30-60 FPS)"]
        A1["Camera Video Stream / Uploaded MP4"] --> B1["MediaPipe Pose Landmarker"]
        B1 --> C1["33 3D Skeletal Landmarks"]
        C1 --> D1["Kinematics & Vector Math Engine"]
        D1 --> E1["Velocity-Gated Action Snapshot Trigger"]
        D1 --> F1["Dynamic Time Warping (DTW) Signature Match"]
    end

    subgraph Stream2 ["Wearable IoT IMU Pipeline (200 Hz)"]
        A2["BatSense MPU-6050 6-Axis IMU"] --> B2["ESP32 Dual-Core Firmware (Core 0: FIFO DMP)"]
        B2 --> C2["802.11 b/g/n Wi-Fi WebSocket Stream"]
        C2 --> D2["FastAPI Sensor Fusion Gateway"]
        D2 --> E2["Impact Spike (>6.5g) & Gyro Detection"]
    end

    subgraph Fusion ["Real-Time Sensor Fusion & Technique Evaluation"]
        D1 & D2 --> FUS["Kinetic Fusion & Scoring Engine"]
        FUS --> SCORE["4-Factor Composite Score (S_overall)"]
        SCORE --> COACH["AI Coach Aryan (Multimodal Synthesis)"]
        COACH --> AUDIO["Expressive Voice Feedback Alert (< 1 sec)"]
        FUS --> HAPTIC["Haptic Pulse Actuation (ERM / Buzzer)"]
        FUS --> DASH["React Telemetry Dashboard & Canvas Mannequin"]
    end
```

---

## 2. Pipeline 1: Optical Computer Vision & Pose Kinematics

1. **Video Ingestion**:
   - Live Webcam Feed via HTML5 `navigator.mediaDevices.getUserMedia` (1080p / 720p @ 30–60 FPS).
   - Video File Ingestion via HTML5 Video API with frame-accurate scrubbing (`analysisMode: "upload"`).
2. **Pose Landmark Detection**:
   - Executes client-side using `@mediapipe/tasks-vision` with WebAssembly (WASM) and hardware GPU delegate acceleration, with automatic graceful fallback to CPU.
   - Extracts 33 normalized body landmark coordinates $(x, y, z, \text{visibility})$.
3. **Kinematic Angle Solver**:
   - `Elbow Angle`: Vector $\vec{SE}$ (Shoulder to Elbow) and $\vec{EW}$ (Elbow to Wrist).
   - `Knee Angle`: Vector $\vec{HK}$ (Hip to Knee) and $\vec{KA}$ (Knee to Ankle).
   - `Spine Tilt`: Vector from hip midpoint to shoulder midpoint relative to the gravity axis.
   - `Shoulder Alignment`: Planar deviation of shoulder line relative to delivery plane.
4. **Velocity-Gated Snapshot Triggering**:
   - Monitors dominant wrist positional displacement across consecutive frames:
     $$v_t = \frac{\sqrt{(x_t - x_{t-1})^2 + (y_t - y_{t-1})^2}}{\Delta t}$$
   - When $v_t > v_{\text{threshold}}$ ($1.8\text{ m/s}$ normalized equivalent), the system registers an active athletic delivery stroke and captures a high-resolution snapshot precisely at the apex of movement, preventing empty or non-action captures.
5. **Signature Move Comparison (e.g. Dhoni Helicopter Shot)**:
   - Compares the athlete's landmark trajectory sequence against reference pro athlete benchmarks using Dynamic Time Warping (DTW) to account for variations in timing and tempo.

---

## 3. Pipeline 2: Wearable IoT IMU & Embedded Telemetry

1. **Hardware Sensing**:
   - InvenSense MPU-6050 6-DOF IMU sampled at $200\text{ Hz}$ through on-chip Digital Motion Processor (DMP) FIFO queues over high-speed I2C ($400\text{ kHz}$).
2. **ESP32 Dual-Core Firmware**:
   - **Core 0**: Dedicated interrupt-driven FIFO buffer management and orientation quaternion integration.
   - **Core 1**: FreeRTOS TCP/IP stack, 2.4 GHz 802.11n Wi-Fi transmission, and low-latency JSON WebSocket client.
3. **Impact Collision Detection**:
   - High-rate accelerometer monitoring triggers impact collision events when $|a| > 6.5\text{ g}$, marking the exact microsecond of ball-bat impact or bowler front-foot contact.
4. **Haptic Deviation Warning**:
   - Inbound WebSocket messages from the gateway trigger an instant GPIO pulse to the ERM coin motor or HYT-1203C active buzzer, providing tactile sub-second biofeedback without requiring the athlete to look at a screen.

---

## 4. Software-Only Demonstration Mode

During hackathons or software-only demonstrations where hardware is absent:
- The platform automatically detects hardware status (`offline`).
- Disables WebSocket retry stalls and gracefully operates in **Autonomous Vision Mode**.
- Renders the complete 33-point pose mannequin, live camera/video analysis, technique scorecards, and AI audio coaching without fabricating false sensor readings.
