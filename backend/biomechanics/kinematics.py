"""
===============================================================================
Kinectra Sports Biomechanics — Vector Kinematics & Joint Angle Engine
Author: Sharad Singh (@sharad619619)
Description: Vector mathematical calculations for 2D and 3D joint angles,
             angular velocities, and spatial biomechanical feature extraction
             using NumPy.
===============================================================================
"""

import math
from typing import Dict, List, Optional, Tuple, Union
import numpy as np


def compute_angle_2d(
    a: Union[Tuple[float, float], np.ndarray, List[float]],
    b: Union[Tuple[float, float], np.ndarray, List[float]],
    c: Union[Tuple[float, float], np.ndarray, List[float]]
) -> float:
    """
    Computes the interior 2D angle (in degrees) at vertex point B formed by rays BA and BC.
    
    Formula:
        cos(theta) = (BA . BC) / (||BA|| * ||BC||)
        theta = arccos(cos(theta)) * (180 / pi)
    
    Args:
        a: Coordinates of first point (x, y)
        b: Coordinates of vertex point (x, y)
        c: Coordinates of third point (x, y)

    Returns:
        Angle in degrees in the range [0.0, 180.0].
    """
    v_ba = np.array([a[0] - b[0], a[1] - b[1]], dtype=np.float64)
    v_bc = np.array([c[0] - b[0], c[1] - b[1]], dtype=np.float64)

    norm_ba = np.linalg.norm(v_ba)
    norm_bc = np.linalg.norm(v_bc)

    if norm_ba < 1e-7 or norm_bc < 1e-7:
        return 0.0

    cosine = np.dot(v_ba, v_bc) / (norm_ba * norm_bc)
    # Clip to avoid float precision domain errors in arccos
    cosine = np.clip(cosine, -1.0, 1.0)
    angle_rad = np.arccos(cosine)
    return float(np.degrees(angle_rad))


def compute_angle_3d(
    a: Union[Tuple[float, float, float], np.ndarray, List[float]],
    b: Union[Tuple[float, float, float], np.ndarray, List[float]],
    c: Union[Tuple[float, float, float], np.ndarray, List[float]]
) -> float:
    """
    Computes the 3D angle (in degrees) at vertex point B formed by vectors BA and BC.
    
    Args:
        a: Coordinates of first point (x, y, z)
        b: Coordinates of vertex point (x, y, z)
        c: Coordinates of third point (x, y, z)

    Returns:
        Angle in degrees in the range [0.0, 180.0].
    """
    v_ba = np.array([a[0] - b[0], a[1] - b[1], a[2] - b[2]], dtype=np.float64)
    v_bc = np.array([c[0] - b[0], c[1] - b[1], c[2] - b[2]], dtype=np.float64)

    norm_ba = np.linalg.norm(v_ba)
    norm_bc = np.linalg.norm(v_bc)

    if norm_ba < 1e-7 or norm_bc < 1e-7:
        return 0.0

    cosine = np.dot(v_ba, v_bc) / (norm_ba * norm_bc)
    cosine = np.clip(cosine, -1.0, 1.0)
    return float(np.degrees(np.arccos(cosine)))


def compute_lateral_spine_tilt(
    mid_shoulder: Union[Tuple[float, float], np.ndarray, List[float]],
    mid_hip: Union[Tuple[float, float], np.ndarray, List[float]]
) -> float:
    """
    Computes the lateral spine trunk tilt in degrees relative to the vertical plumb line.
    
    Vertical axis in pixel space points downwards (0, 1). A zero-degree tilt
    indicates an upright vertical spine trunk.
    
    Args:
        mid_shoulder: Mid-point between left and right shoulders (x, y)
        mid_hip: Mid-point between left and right hips (x, y)
        
    Returns:
        Absolute tilt deviation angle from vertical in degrees [0.0, 90.0].
    """
    dx = float(mid_shoulder[0] - mid_hip[0])
    dy = float(mid_shoulder[1] - mid_hip[1])

    # If mid_hip and mid_shoulder coincide
    if abs(dx) < 1e-7 and abs(dy) < 1e-7:
        return 0.0

    # Inverted y coordinates (vertical line points directly up: dx=0, dy=-1)
    angle_rad = math.atan2(abs(dx), abs(dy) if abs(dy) > 1e-7 else 1e-7)
    return float(math.degrees(angle_rad))


