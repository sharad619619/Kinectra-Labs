# KINECTRA LABS — Sports Biomechanics Frontend Platform

Real-time, edge-AI sports biomechanics analysis interface built with React 19, TypeScript, Vite, Tailwind CSS, and MediaPipe Pose.

---

## 1. Key Capabilities

* **Live Camera Movement Analysis (`/analysis`)**:
  - Ingests 30–60 FPS video directly through client-side WebAssembly.
  - Detects 33 skeletal landmarks without uploading video frames to external cloud servers, ensuring athlete privacy.
* **Velocity-Gated Snapshot Triggering**:
  - Automatically captures high-resolution technique snapshots precisely when the athlete initiates an action with moving hands.
* **Pro Athlete Signature Moves (`/signature-moves`)**:
  - Compare athletic stroke mechanics against iconic reference benchmarks (e.g., MS Dhoni's Helicopter Shot) using Dynamic Time Warping (DTW).
* **AI Coach Avatar (Coach Aryan)**:
  - Dynamic facial animation in sync with auditory corrective cues and tactic prescriptions.
* **BatSense Hardware Telemetry Lab (`/hardware`)**:
  - Dedicated telemetry dashboard displaying live ESP32 Euler orientation, impact shock spikes ($> 6.5\text{ g}$), 33-point canvas mannequin, and biomechanics gauges.
* **Software-Only Demonstration Mode**:
  - Automatically operates client-side if hardware is absent.

---

## 2. Getting Started

### Prerequisites
* Node.js 18+ (Node 20+ recommended)
* npm or pnpm

### Installation & Local Run
```bash
cd frontend
npm install
npm run dev
```
* Access the platform at **`http://localhost:24564`** (or `http://localhost:5173`).

### Production Build & Typecheck
```bash
npm run typecheck # Verify TypeScript contracts
npm run build     # Output compiled assets to dist/
npm run preview   # Preview production bundle
```

---

## 3. Route Map

| Path | Purpose | Primary Components |
| :--- | :--- | :--- |
| `/` | Landing page, feature overview, pro benchmarks | `Home` |
| `/setup` | Athlete profile, sport discipline & dominant hand | `Setup` |
| `/analysis` | Live camera & video upload biomechanics solver | `Analysis`, MediaPipe Landmarker, Pose Reticle |
| `/results/:id` | Post-session scouting report & technique scorecard | `Results`, Technique Scorecards |
| `/signature-moves`| Catalog of pro cricket signature movements | `SignatureLibrary` |
| `/signature-learn/:id` | Technique breakdown & drill tutorial | `SignatureLearn` |
| `/signature-analysis/:id`| Real-time signature move comparison | `SignatureAnalysis` |
| `/hardware` | BatSense wearable IMU telemetry dashboard | `HardwareLab`, `HardwareStatus`, `PoseViewer` |
