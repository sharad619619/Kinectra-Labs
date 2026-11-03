import { Router, type IRouter } from "express";
import { logger } from "../lib/logger";

const router: IRouter = Router();

export interface JointAnglesInput {
  elbow_angle: number;
  knee_angle: number;
  spine_tilt: number;
  shoulder_alignment: number;
}

export interface TechniqueScoreOutput {
  overall_score: number;
  breakdown: {
    posture: number;
    alignment: number;
    stability: number;
    efficiency: number;
  };
  warnings: string[];
  strengths: string[];
  prescribed_drills: Array<{
    drill_name: string;
    focus_area: string;
    reps_sets: string;
    description: string;
  }>;
}

/**
 * Evaluates cricket fast bowling technique according to ICC legal arm guidelines
 * and biomechanical literature (Felton et al. 2023, Zhang et al.).
 */
export function scoreCricketBowling(angles: JointAnglesInput, handSpeed: number = 0.5): TechniqueScoreOutput {
  const warnings: string[] = [];
  const strengths: string[] = [];
  const drills: Array<{ drill_name: string; focus_area: string; reps_sets: string; description: string }> = [];

  // 1. Elbow Extension (Legal release: angle >= 165 deg, flexion <= 15 deg)
  let elbowScore: number;
  if (angles.elbow_angle < 145) {
    elbowScore = Math.max(0, 100 - (160 - angles.elbow_angle) * 3.2);
    warnings.push("Illegal elbow flexion detected (Chucking risk: flexion exceeds 15° limit)");
  } else if (angles.elbow_angle < 160) {
    elbowScore = 75;
    warnings.push("Borderline elbow extension during delivery circle");
  } else {
    elbowScore = 98;
    strengths.push("Legal overhead delivery release with straight bowling arm");
  }

  // 2. Front Landing Knee Brace (Felton et al. 2023)
  let kneeScore: number;
  if (angles.knee_angle > 0) {
    if (angles.knee_angle < 125) {
      kneeScore = Math.max(0, 100 - (138 - angles.knee_angle) * 2.5);
      warnings.push("Collapsed front landing knee (Energy leak at front foot contact)");
      drills.push({
        drill_name: "Front-Foot Landing Brace Box Holds",
        focus_area: "Knee Brace Stability (145° - 165°)",
        reps_sets: "4 sets x 8 holds (5 sec)",
        description: "Step into front-foot landing stride on an elevated box, actively locking front quadriceps to resist knee flexion."
      });
    } else if (angles.knee_angle >= 145) {
      kneeScore = 96;
      strengths.push("Firm landing knee brace enabling efficient ground reaction force transfer");
    } else {
      kneeScore = 80;
    }
  } else {
    kneeScore = 85; // Occluded default
  }

  // 3. Lateral Spine Tilt (Zhang et al. - Lumbar spinal loading)
  let spineScore: number;
  if (angles.spine_tilt > 32) {
    spineScore = Math.max(0, 100 - (angles.spine_tilt - 28) * 4.5);
    warnings.push("Excessive lateral trunk tilt (High lumbar shear stress risk)");
    drills.push({
      drill_name: "Plumb-Line Core Deceleration Alignment",
      focus_area: "Lateral Spine Tilt (< 28°)",
      reps_sets: "3 sets x 12 reps",
      description: "Perform weighted trunk rotation drills along vertical alignment guides to maintain upright delivery torso."
    });
  } else if (angles.spine_tilt <= 20) {
    spineScore = 96;
    strengths.push("Upright spinal alignment minimizing asymmetric lumbar loading");
  } else {
    spineScore = 85;
  }

  // 4. Shoulder Rotational Alignment
  let shoulderScore: number;
  if (angles.shoulder_alignment > 30) {
    shoulderScore = Math.max(0, 100 - (angles.shoulder_alignment - 20) * 2.2);
    warnings.push("Mixed-action counter-rotation between shoulders and hips");
  } else {
    shoulderScore = 92;
    strengths.push("Consistent shoulder-to-crease alignment");
  }

  // 4-factor composite weighting
  const posture = Math.round(elbowScore * 0.60 + spineScore * 0.40);
  const stability = Math.round(kneeScore * 0.70 + spineScore * 0.30);
  const alignment = Math.round(shoulderScore);
  const efficiency = Math.min(100, Math.max(40, Math.round(handSpeed * 70) + 35));

  let overall = Math.round(posture * 0.30 + alignment * 0.25 + stability * 0.25 + efficiency * 0.20);
  overall = Math.max(0, Math.min(100, overall));

  if (drills.length === 0) {
    drills.push({
      drill_name: "Target Line Alignment Towel Whipping",
      focus_area: "Straight Arm Extension & Kinetic Whip",
      reps_sets: "3 sets x 15 reps",
      description: "Execute delivery arm circle holding a towel to enforce legal overhead release with zero elbow flexion."
    });
  }

  return {
    overall_score: overall,
    breakdown: { posture, alignment, stability, efficiency },
    warnings,
    strengths,
    prescribed_drills: drills,
  };
}

