"""
Kinectra Computer Vision Package
MediaPipe optical pose extraction and OpenCV frame/video batch analysis pipelines.
"""

from .pose_detector import PoseDetector, OPENCV_AVAILABLE, MEDIAPIPE_AVAILABLE
from .video_processor import VideoProcessor

__all__ = [
    "PoseDetector",
    "VideoProcessor",
    "OPENCV_AVAILABLE",
    "MEDIAPIPE_AVAILABLE"
]
