"""
===============================================================================
Kinectra Sports Biomechanics — 4-Factor Technique Scoring Engine
Author: Sharad Singh (@sharad619619)
Description: Calculates technique efficiency scores, posture adherence,
             biomechanical stability, and injury-risk warnings using
             empirical sports science formulas.
===============================================================================
"""

from typing import Dict, List, Tuple, Any
from pydantic import BaseModel, Field


class JointAngles(BaseModel):
    elbow_angle: float = Field(..., ge=0, le=180, description="Elbow extension angle in degrees")
    knee_angle: float = Field(..., ge=-1, le=180, description="Front landing knee angle in degrees (-1 if occluded)")
    spine_tilt: float = Field(..., ge=0, le=90, description="Lateral trunk spine tilt in degrees")
    shoulder_alignment: float = Field(..., ge=0, le=90, description="Shoulder rotational alignment deviation in degrees")


class TechniqueScoreResult(BaseModel):
    overall_score: int
    breakdown: Dict[str, int]
    warnings: List[str]
    strengths: List[str]
    prescribed_drills: List[Dict[str, str]]


def score_cricket_bowling(angles: JointAngles, hand_speed: float) -> Tuple[int, Dict[str, int], List[str], List[str], List[Dict[str, str]]]:
    """
    Evaluates cricket fast bowling technique according to ICC legal arm guidelines
    and biomechanical literature (Felton et al. 2023, Zhang et al.).
    
    Factors:
        - Posture (30%): Elbow extension (legal <= 15 deg flexion) + Spine tilt
        - Alignment (25%): Shoulder-hip rotational alignment
        - Stability (25%): Front knee brace angle (145-165 deg ideal)
        - Efficiency (20%): Kinetic chain delivery arm release velocity
    """
    warnings = []
    strengths = []
    drills = []

    # 1. Elbow Extension (Legal release: angle >= 165 deg, flexion <= 15 deg)
    if angles.elbow_angle < 145:
        elbow_score = max(0, 100 - (160 - angles.elbow_angle) * 3.2)
        warnings.append("Illegal elbow flexion detected (Chucking risk: flexion exceeds 15° limit)")
    elif angles.elbow_angle < 160:
        elbow_score = 75
        warnings.append("Borderline elbow extension during delivery circle")
    else:
        elbow_score = 98
        strengths.append("Legal overhead delivery release with straight bowling arm")

    # 2. Front Landing Knee Brace (Felton et al. 2023)
    if angles.knee_angle > 0:
        if angles.knee_angle < 125:
            knee_score = max(0, 100 - (138 - angles.knee_angle) * 2.5)
            warnings.append("Collapsed front landing knee (Energy leak at front foot contact)")
            drills.append({
                "drill_name": "Front-Foot Landing Brace Box Holds",
                "focus_area": "Knee Brace Stability (145° - 165°)",
                "reps_sets": "4 sets x 8 holds (5 sec)",
                "description": "Step into front-foot landing stride on an elevated box, actively locking front quadriceps to resist knee flexion."
            })
        elif angles.knee_angle >= 145:
            knee_score = 96
            strengths.append("Firm landing knee brace enabling efficient ground reaction force transfer")
        else:
            knee_score = 80
    else:
        knee_score = 85  # Occluded default

    # 3. Lateral Spine Tilt (Zhang et al. - Lumbar spinal loading)
    if angles.spine_tilt > 32:
        spine_score = max(0, 100 - (angles.spine_tilt - 28) * 4.5)
        warnings.append("Excessive lateral trunk tilt (High lumbar shear stress risk)")
        drills.append({
            "drill_name": "Plumb-Line Core Deceleration Alignment",
            "focus_area": "Lateral Spine Tilt (< 28°)",
            "reps_sets": "3 sets x 12 reps",
            "description": "Perform weighted trunk rotation drills along vertical alignment guides to maintain upright delivery torso."
        })
    elif angles.spine_tilt <= 20:
        spine_score = 96
        strengths.append("Upright spinal alignment minimizing asymmetric lumbar loading")
    else:
        spine_score = 85

    # 4. Shoulder Rotational Alignment
    if angles.shoulder_alignment > 30:
        shoulder_score = max(0, 100 - (angles.shoulder_alignment - 20) * 2.2)
        warnings.append("Mixed-action counter-rotation between shoulders and hips")
    else:
        shoulder_score = 92
        strengths.append("Consistent shoulder-to-crease alignment")

    # 4-factor composite weighting
    posture = int(elbow_score * 0.60 + spine_score * 0.40)
    stability = int(knee_score * 0.70 + spine_score * 0.30)
    alignment = int(shoulder_score)
    efficiency = min(100, max(40, int(hand_speed * 70) + 35))

    overall = int(posture * 0.30 + alignment * 0.25 + stability * 0.25 + efficiency * 0.20)
    overall = max(0, min(100, overall))

    breakdown = {
        "posture": posture,
        "alignment": alignment,
        "stability": stability,
        "efficiency": efficiency
    }

    if not drills:
        drills.append({
            "drill_name": "Target Line Alignment Towel Whipping",
            "focus_area": "Straight Arm Extension & Kinetic Whip",
            "reps_sets": "3 sets x 15 reps",
            "description": "Execute delivery arm circle holding a towel to enforce legal overhead release with zero elbow flexion."
        })

    return overall, breakdown, warnings, strengths, drills