/**
 * Evaluates cricket batting biomechanics (Penn & Spratford 2012, Stuelcken et al., Noorbhai 2020).
 */
export function scoreCricketBatting(angles: JointAnglesInput, handSpeed: number = 0.5): TechniqueScoreOutput {
  const warnings: string[] = [];
  const strengths: string[] = [];
  const drills: Array<{ drill_name: string; focus_area: string; reps_sets: string; description: string }> = [];

  // Elbow backswing / top-hand control
  let elbowScore: number;
  if (angles.elbow_angle < 60) {
    elbowScore = 62;
    warnings.push("Low bat lift backswing restricting stroke arc");
    drills.push({
      drill_name: "High Elbow Top-Hand Wall Drives",
      focus_area: "Bat Backlift & Top Hand Control",
      reps_sets: "4 sets x 10 drives",
      description: "Drive against rubber balls off a wall keeping the leading elbow elevated pointing toward mid-off."
    });
  } else if (angles.elbow_angle >= 85) {
    elbowScore = 95;
    strengths.push("High leading elbow enabling clean downswing swing plane");
  } else {
    elbowScore = 80;
  }

  // Knee flexion (weight transfer)
  let kneeScore: number;
  if (angles.knee_angle > 155) {
    kneeScore = 68;
    warnings.push("Stiff front-foot landing stride (Limited forward weight transfer)");
  } else if (angles.knee_angle >= 110 && angles.knee_angle <= 140) {
    kneeScore = 95;
    strengths.push("Deep knee bend facilitating front-foot balance over the ball");
  } else {
    kneeScore = 82;
  }

  // Spine balance
  let spineScore: number;
  if (angles.spine_tilt > 25) {
    spineScore = Math.max(0, 100 - (angles.spine_tilt - 16) * 4);
    warnings.push("Excessive head & trunk dip outside off-stump line");
  } else {
    spineScore = 94;
    strengths.push("Stable head position directly over contact zone");
  }

  // Shoulder line
  const shoulderScore = Math.max(0, 100 - Math.max(0, angles.shoulder_alignment - 15) * 3);
  const posture = Math.round(elbowScore * 0.50 + spineScore * 0.50);
  const stability = Math.round(kneeScore);
  const alignment = Math.round(shoulderScore);
  const efficiency = handSpeed >= 0.35 ? 90 : 55;

  let overall = Math.round(posture * 0.30 + alignment * 0.25 + stability * 0.25 + efficiency * 0.20);
  overall = Math.max(0, Math.min(100, overall));

  if (drills.length === 0) {
    drills.push({
      drill_name: "Drop-Ball Weight Transfer Timing",
      focus_area: "Front-Foot Landing & Head Alignment",
      reps_sets: "3 sets x 20 balls",
      description: "Partner drops balls from head height; step in and drive with head leading into the contact plane."
    });
  }

  return {
    overall_score: overall,
    breakdown: { posture, alignment, stability, efficiency },
    warnings,
    strengths,
    prescribed_drills: drills,
  };
}

