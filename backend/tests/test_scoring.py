"""
Unit tests for Kinectra 4-factor biomechanical technique scoring algorithms.
"""

from backend.biomechanics.scoring import (
    JointAngles,
    score_cricket_bowling,
    score_cricket_batting,
    score_technique
)


def test_cricket_bowling_legal_technique():
    # Elite bowler: Straight arm (172°), firm front knee (155°), low spine tilt (12°)
    angles = JointAngles(
        elbow_angle=172.0,
        knee_angle=155.0,
        spine_tilt=12.0,
        shoulder_alignment=15.0
    )
    overall, breakdown, warnings, strengths, drills = score_cricket_bowling(angles, hand_speed=0.8)
    assert overall >= 85
    assert breakdown["posture"] >= 80
    assert breakdown["stability"] >= 80
    assert len(warnings) == 0
    assert any("straight bowling arm" in s.lower() for s in strengths)


def test_cricket_bowling_illegal_flexion_warning():
    # Arm bent at 135° (exceeds 15° limit)
    angles = JointAngles(
        elbow_angle=135.0,
        knee_angle=150.0,
        spine_tilt=18.0,
        shoulder_alignment=15.0
    )
    overall, breakdown, warnings, strengths, drills = score_cricket_bowling(angles, hand_speed=0.7)
    assert any("Chucking risk" in w for w in warnings)
    assert breakdown["posture"] < 70


def test_cricket_bowling_spine_overload_warning():
    # Excessive spine tilt (38°)
    angles = JointAngles(
        elbow_angle=168.0,
        knee_angle=150.0,
        spine_tilt=38.0,
        shoulder_alignment=25.0
    )
    overall, breakdown, warnings, strengths, drills = score_cricket_bowling(angles, hand_speed=0.7)
    assert any("Excessive lateral trunk tilt" in w for w in warnings)
    assert any("Plumb-Line" in d["drill_name"] for d in drills)


def test_cricket_batting_scoring():
    # Good batting posture
    angles = JointAngles(
        elbow_angle=92.0,
        knee_angle=125.0,
        spine_tilt=14.0,
        shoulder_alignment=12.0
    )
    overall, breakdown, warnings, strengths, drills = score_cricket_batting(angles, hand_speed=0.5)
    assert overall >= 80
    assert breakdown["posture"] >= 85
    assert len(warnings) == 0
