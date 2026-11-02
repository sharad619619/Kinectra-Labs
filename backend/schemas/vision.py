"""
===============================================================================
Kinectra Schemas — Computer Vision Optical Processing API Models
Author: Sharad Singh (@sharad619619)
===============================================================================
"""

from typing import Dict, List, Optional, Any
from pydantic import BaseModel, Field
from .session import JointAnglesModel


class FrameAnalysisRequest(BaseModel):
    image_base64: str = Field(..., description="Base64 encoded JPEG/PNG frame string or data URI")
    sport: str = Field("bowling", description="Sport discipline: bowling | batting | basketball | badminton")
    dominant_hand: str = Field("right", description="Athlete dominant side: right | left")


class FrameAnalysisResponse(BaseModel):
    status: str = "success"
    landmarks: Dict[str, Dict[str, float]]
    angles: JointAnglesModel
    overall_score: int
    breakdown: Dict[str, int]
    warnings: List[str]
    strengths: List[str]
    prescribed_drills: List[Dict[str, str]]


class VideoAnalysisResponse(BaseModel):
    status: str = "success"
    total_frames_analyzed: int
    average_score: int
    detected_warnings: List[str]
    frames: List[Dict[str, Any]]