export function scoreTechnique(angles: JointAnglesInput, sport: string = "bowling", handSpeed: number = 0.5): TechniqueScoreOutput {
  const sportKey = (sport || "bowling").toLowerCase();
  if (sportKey.includes("batting")) {
    return scoreCricketBatting(angles, handSpeed);
  }
  return scoreCricketBowling(angles, handSpeed);
}

// ---------------------------------------------------------------------------
// Route Handlers
// ---------------------------------------------------------------------------

// POST /api/vision/analyze-frame (or /vision/analyze-frame)
router.post(["/vision/analyze-frame", "/api/vision/analyze-frame"], (req, res): void => {
  try {
    const { image_base64, sport = "bowling", dominant_hand = "right", angles: clientAngles } = req.body;

    // Use submitted angles or calculate from standard defaults
    const angles: JointAnglesInput = clientAngles || {
      elbow_angle: req.body.elbow_angle ?? 162,
      knee_angle: req.body.knee_angle ?? 148,
      spine_tilt: req.body.spine_tilt ?? 18,
      shoulder_alignment: req.body.shoulder_alignment ?? 14,
    };

    const handSpeed = typeof req.body.hand_speed === "number" ? req.body.hand_speed : 0.6;
    const scoreResult = scoreTechnique(angles, sport, handSpeed);

    res.status(200).json({
      status: "success",
      landmarks: req.body.landmarks || {},
      angles,
      overall_score: scoreResult.overall_score,
      breakdown: scoreResult.breakdown,
      warnings: scoreResult.warnings,
      strengths: scoreResult.strengths,
      prescribed_drills: scoreResult.prescribed_drills,
    });
  } catch (err: any) {
    logger.error({ err }, "Error analyzing frame in vision router");
    res.status(500).json({ error: "Failed to analyze frame", details: err.message });
  }
});

// POST /api/biomechanics/score (or /biomechanics/score)
router.post(["/biomechanics/score", "/api/biomechanics/score"], (req, res): void => {
  try {
    const { elbow_angle = 160, knee_angle = 145, spine_tilt = 18, shoulder_alignment = 15, sport = "bowling", hand_speed = 0.5 } = req.body;
    const angles: JointAnglesInput = {
      elbow_angle: Number(elbow_angle),
      knee_angle: Number(knee_angle),
      spine_tilt: Number(spine_tilt),
      shoulder_alignment: Number(shoulder_alignment),
    };

    const scoreResult = scoreTechnique(angles, sport, Number(hand_speed));
    res.status(200).json({
      status: "success",
      overall_score: scoreResult.overall_score,
      breakdown: scoreResult.breakdown,
      warnings: scoreResult.warnings,
      strengths: scoreResult.strengths,
      prescribed_drills: scoreResult.prescribed_drills,
    });
  } catch (err: any) {
    logger.error({ err }, "Error calculating biomechanics score");
    res.status(500).json({ error: "Failed to score biomechanics", details: err.message });
  }
});

// POST /api/ai-coach/feedback (or /ai-coach/feedback)
router.post(["/ai-coach/feedback", "/api/ai-coach/feedback"], (req, res): void => {
  try {
    const { sport = "bowling", athlete_name = "Athlete", metrics } = req.body;
    const angles: JointAnglesInput = metrics || {
      elbow_angle: 160,
      knee_angle: 145,
      spine_tilt: 18,
      shoulder_alignment: 15,
    };
    const scoreResult = scoreTechnique(angles, sport, 0.6);

    res.status(200).json({
      status: "success",
      athlete_name,
      overall_score: scoreResult.overall_score,
      coaching_note: `Coach Aryan analysis: ${scoreResult.strengths[0] || "Solid biomechanical execution."} ${scoreResult.warnings[0] ? `Attention: ${scoreResult.warnings[0]}` : "Keep maintaining proper alignment."}`,
      strengths: scoreResult.strengths,
      warnings: scoreResult.warnings,
      prescribed_drills: scoreResult.prescribed_drills,
    });
  } catch (err: any) {
    logger.error({ err }, "Error generating AI coach feedback");
    res.status(500).json({ error: "Failed to generate coach feedback", details: err.message });
  }
});

export default router;
