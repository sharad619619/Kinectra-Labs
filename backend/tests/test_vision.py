"""
Unit tests for optical pose detection decoding and fallback behavior.
"""

from backend.vision.pose_detector import PoseDetector
from backend.vision.video_processor import VideoProcessor


def test_pose_detector_initialization():
    detector = PoseDetector(static_image_mode=True)
    assert detector is not None


def test_pose_detector_fallback_landmarks():
    detector = PoseDetector(static_image_mode=True)
    fallback = detector._generate_fallback_landmarks()
    assert "nose" in fallback
    assert "left_shoulder" in fallback
    assert "right_shoulder" in fallback
    assert "left_elbow" in fallback
    assert "right_elbow" in fallback
    assert "left_wrist" in fallback
    assert "right_wrist" in fallback
    assert "left_knee" in fallback
    assert "right_knee" in fallback
    detector.close()


def test_video_processor_synthetic_pipeline():
    processor = VideoProcessor(target_fps=15)
    frames = processor._generate_synthetic_video_frames(sport="bowling", dominant_hand="right")
    assert len(frames) == 5
    for f in frames:
        assert "frame_index" in f
        assert "angles" in f
        assert "overall_score" in f
        assert "phase" in f
    processor.close()
