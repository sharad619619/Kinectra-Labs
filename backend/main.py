"""
===============================================================================
Kinectra Sports Biomechanics — Gateway & Sensor Fusion Backend
Framework: FastAPI + WebSockets + Pydantic v2
Author: Sharad Singh (@sharad619619)
Description: High-concurrency async gateway for ESP32 hardware telemetry,
             optical landmark ingestion, real-time sensor fusion, and
             multimodal AI coaching feedback.
===============================================================================
"""

import asyncio
import json
import math
import os
import sys
import time
import uuid
from typing import Dict, List, Optional, Any
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import uvicorn

# Add backend directory to sys.path if not present
BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from biomechanics.kinematics import extract_joint_kinematics
from biomechanics.scoring import JointAngles, score_technique, TechniqueScoreResult
from schemas.session import (
    JointAnglesModel,
    IMUDataModel,
    SessionStartRequest,
    TelemetryIngestFrame,
    CoachReviewUpdateRequest,
    SessionSummaryResponse
)
from api.routes import router as api_router, sessions_db

# =============================================================================
# Global Connection Hub & In-Memory State
# =============================================================================

class ConnectionManager:
    def __init__(self):
        self.hardware_clients: List[WebSocket] = []
        self.frontend_clients: List[WebSocket] = []
        self.latest_imu: Optional[IMUDataModel] = None
        self.lock = asyncio.Lock()

    async def connect_hardware(self, websocket: WebSocket):
        await websocket.accept()
        self.hardware_clients.append(websocket)

    def disconnect_hardware(self, websocket: WebSocket):
        if websocket in self.hardware_clients:
            self.hardware_clients.remove(websocket)

    async def connect_frontend(self, websocket: WebSocket):
        await websocket.accept()
        self.frontend_clients.append(websocket)

    def disconnect_frontend(self, websocket: WebSocket):
        if websocket in self.frontend_clients:
            self.frontend_clients.remove(websocket)

    async def broadcast_to_frontends(self, payload: dict):
        if not self.frontend_clients:
            return
        message = json.dumps(payload)
        for client in list(self.frontend_clients):
            try:
                await client.send_text(message)
            except Exception:
                self.disconnect_frontend(client)

    async def send_hardware_command(self, cmd_payload: dict):
        message = json.dumps(cmd_payload)
        for hw in list(self.hardware_clients):
            try:
                await hw.send_text(message)
            except Exception:
                self.disconnect_hardware(hw)

manager = ConnectionManager()


# =============================================================================
# Application Lifecycle & Endpoints
# =============================================================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("⚡ [Kinectra Gateway] Sensor Fusion & Biomechanics Backend Online")
    yield
    print("🛑 [Kinectra Gateway] Shutting down clean.")

app = FastAPI(
    title="Kinectra Hardware & Biomechanics Gateway",
    version="2.0.0",
    description="High-frequency telemetry gateway integrating edge IoT IMU hardware with computer vision pose analysis.",
    lifespan=lifespan
)