def compute_shoulder_alignment_deviation(
    left_shoulder: Union[Tuple[float, float], np.ndarray, List[float]],
    right_shoulder: Union[Tuple[float, float], np.ndarray, List[float]]
) -> float:
    """
    Computes the angular tilt of the shoulder line relative to the horizontal axis.
    
    Args:
        left_shoulder: (x, y) coordinates of left shoulder
        right_shoulder: (x, y) coordinates of right shoulder
        
    Returns:
        Shoulder slope angle in degrees relative to horizontal [0.0, 90.0].
    """
    dx = float(right_shoulder[0] - left_shoulder[0])
    dy = float(right_shoulder[1] - left_shoulder[1])

    if abs(dx) < 1e-7:
        return 90.0

    angle_rad = math.atan2(abs(dy), abs(dx))
    return float(math.degrees(angle_rad))


def extract_joint_kinematics(landmarks: Dict[str, Dict[str, float]], dominant_hand: str = "right") -> Dict[str, float]:
    """
    Extracts high-level anatomical joint kinematics from standard MediaPipe/BlazePose landmark map.
    
    Required landmarks in dictionary:
        - "left_shoulder", "right_shoulder"
        - "left_elbow", "right_elbow"
        - "left_wrist", "right_wrist"
        - "left_hip", "right_hip"
        - "left_knee", "right_knee"
        - "left_ankle", "right_ankle"
        
    Args:
        landmarks: Dictionary mapping joint names to dict with 'x', 'y', optional 'z' and 'visibility'
        dominant_hand: "right" or "left" (determines bowling / hitting arm side)
        
    Returns:
        Dictionary containing:
            - elbow_angle (degrees)
            - knee_angle (front landing leg, degrees)
            - spine_tilt (degrees)
            - shoulder_alignment (degrees)
            - hand_speed_proxy (normalized units)
    """
    is_right = dominant_hand.lower() == "right"

    # Identify primary action arm joints
    shoulder_name = "right_shoulder" if is_right else "left_shoulder"
    elbow_name = "right_elbow" if is_right else "left_elbow"
    wrist_name = "right_wrist" if is_right else "left_wrist"

    # Front landing leg is opposite to delivery arm in cricket bowling (contralateral)
    front_hip_name = "left_hip" if is_right else "right_hip"
    front_knee_name = "left_knee" if is_right else "right_knee"
    front_ankle_name = "left_ankle" if is_right else "right_ankle"

    # Extract 2D points
    def get_pt(name: str) -> Optional[Tuple[float, float]]:
        data = landmarks.get(name)
        if not data or data.get("visibility", 1.0) < 0.25:
            return None
        return (data["x"], data["y"])

    sh_pt = get_pt(shoulder_name)
    el_pt = get_pt(elbow_name)
    wr_pt = get_pt(wrist_name)

    elbow_angle = 180.0
    if sh_pt and el_pt and wr_pt:
        elbow_angle = compute_angle_2d(sh_pt, el_pt, wr_pt)

    # Knee brace angle
    f_hip = get_pt(front_hip_name)
    f_knee = get_pt(front_knee_name)
    f_ank = get_pt(front_ankle_name)

    knee_angle = -1.0
    if f_hip and f_knee and f_ank:
        knee_angle = compute_angle_2d(f_hip, f_knee, f_ank)

    # Spine trunk tilt
    l_sh = get_pt("left_shoulder")
    r_sh = get_pt("right_shoulder")
    l_hp = get_pt("left_hip")
    r_hp = get_pt("right_hip")

    spine_tilt = 0.0
    shoulder_alignment = 0.0

    if l_sh and r_sh and l_hp and r_hp:
        mid_shoulder = ((l_sh[0] + r_sh[0]) / 2.0, (l_sh[1] + r_sh[1]) / 2.0)
        mid_hip = ((l_hp[0] + r_hp[0]) / 2.0, (l_hp[1] + r_hp[1]) / 2.0)
        spine_tilt = compute_lateral_spine_tilt(mid_shoulder, mid_hip)
        shoulder_alignment = compute_shoulder_alignment_deviation(l_sh, r_sh)

    return {
        "elbow_angle": round(elbow_angle, 1),
        "knee_angle": round(knee_angle, 1),
        "spine_tilt": round(spine_tilt, 1),
        "shoulder_alignment": round(shoulder_alignment, 1),
    }