def score_cricket_batting(angles: JointAngles, hand_speed: float) -> Tuple[int, Dict[str, int], List[str], List[str], List[Dict[str, str]]]:
    """
    Evaluates cricket batting biomechanics (Penn & Spratford 2012, Stuelcken et al., Noorbhai 2020).
    """
    warnings = []
    strengths = []
    drills = []

    # Elbow backswing / top-hand control
    if angles.elbow_angle < 60:
        elbow_score = 62
        warnings.append("Low bat lift backswing restricting stroke arc")
        drills.append({
            "drill_name": "High Elbow Top-Hand Wall Drives",
            "focus_area": "Bat Backlift & Top Hand Control",
            "reps_sets": "4 sets x 10 drives",
            "description": "Drive against rubber balls off a wall keeping the leading elbow elevated pointing toward mid-off."
        })
    elif angles.elbow_angle >= 85:
        elbow_score = 95
        strengths.append("High leading elbow enabling clean downswing swing plane")
    else:
        elbow_score = 80

    # Knee flexion (weight transfer)
    if angles.knee_angle > 155:
        knee_score = 68
        warnings.append("Stiff front-foot landing stride (Limited forward weight transfer)")
    elif 110 <= angles.knee_angle <= 140:
        knee_score = 95
        strengths.append("Deep knee bend facilitating front-foot balance over the ball")
    else:
        knee_score = 82

    # Spine balance
    if angles.spine_tilt > 25:
        spine_score = max(0, 100 - (angles.spine_tilt - 16) * 4)
        warnings.append("Excessive head & trunk dip outside off-stump line")
    else:
        spine_score = 94
        strengths.append("Stable head position directly over contact zone")

    # Shoulder line
    shoulder_score = max(0, 100 - max(0, angles.shoulder_alignment - 15) * 3)
    posture = int(elbow_score * 0.50 + spine_score * 0.50)
    stability = int(knee_score)
    alignment = int(shoulder_score)
    efficiency = 90 if hand_speed >= 0.35 else 55

    overall = int(posture * 0.30 + alignment * 0.25 + stability * 0.25 + efficiency * 0.20)
    overall = max(0, min(100, overall))

    breakdown = {
        "posture": posture,
        "alignment": alignment,
        "stability": stability,
        "efficiency": efficiency
    }

    if not drills:
        drills.append({
            "drill_name": "Drop-Ball Weight Transfer Timing",
            "focus_area": "Front-Foot Landing & Head Alignment",
            "reps_sets": "3 sets x 20 balls",
            "description": "Partner drops balls from head height; step in and drive with head leading into the contact plane."
        })

    return overall, breakdown, warnings, strengths, drills


def score_technique(angles: JointAngles, sport: str = "bowling", hand_speed: float = 0.5) -> TechniqueScoreResult:
    """
    Main dispatch scoring function for all sports disciplines.
    """
    sport_key = sport.lower()
    if "batting" in sport_key:
        overall, breakdown, warnings, strengths, drills = score_cricket_batting(angles, hand_speed)
    else:
        overall, breakdown, warnings, strengths, drills = score_cricket_bowling(angles, hand_speed)

    return TechniqueScoreResult(
        overall_score=overall,
        breakdown=breakdown,
        warnings=warnings,
        strengths=strengths,
        prescribed_drills=drills
    )
