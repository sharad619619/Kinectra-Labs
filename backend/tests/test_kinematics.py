"""
Unit tests for Kinectra vector kinematics mathematical calculations.
"""

import math
import numpy as np
from backend.biomechanics.kinematics import (
    compute_angle_2d,
    compute_angle_3d,
    compute_lateral_spine_tilt,
    compute_shoulder_alignment_deviation,
    extract_joint_kinematics
)


def test_compute_angle_2d_right_angle():
    # Vertex at (0, 0), arm A along (0, 1) and arm C along (1, 0)
    a = (0.0, 1.0)
    b = (0.0, 0.0)
    c = (1.0, 0.0)
    angle = compute_angle_2d(a, b, c)
    assert abs(angle - 90.0) < 1e-4


def test_compute_angle_2d_straight_line():
    # Straight line: (-1, 0) to (0, 0) to (1, 0)
    a = (-1.0, 0.0)
    b = (0.0, 0.0)
    c = (1.0, 0.0)
    angle = compute_angle_2d(a, b, c)
    assert abs(angle - 180.0) < 1e-4


def test_compute_angle_2d_acute_angle():
    # 45-degree angle
    a = (1.0, 1.0)
    b = (0.0, 0.0)
    c = (1.0, 0.0)
    angle = compute_angle_2d(a, b, c)
    assert abs(angle - 45.0) < 1e-4


def test_compute_angle_3d():
    a = (1.0, 0.0, 0.0)
    b = (0.0, 0.0, 0.0)
    c = (0.0, 0.0, 1.0)
    angle = compute_angle_3d(a, b, c)
    assert abs(angle - 90.0) < 1e-4


def test_lateral_spine_tilt_upright():
    # Mid-shoulder directly above mid-hip
    mid_shoulder = (0.50, 0.30)
    mid_hip = (0.50, 0.70)
    tilt = compute_lateral_spine_tilt(mid_shoulder, mid_hip)
    assert abs(tilt - 0.0) < 1e-4


def test_lateral_spine_tilt_deviation():
    # Mid-shoulder tilted laterally
    mid_shoulder = (0.60, 0.30)
    mid_hip = (0.50, 0.70)
    tilt = compute_lateral_spine_tilt(mid_shoulder, mid_hip)
    # dx = 0.10, dy = 0.40 -> atan(0.10 / 0.40) = 14.03 degrees
    assert 13.5 < tilt < 14.5


def test_extract_joint_kinematics_defaults():
    dummy_landmarks = {
        "right_shoulder": {"x": 0.55, "y": 0.25, "visibility": 0.9},
        "right_elbow": {"x": 0.65, "y": 0.35, "visibility": 0.9},
        "right_wrist": {"x": 0.75, "y": 0.45, "visibility": 0.9},
        "left_hip": {"x": 0.45, "y": 0.55, "visibility": 0.9},
        "left_knee": {"x": 0.45, "y": 0.70, "visibility": 0.9},
        "left_ankle": {"x": 0.45, "y": 0.85, "visibility": 0.9},
        "left_shoulder": {"x": 0.45, "y": 0.25, "visibility": 0.9},
        "right_hip": {"x": 0.55, "y": 0.55, "visibility": 0.9},
    }
    kin = extract_joint_kinematics(dummy_landmarks, dominant_hand="right")
    assert "elbow_angle" in kin
    assert "knee_angle" in kin
    assert "spine_tilt" in kin
    assert "shoulder_alignment" in kin
    assert kin["elbow_angle"] > 0
    assert kin["knee_angle"] > 0
