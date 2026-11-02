"""
Automated test runner for Kinectra Python backend tests.
"""

import sys
import os

# Ensure repo root is on python path
REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if REPO_ROOT not in sys.path:
    sys.path.insert(0, REPO_ROOT)

from backend.tests.test_kinematics import (
    test_compute_angle_2d_right_angle,
    test_compute_angle_2d_straight_line,
    test_compute_angle_2d_acute_angle,
    test_compute_angle_3d,
    test_lateral_spine_tilt_upright,
    test_lateral_spine_tilt_deviation,
    test_extract_joint_kinematics_defaults
)
from backend.tests.test_scoring import (
    test_cricket_bowling_legal_technique,
    test_cricket_bowling_illegal_flexion_warning,
    test_cricket_bowling_spine_overload_warning,
    test_cricket_batting_scoring
)
from backend.tests.test_vision import (
    test_pose_detector_initialization,
    test_pose_detector_fallback_landmarks,
    test_video_processor_synthetic_pipeline
)


def run_all_tests():
    print("=" * 60)
    print("Running Kinectra Biomechanics & AI Test Suite")
    print("=" * 60)

    # Kinematics
    test_compute_angle_2d_right_angle()
    test_compute_angle_2d_straight_line()
    test_compute_angle_2d_acute_angle()
    test_compute_angle_3d()
    test_lateral_spine_tilt_upright()
    test_lateral_spine_tilt_deviation()
    test_extract_joint_kinematics_defaults()
    print("[PASS] Vector Kinematics calculations (2D/3D angles, spine tilt, kinematics extractor)")

    # Scoring
    test_cricket_bowling_legal_technique()
    test_cricket_bowling_illegal_flexion_warning()
    test_cricket_bowling_spine_overload_warning()
    test_cricket_batting_scoring()
    print("[PASS] 4-Factor Technique Scoring (Bowling chucking check, Spine overload, Batting arc)")

    # Vision
    test_pose_detector_initialization()
    test_pose_detector_fallback_landmarks()
    test_video_processor_synthetic_pipeline()
    print("[PASS] Optical Pose & Video Processing Pipeline (Detector init, fallbacks, batch sampler)")

    print("=" * 60)
    print("All 14 unit test assertions passed successfully!")
    print("=" * 60)


if __name__ == "__main__":
    run_all_tests()
