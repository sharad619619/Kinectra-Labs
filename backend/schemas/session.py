"""
===============================================================================
Kinectra Schemas — Session & Biomechanics API Models
Author: Sharad Singh (@sharad619619)
===============================================================================
"""

from typing import Dict, List, Optional, Any
from pydantic import BaseModel, Field


class JointAnglesModel(BaseModel):
    elbow_angle: float = Field(..., ge=0, le=180, description="Elbow extension angle in degrees")
    knee_angle: float = Field(..., ge=-1, le=180, description="Front landing knee angle in degrees (-1 if occluded)")
    spine_tilt: float = Field(..., ge=0, le=90, description="Lateral trunk spine tilt in degrees")
    shoulder_alignment: float = Field(..., ge=0, le=90, description="Shoulder rotational alignment deviation")


class IMUDataModel(BaseModel):
    timestamp_ms: int = 0
    yaw: float = 0.0
    pitch: float = 0.0
    roll: float = 0.0
    accel_x_g: float = 0.0
    accel_y_g: float = 0.0
    accel_z_g: float = 0.0
    total_g: float = 1.0
    impact_detected: bool = False


class SessionStartRequest(BaseModel):
    athlete_name: str = "Athlete"
    sport: str = "bowling"  # bowling | batting | basketball | badminton
    dominant_hand: str = "right"  # right | left
    skill_level: str = "intermediate"


class TelemetryIngestFrame(BaseModel):
    session_id: str
    timestamp: float
    angles: JointAnglesModel
    hand_speed: float = 0.5
    phase: str = "Active"
    raw_landmarks: Optional[Dict[str, Dict[str, float]]] = None


class CoachReviewUpdateRequest(BaseModel):
    coach_confirmation: Optional[str] = Field(None, description="confirmed | overruled")
    feedback_text: Optional[str] = None
    coach_id: Optional[str] = "coach_auditor_primary"
    coach_name: Optional[str] = "Coach Auditor"
    recommendations: Optional[List[str]] = None


class SessionSummaryResponse(BaseModel):
    session_id: str
    athlete_name: str
    sport: str
    duration_seconds: int
    actions_logged: int
    overall_score: int
    breakdown: Dict[str, int]
    warnings_count: Dict[str, int]
    key_strengths: List[str]
    vulnerabilities: List[str]
    prescribed_drills: List[Dict[str, str]]
    review_status: Optional[str] = None
    coach_feedback: Optional[str] = None
