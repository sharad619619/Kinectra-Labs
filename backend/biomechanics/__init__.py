"""
Kinectra Biomechanics Package
Mathematical kinematic solvers and 4-factor technique scoring algorithms.
"""

from .kinematics import (
    compute_angle_2d,
    compute_angle_3d,
    compute_lateral_spine_tilt,
    compute_shoulder_alignment_deviation,
    extract_joint_kinematics
)
from .scoring import (
    JointAngles,
    TechniqueScoreResult,
    score_technique,
    score_cricket_bowling,
    score_cricket_batting
)

__all__ = [
    "compute_angle_2d",
    "compute_angle_3d",
    "compute_lateral_spine_tilt",
    "compute_shoulder_alignment_deviation",
    "extract_joint_kinematics",
    "JointAngles",
    "TechniqueScoreResult",
    "score_technique",
    "score_cricket_bowling",
    "score_cricket_batting"
]