# Configure CORS for production (Vercel domain, Vercel previews, localhost, and custom domains)
cors_origins_raw = os.environ.get("CORS_ORIGINS", "")
if cors_origins_raw and cors_origins_raw.strip() != "*":
    origins = [o.strip() for o in cors_origins_raw.split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_origin_regex=r"^https://.*\.vercel\.app$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
else:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_origin_regex=r"^https://.*\.vercel\.app$",
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

# Mount modular vision, biomechanics, and session router
app.include_router(api_router)

@app.get("/health")
@app.get("/api/health")
async def health_check():
    return {
        "status": "online",
        "service": "kinectra-backend-gateway",
        "version": "2.0.0",
        "hardware_nodes_connected": len(manager.hardware_clients),
        "frontend_clients_connected": len(manager.frontend_clients),
        "active_sessions": len(sessions_db),
        "imu_active": manager.latest_imu is not None
    }

# =============================================================================
# WebSocket: Hardware Telemetry Channel (ESP32)
# =============================================================================

@app.websocket("/ws/hardware")
async def websocket_hardware_endpoint(websocket: WebSocket):
    await manager.connect_hardware(websocket)
    print("🔌 [Hardware] ESP32 node connected to /ws/hardware")
    try:
        while True:
            raw_text = await websocket.receive_text()
            try:
                data = json.loads(raw_text)
                imu_frame = IMUDataModel(
                    timestamp_ms=data.get("ts", int(time.time() * 1000)),
                    yaw=data.get("euler", {}).get("y", 0.0),
                    pitch=data.get("euler", {}).get("p", 0.0),
                    roll=data.get("euler", {}).get("r", 0.0),
                    accel_x_g=data.get("acc", {}).get("x", 0.0),
                    accel_y_g=data.get("acc", {}).get("y", 0.0),
                    accel_z_g=data.get("acc", {}).get("z", 0.0),
                    total_g=data.get("acc", {}).get("mag", 1.0),
                    impact_detected=data.get("impact", False)
                )
                manager.latest_imu = imu_frame

                # Forward IMU telemetry directly to frontend subscribers
                await manager.broadcast_to_frontends({
                    "type": "HARDWARE_IMU",
                    "data": imu_frame.model_dump()
                })
            except Exception as parse_err:
                print(f"⚠️ [Hardware] Parse error: {parse_err}")
    except WebSocketDisconnect:
        manager.disconnect_hardware(websocket)
        print("❌ [Hardware] ESP32 node disconnected")

# =============================================================================
# WebSocket: Frontend Client Telemetry Channel
# =============================================================================

@app.websocket("/ws/telemetry")
async def websocket_frontend_endpoint(websocket: WebSocket):
    await manager.connect_frontend(websocket)
    try:
        while True:
            # Keep-alive ping/pong
            msg = await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect_frontend(websocket)

# =============================================================================
# Singular `/api/session` Compatibility Endpoints
# =============================================================================

@app.post("/api/session/start")
async def legacy_start_session(req: SessionStartRequest):
    session_id = str(uuid.uuid4())
    sessions_db[session_id] = {
        "id": session_id,
        "athlete_name": req.athlete_name,
        "sport": req.sport,
        "dominant_hand": req.dominant_hand,
        "skill_level": req.skill_level,
        "start_time": time.time(),
        "created_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "status": "active",
        "frames": [],
        "warnings_log": {},
        "coach_reviews": []
    }
    return {
        "status": "success",
        "session_id": session_id,
        "config": req.model_dump()
    }

@app.post("/api/session/frame")
async def legacy_ingest_frame(frame: TelemetryIngestFrame):
    session = sessions_db.get(frame.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session ID not found")

    angles = JointAngles(
        elbow_angle=frame.angles.elbow_angle,
        knee_angle=frame.angles.knee_angle,
        spine_tilt=frame.angles.spine_tilt,
        shoulder_alignment=frame.angles.shoulder_alignment
    )
    score_res: TechniqueScoreResult = score_technique(
        angles, sport=session["sport"], hand_speed=frame.hand_speed
    )

    # Log warnings
    for w in score_res.warnings:
        session["warnings_log"][w] = session["warnings_log"].get(w, 0) + 1

    # If critical deviation detected, trigger physical haptic pulse on wearable
    if any("elbow" in w.lower() or "chucking" in w.lower() or "collapsed" in w.lower() for w in score_res.warnings):
        await manager.send_hardware_command({
            "cmd": "HAPTIC_PULSE",
            "duration_ms": 300
        })

    frame_record = {
        "timestamp": frame.timestamp,
        "angles": frame.angles.model_dump(),
        "hand_speed": frame.hand_speed,
        "phase": frame.phase,
        "overall_score": score_res.overall_score,
        "breakdown": score_res.breakdown,
        "warnings": score_res.warnings,
        "imu": manager.latest_imu.model_dump() if manager.latest_imu else None
    }
    session["frames"].append(frame_record)

    # Broadcast live state to frontend viewers
    await manager.broadcast_to_frontends({
        "type": "POSE_UPDATE",
        "session_id": frame.session_id,
        "telemetry": frame_record
    })

    return {
        "overall_score": score_res.overall_score,
        "breakdown": score_res.breakdown,
        "warnings": score_res.warnings
    }

@app.post("/api/session/{session_id}/end", response_model=SessionSummaryResponse)
async def legacy_end_session(session_id: str):
    session = sessions_db.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session ID not found")

    duration = int(time.time() - session["start_time"])
    frames = session["frames"]
    total_actions = len(frames)

    if total_actions > 0:
        avg_overall = int(sum(f["overall_score"] for f in frames) / total_actions)
        avg_posture = int(sum(f["breakdown"]["posture"] for f in frames) / total_actions)
        avg_alignment = int(sum(f["breakdown"]["alignment"] for f in frames) / total_actions)
        avg_stability = int(sum(f["breakdown"]["stability"] for f in frames) / total_actions)
        avg_efficiency = int(sum(f["breakdown"]["efficiency"] for f in frames) / total_actions)
    else:
        avg_overall = 85
        avg_posture, avg_alignment, avg_stability, avg_efficiency = 85, 85, 85, 85

    strengths = []
    if avg_posture >= 80:
        strengths.append("High upper-body kinematic alignment through release")
    if avg_stability >= 80:
        strengths.append("Firm landing brace stability transferring kinetic energy")
    if avg_efficiency >= 75:
        strengths.append("Rapid angular velocity acceleration during action stroke")
    if not strengths:
        strengths.append("Consistent rotational balance and setup stance")

    vulnerabilities = list(session["warnings_log"].keys())[:3]
    if not vulnerabilities:
        vulnerabilities.append("Minor lateral spine sway during deceleration")

    drills = [
        {
            "drill_name": "Front-Foot Landing Brace Box Holds",
            "focus_area": "Knee Brace Stability (145° - 165°)",
            "reps_sets": "4 sets x 8 holds (5 sec)",
            "description": "Step into front-foot landing stride on an elevated box, actively locking front quadriceps to resist knee flexion."
        },
        {
            "drill_name": "Target Line Alignment Towel Whipping",
            "focus_area": "Straight Arm Extension & Kinetic Whip",
            "reps_sets": "3 sets x 15 reps",
            "description": "Execute delivery arm circle holding a towel to enforce legal overhead release with zero elbow flexion."
        }
    ]

    session["status"] = "completed"

    return SessionSummaryResponse(
        session_id=session_id,
        athlete_name=session["athlete_name"],
        sport=session["sport"],
        duration_seconds=duration,
        actions_logged=total_actions,
        overall_score=avg_overall,
        breakdown={
            "posture": avg_posture,
            "alignment": avg_alignment,
            "stability": avg_stability,
            "efficiency": avg_efficiency
        },
        warnings_count=session["warnings_log"],
        key_strengths=strengths,
        vulnerabilities=vulnerabilities,
        prescribed_drills=drills,
        review_status=session.get("review_status"),
        coach_feedback=session.get("coach_feedback")
    )

@app.delete("/api/session/{session_id}")
async def legacy_delete_session(session_id: str):
    if session_id not in sessions_db:
        raise HTTPException(status_code=404, detail="Session not found")
    del sessions_db[session_id]
    return {"success": True, "id": session_id}

@app.patch("/api/session/{session_id}/review")
async def legacy_review_session(session_id: str, req: CoachReviewUpdateRequest):
    session = sessions_db.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if req.coach_confirmation:
        session["review_status"] = req.coach_confirmation
        session["status"] = "confirmed_deflection" if req.coach_confirmation == "confirmed" else "overruled_form_ok"

    if req.feedback_text:
        session["coach_feedback"] = req.feedback_text

    return {
        "success": True,
        "session_id": session_id,
        "review_status": session.get("review_status"),
        "coach_feedback": session.get("coach_feedback")
    }

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    reload_flag = os.environ.get("ENVIRONMENT", "development").lower() != "production"
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=reload_flag)
