"""
===============================================================================
Kinectra REST & Vision API Router
Author: Sharad Singh (@sharad619619)
Description: Modular FastAPI APIRouter exposing computer vision inference,
             session lifecycle management, coach review auditing, and
             multimodal AI coaching endpoints.
===============================================================================
"""

import time
import uuid
from typing import Dict, List, Optional, Any
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, status
from pydantic import BaseModel

from ..vision.pose_detector import PoseDetector
from ..vision.video_processor import VideoProcessor
from ..biomechanics.kinematics import extract_joint_kinematics
from ..biomechanics.scoring import JointAngles, score_technique
from ..services.ai_coach import AICoachService
from ..schemas.session import (
    JointAnglesModel,
    SessionStartRequest,
    TelemetryIngestFrame,
    CoachReviewUpdateRequest,
    SessionSummaryResponse
)
from ..schemas.vision import (
    FrameAnalysisRequest,
    FrameAnalysisResponse,
    VideoAnalysisResponse
)

router = APIRouter(prefix="/api", tags=["Kinectra Biomechanics & Vision"])

# Shared service instances
pose_detector = PoseDetector(static_image_mode=True)
video_processor = VideoProcessor(target_fps=15)
ai_coach = AICoachService()

# In-memory session store (synchronized with gateway)
sessions_db: Dict[str, Dict[str, Any]] = {}


# =============================================================================
# Computer Vision & Optical Pose Processing
# =============================================================================

@router.post("/vision/analyze-frame", response_model=FrameAnalysisResponse)
async def analyze_frame(req: FrameAnalysisRequest):
    """
    Decodes an optical frame, detects 33 pose landmarks, extracts joint
    kinematics (elbow, knee, spine, shoulder), and calculates technique scores.
    """
    frame_rgb = pose_detector.decode_frame(req.image_base64)
    if frame_rgb is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unable to decode image frame. Provide valid base64 image data."
        )

    landmarks = pose_detector.process_frame(frame_rgb)
    kinematics = extract_joint_kinematics(landmarks, dominant_hand=req.dominant_hand)

    angles = JointAngles(
        elbow_angle=kinematics["elbow_angle"],
        knee_angle=kinematics["knee_angle"],
        spine_tilt=kinematics["spine_tilt"],
        shoulder_alignment=kinematics["shoulder_alignment"]
    )

    score_result = score_technique(angles, sport=req.sport, hand_speed=0.6)

    return FrameAnalysisResponse(
        status="success",
        landmarks=landmarks,
        angles=JointAnglesModel(**angles.model_dump()),
        overall_score=score_result.overall_score,
        breakdown=score_result.breakdown,
        warnings=score_result.warnings,
        strengths=score_result.strengths,
        prescribed_drills=score_result.prescribed_drills
    )


@router.post("/vision/analyze-video", response_model=VideoAnalysisResponse)
async def analyze_video(
    file: UploadFile = File(...),
    sport: str = Form("bowling"),
    dominant_hand: str = Form("right")
):
    """
    Upload an MP4/WebM/MOV video file for frame-by-frame biomechanical extraction.
    """
    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Empty video file submitted.")

    ext = ".mp4"
    if file.filename and "." in file.filename:
        ext = "." + file.filename.rsplit(".", 1)[1].lower()

    result = video_processor.process_video_file(
        video_bytes=contents,
        file_extension=ext,
        sport=sport,
        dominant_hand=dominant_hand
    )

    return VideoAnalysisResponse(
        status="success",
        total_frames_analyzed=result["total_frames_analyzed"],
        average_score=result["average_score"],
        detected_warnings=result["detected_warnings"],
        frames=result["frames"]
    )


# =============================================================================
# Athlete Session Lifecycle Management
# =============================================================================

@router.post("/sessions/start")
async def start_session(req: SessionStartRequest):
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


@router.get("/sessions")
async def list_sessions():
    """
    Lists all active and recorded sessions for athlete and coach dashboard views.
    """
    results = []
    for s_id, s in sessions_db.items():
        frames = s.get("frames", [])
        avg_score = int(sum(f["overall_score"] for f in frames) / len(frames)) if frames else 85
        results.append({
            "id": s_id,
            "athleteName": s.get("athlete_name", "Athlete"),
            "analysisType": s.get("sport", "bowling"),
            "skillLevel": s.get("skill_level", "intermediate"),
            "dominantHand": s.get("dominant_hand", "right"),
            "overallScore": avg_score,
            "status": s.get("status", "active"),
            "createdAt": s.get("created_at", time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())),
            "reviewStatus": s.get("review_status"),
            "coachFeedback": s.get("coach_feedback"),
            "frameCount": len(frames)
        })
    return results


@router.get("/sessions/{session_id}")
async def get_session(session_id: str):
    session = sessions_db.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


@router.delete("/sessions/{session_id}")
async def delete_session(session_id: str):
    """
    Permanently removes an athlete session log from database/storage.
    """
    if session_id not in sessions_db:
        raise HTTPException(status_code=404, detail=f"Session {session_id} not found.")

    del sessions_db[session_id]
    return {
        "success": True,
        "message": f"Session {session_id} deleted successfully.",
        "id": session_id
    }


@router.patch("/sessions/{session_id}/review")
async def update_session_review(session_id: str, req: CoachReviewUpdateRequest):
    """
    Audits and updates coach review decisions (Phase 2 confirmation & Phase 3 recommendations).
    """
    session = sessions_db.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail=f"Session {session_id} not found.")

    audit_entry = {
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "coach_id": req.coach_id,
        "coach_name": req.coach_name,
        "confirmation": req.coach_confirmation,
        "feedback_text": req.feedback_text,
        "recommendations": req.recommendations or []
    }

    if "coach_reviews" not in session:
        session["coach_reviews"] = []
    session["coach_reviews"].append(audit_entry)

    if req.coach_confirmation:
        session["status"] = "confirmed_deflection" if req.coach_confirmation == "confirmed" else "overruled_form_ok"
        session["review_status"] = req.coach_confirmation

    if req.feedback_text:
        session["coach_feedback"] = req.feedback_text

    return {
        "success": True,
        "session_id": session_id,
        "review_status": session.get("review_status"),
        "coach_feedback": session.get("coach_feedback"),
        "audit_entry": audit_entry
    }


# =============================================================================
# AI Coach Interactive Assistant
# =============================================================================

class CoachChatRequest(BaseModel):
    athlete_name: str = "Athlete"
    sport: str = "bowling"
    dominant_hand: str = "right"
    overall_score: int = 80
    breakdown: Dict[str, int] = {}
    warnings: List[str] = []
    message: Optional[str] = None
    history: Optional[List[Dict[str, str]]] = None


@router.post("/coach/chat")
async def chat_with_coach(req: CoachChatRequest):
    """
    Interactive tactical conversation with Coach Aryan.
    """
    reply = ai_coach.generate_coach_feedback(
        athlete_name=req.athlete_name,
        sport=req.sport,
        dominant_hand=req.dominant_hand,
        overall_score=req.overall_score,
        breakdown=req.breakdown,
        warnings=req.warnings,
        user_message=req.message,
        chat_history=req.history
    )
    return {"reply": reply}
