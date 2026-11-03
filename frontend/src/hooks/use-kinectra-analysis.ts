import { useEffect, useRef, useState, useCallback } from "react";
import { PoseLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { SessionInputAnalysisType } from "@workspace/api-client-react";

interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface AthleteBoundingBox {
  xMin: number;
  yMin: number;
  xMax: number;
  yMax: number;
  cx: number;
  cy: number;
  width: number;
  height: number;
}

export interface CandidatePerson {
  index: number;
  id: string; // "TARGET A", "PERSON B", etc.
  bbox: AthleteBoundingBox;
  prominence: number;
  visibility: number;
  isTarget: boolean;
}

export interface TrackedAthleteState {
  targetId: string; // "TARGET A"
  isLocked: boolean;
  isAmbiguous: boolean;
  totalDetectedPersons: number;
  activeCandidateIndex: number;
  targetBbox: AthleteBoundingBox | null;
  candidates: CandidatePerson[];
  selectCandidate: (index: number) => void;
  selectCandidateAtCoord: (normX: number, normY: number) => void;
  resetTargetLock: () => void;
}

export interface KinectraMetrics {
  elbowAngle: number;
  kneeAngle: number;
  shoulderAlignment: number;
  spineTilt: number;
  headStability: number;
  balanceScore: number;
  techniqueScore: number;
  warnings: string[];
  bodyDetected: boolean;
  handSpeed?: number;
  dominantWristSpeed?: number;
  isActionActive?: boolean;
}

export interface KinectraAnalysisResult {
  isModelLoading: boolean;
  modelError: string | null;
  metrics: KinectraMetrics;
  rawLandmarks: any[] | null;
  trackedAthlete: TrackedAthleteState;
  startAnalysis: (
    videoElement: HTMLVideoElement,
    canvasElement: HTMLCanvasElement,
    isMirrored?: boolean
  ) => void;
  stopAnalysis: () => void;
}

const DEFAULT_METRICS: KinectraMetrics = {
  elbowAngle: 0,
  kneeAngle: 0,
  shoulderAlignment: 0,
  spineTilt: 0,
  headStability: 100,
  balanceScore: 100,
  techniqueScore: 100,
  warnings: [],
  bodyDetected: false,
  handSpeed: 0,
  dominantWristSpeed: 0,
  isActionActive: false,
};

function calculateAngle(a: Vector3D, b: Vector3D, c: Vector3D): number {
  const v1 = { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
  const v2 = { x: c.x - b.x, y: c.y - b.y, z: c.z - b.z };
  const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
  const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y + v1.z * v1.z);
  const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y + v2.z * v2.z);
  if (mag1 === 0 || mag2 === 0) return 0;
  const clamped = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
  return (Math.acos(clamped) * 180.0) / Math.PI;
}

// ── Bounding Box & Target Extraction Helpers ──
function computePersonBoundingBox(landmarks: any[]): AthleteBoundingBox {
  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;

  for (let i = 0; i < landmarks.length; i++) {
    const pt = landmarks[i];
    if (!pt) continue;
    const vis = pt.visibility ?? 1;
    if (vis < 0.25 && landmarks.length > 10) continue;
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }

  if (minX >= maxX || minY >= maxY) {
    minX = 1;
    maxX = 0;
    minY = 1;
    maxY = 0;
    for (let i = 0; i < landmarks.length; i++) {
      const pt = landmarks[i];
      if (!pt) continue;
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
  }

  const width = Math.max(0.02, maxX - minX);
  const height = Math.max(0.04, maxY - minY);
  const padX = width * 0.06;
  const padY = height * 0.08;

  const paddedMinX = Math.max(0, minX - padX);
  const paddedMaxX = Math.min(1, maxX + padX);
  const paddedMinY = Math.max(0, minY - padY);
  const paddedMaxY = Math.min(1, maxY + padY);

  return {
    xMin: paddedMinX,
    yMin: paddedMinY,
    xMax: paddedMaxX,
    yMax: paddedMaxY,
    cx: (paddedMinX + paddedMaxX) / 2,
    cy: (paddedMinY + paddedMaxY) / 2,
    width: paddedMaxX - paddedMinX,
    height: paddedMaxY - paddedMinY,
  };
}

function computeCandidateProminence(landmarks: any[], bbox: AthleteBoundingBox): number {
  const area = bbox.width * bbox.height;
  const areaScore = Math.min(1, area / 0.16);

  const distFromCenter = Math.hypot(bbox.cx - 0.5, bbox.cy - 0.5);
  const centerScore = Math.max(0, 1 - distFromCenter * 1.4);

  let keyJointsVis = 0;
  const keyIndices = [0, 11, 12, 23, 24, 25, 26];
  for (const idx of keyIndices) {
    const pt = landmarks[idx];
    if (pt && (pt.visibility ?? 1) > 0.4) {
      keyJointsVis++;
    }
  }
  const completeness = keyJointsVis / keyIndices.length;

  return areaScore * 0.45 + centerScore * 0.30 + completeness * 0.25;
}

function computeBboxSimilarity(a: AthleteBoundingBox, b: AthleteBoundingBox): number {
  const interLeft = Math.max(a.xMin, b.xMin);
  const interTop = Math.max(a.yMin, b.yMin);
  const interRight = Math.min(a.xMax, b.xMax);
  const interBottom = Math.min(a.yMax, b.yMax);

  let iou = 0;
  if (interRight > interLeft && interBottom > interTop) {
    const interArea = (interRight - interLeft) * (interBottom - interTop);
    const areaA = a.width * a.height;
    const areaB = b.width * b.height;
    const unionArea = areaA + areaB - interArea;
    iou = unionArea > 0 ? interArea / unionArea : 0;
  }

  const dist = Math.hypot(a.cx - b.cx, a.cy - b.cy);
  const distScore = Math.max(0, 1 - dist * 2.8);

  return iou * 0.6 + distScore * 0.4;
}

// ── Visual Drawing: Tactical TARGET A Highlighting & Background HUD ──
function drawTacticalTargetHud(
  ctx: CanvasRenderingContext2D,
  bbox: AthleteBoundingBox,
  canvasW: number,
  canvasH: number,
  isMirrored: boolean,
  isLocked: boolean,
  targetLabel: string = "TARGET A"
) {
  const x0 = Math.max(2, bbox.xMin * canvasW);
  const y0 = Math.max(2, bbox.yMin * canvasH);
  const x1 = Math.min(canvasW - 2, bbox.xMax * canvasW);
  const y1 = Math.min(canvasH - 2, bbox.yMax * canvasH);
  const bw = Math.max(24, x1 - x0);
  const bh = Math.max(32, y1 - y0);

  ctx.save();

  // 1. Sleek tactical border with subtle SportsTech cyan glow
  ctx.strokeStyle = isLocked ? "rgba(6, 182, 212, 0.45)" : "rgba(245, 158, 11, 0.45)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, bw, bh);

  // 2. High-contrast tactical corner brackets [ ]
  const cornerLen = Math.min(22, Math.max(12, Math.min(bw, bh) * 0.18));
  ctx.strokeStyle = isLocked ? "#06b6d4" : "#f59e0b";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "square";

  // Top-Left
  ctx.beginPath();
  ctx.moveTo(x0, y0 + cornerLen);
  ctx.lineTo(x0, y0);
  ctx.lineTo(x0 + cornerLen, y0);
  ctx.stroke();

  // Top-Right
  ctx.beginPath();
  ctx.moveTo(x1 - cornerLen, y0);
  ctx.lineTo(x1, y0);
  ctx.lineTo(x1, y0 + cornerLen);
  ctx.stroke();

  // Bottom-Left
  ctx.beginPath();
  ctx.moveTo(x0, y1 - cornerLen);
  ctx.lineTo(x0, y1);
  ctx.lineTo(x0 + cornerLen, y1);
  ctx.stroke();

  // Bottom-Right
  ctx.beginPath();
  ctx.moveTo(x1 - cornerLen, y1);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x1, y1 - cornerLen);
  ctx.stroke();

  // 3. Floating label "TARGET A" above athlete's head
  const badgeCenterX = (x0 + x1) / 2;
  const badgeCenterY = Math.max(20, y0 - 18);

  ctx.translate(badgeCenterX, badgeCenterY);
  if (isMirrored) {
    ctx.scale(-1, 1);
  }

  const badgeW = 96;
  const badgeH = 22;
  const rx = -badgeW / 2;
  const ry = -badgeH / 2;

  // Dark frosted pill background
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.strokeStyle = isLocked ? "#06b6d4" : "#f59e0b";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(rx, ry, badgeW, badgeH, 11);
  } else {
    ctx.rect(rx, ry, badgeW, badgeH);
  }
  ctx.fill();
  ctx.stroke();

  // Status pulse dot
  ctx.fillStyle = isLocked ? "#10b981" : "#f59e0b";
  ctx.beginPath();
  ctx.arc(rx + 11, 0, 3, 0, Math.PI * 2);
  ctx.fill();

  // Label text
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 10px Inter, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(targetLabel, rx + 20, 0);

  ctx.restore();
}

function drawCandidateHud(
  ctx: CanvasRenderingContext2D,
  bbox: AthleteBoundingBox,
  canvasW: number,
  canvasH: number,
  isMirrored: boolean,
  label: string
) {
  const x0 = Math.max(2, bbox.xMin * canvasW);
  const y0 = Math.max(2, bbox.yMin * canvasH);
  const x1 = Math.min(canvasW - 2, bbox.xMax * canvasW);
  const y1 = Math.min(canvasH - 2, bbox.yMax * canvasH);
  const bw = Math.max(20, x1 - x0);
  const bh = Math.max(30, y1 - y0);

  ctx.save();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(x0, y0, bw, bh);
  ctx.setLineDash([]);

  const badgeCenterX = (x0 + x1) / 2;
  const badgeCenterY = Math.max(16, y0 - 14);

  ctx.translate(badgeCenterX, badgeCenterY);
  if (isMirrored) {
    ctx.scale(-1, 1);
  }

  const tagW = 70;
  const tagH = 16;
  const rx = -tagW / 2;
  const ry = -tagH / 2;

  ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
  ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(rx, ry, tagW, tagH, 8);
  else ctx.rect(rx, ry, tagW, tagH);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
  ctx.font = "8px Inter, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 0, 0);

  ctx.restore();
}

export function useKinectraAnalysis(
  analysisType: SessionInputAnalysisType,
  dominantHand: string
): KinectraAnalysisResult {
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [modelError, setModelError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<KinectraMetrics>(DEFAULT_METRICS);
  const [rawLandmarks, setRawLandmarks] = useState<any[] | null>(null);

  // ── Target Athlete Tracker State ──
  const lockedTargetBboxRef = useRef<AthleteBoundingBox | null>(null);
  const isTargetLockedRef = useRef(false);
  const manualTargetIndexRef = useRef<number | null>(null);
  const missedFramesRef = useRef(0);
  const currentCandidatesRef = useRef<CandidatePerson[]>([]);
  const forceDetectRef = useRef(false);

  const [trackedAthlete, setTrackedAthlete] = useState<TrackedAthleteState>({
    targetId: "TARGET A",
    isLocked: false,
    isAmbiguous: false,
    totalDetectedPersons: 0,
    activeCandidateIndex: 0,
    targetBbox: null,
    candidates: [],
    selectCandidate: () => {},
    selectCandidateAtCoord: () => {},
    resetTargetLock: () => {},
  });

  const selectTargetCandidate = useCallback((index: number) => {
    manualTargetIndexRef.current = index;
    isTargetLockedRef.current = true;
    missedFramesRef.current = 0;
    forceDetectRef.current = true;
  }, []);

  const selectCandidateAtCoord = useCallback((normX: number, normY: number) => {
    const candidates = currentCandidatesRef.current;
    if (!candidates || candidates.length === 0) return;
    let bestIdx = -1;
    let minDistance = Infinity;

    for (let i = 0; i < candidates.length; i++) {
      const box = candidates[i].bbox;
      if (normX >= box.xMin && normX <= box.xMax && normY >= box.yMin && normY <= box.yMax) {
        bestIdx = i;
        break;
      }
      const d = Math.hypot(normX - box.cx, normY - box.cy);
      if (d < minDistance) {
        minDistance = d;
        bestIdx = i;
      }
    }

    if (bestIdx >= 0) {
      selectTargetCandidate(bestIdx);
    }
  }, [selectTargetCandidate]);

  const resetTargetLock = useCallback(() => {
    manualTargetIndexRef.current = null;
    isTargetLockedRef.current = false;
    lockedTargetBboxRef.current = null;
    missedFramesRef.current = 0;
    forceDetectRef.current = true;
  }, []);

  const poseLandmarkerRef = useRef<PoseLandmarker | null>(null);
  const rafRef = useRef<number>(0);
  const isRunningRef = useRef(false);
  const lastVideoTimeRef = useRef(-1);
  const graphDeadRef = useRef(false);

  const wristHistoryRef = useRef<{
    time: number;
    lw: { x: number; y: number };
    rw: { x: number; y: number };
  }[]>([]);

  const lastInferenceTimeRef = useRef(0);
  const FPS_INTERVAL = 1000 / 15; // 15 fps

  // Load model once (multi-person detection enabled with numPoses: 4)
  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        setIsModelLoading(true);
        setModelError(null);

        const localWasm = `${window.location.origin}/wasm`;
        const cdnWasm = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";

        let vision: any = null;
        try {
          vision = await FilesetResolver.forVisionTasks(localWasm);
        } catch (wasmErr) {
          console.warn("[MediaPipe] Local wasm failed, falling back to CDN:", wasmErr);
          vision = await FilesetResolver.forVisionTasks(cdnWasm);
        }

        const localModel = `${window.location.origin}/models/pose_landmarker_lite.task`;
        const cdnModel = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

        async function createLandmarker(modelPath: string) {
          try {
            return await PoseLandmarker.createFromOptions(vision, {
              baseOptions: {
                modelAssetPath: modelPath,
                delegate: "GPU",
              },
              runningMode: "VIDEO",
              numPoses: 4,
              minPoseDetectionConfidence: 0.4,
              minTrackingConfidence: 0.4,
            });
          } catch (gpuErr) {
            console.warn(`[MediaPipe] GPU delegate failed for ${modelPath}, falling back to CPU:`, gpuErr);
            return await PoseLandmarker.createFromOptions(vision, {
              baseOptions: {
                modelAssetPath: modelPath,
                delegate: "CPU",
              },
              runningMode: "VIDEO",
              numPoses: 4,
              minPoseDetectionConfidence: 0.4,
              minTrackingConfidence: 0.4,
            });
          }
        }

        let landmarker: PoseLandmarker | null = null;
        try {
          landmarker = await createLandmarker(localModel);
        } catch (localErr) {
          console.warn("[MediaPipe] Local model failed, falling back to CDN model:", localErr);
          landmarker = await createLandmarker(cdnModel);
        }

        if (!cancelled && landmarker) {
          poseLandmarkerRef.current = landmarker;
          setModelError(null);
          setIsModelLoading(false);
          console.log("[MediaPipe] Vision multi-pose model loaded successfully!");
        }
      } catch (err: any) {
        console.error("[MediaPipe] Fatal model initialization error:", err);
        if (!cancelled) {
          setModelError(
            err?.message
              ? `Model loading error: ${err.message}`
              : "Failed to load vision model. Check your network connection."
          );
          setIsModelLoading(false);
        }
      }
    }
    init();
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
      if (poseLandmarkerRef.current) {
        try { poseLandmarkerRef.current.close(); } catch (_) {}
        poseLandmarkerRef.current = null;
      }
    };
  }, []);

  const analyzePose = useCallback(
    (landmarks: any[]) => {
      if (!landmarks || landmarks.length === 0) {
        wristHistoryRef.current = [];
        setMetrics((prev) => ({
          ...prev,
          bodyDetected: false,
          handSpeed: 0,
          dominantWristSpeed: 0,
          isActionActive: false,
        }));
        setRawLandmarks(null);
        return;
      }
      const pose = landmarks[0];
      setRawLandmarks(pose);
      const isRight = dominantHand === "right";

      const nose = pose[0];
      const lShoulder = pose[11], rShoulder = pose[12];
      const lElbow = pose[13], rElbow = pose[14];
      const lWrist = pose[15], rWrist = pose[16];
      const lHip = pose[23], rHip = pose[24];
      const lKnee = pose[25], rKnee = pose[26];
      const lAnkle = pose[27], rAnkle = pose[28];

      const shoulder = isRight ? rShoulder : lShoulder;
      const elbow = isRight ? rElbow : lElbow;
      const wrist = isRight ? rWrist : lWrist;
      const hip = isRight ? rHip : lHip;
      const knee = isRight ? rKnee : lKnee;
      const ankle = isRight ? rAnkle : lAnkle;

      const elbowAngle = calculateAngle(shoulder, elbow, wrist);

      const hipVisibility = hip ? (hip.visibility ?? 1.0) : 0;
      const kneeVisibility = knee ? (knee.visibility ?? 1.0) : 0;
      const ankleVisibility = ankle ? (ankle.visibility ?? 1.0) : 0;

      const kneeAngle = (hipVisibility < 0.5 || kneeVisibility < 0.5 || ankleVisibility < 0.5)
        ? -1
        : calculateAngle(hip, knee, ankle);

      const midHip = {
        x: (lHip.x + rHip.x) / 2,
        y: (lHip.y + rHip.y) / 2,
        z: (lHip.z + rHip.z) / 2,
      };
      const midShoulder = {
        x: (lShoulder.x + rShoulder.x) / 2,
        y: (lShoulder.y + rShoulder.y) / 2,
        z: (lShoulder.z + rShoulder.z) / 2,
      };
      const verticalAboveHip = { x: midHip.x, y: midHip.y - 1, z: midHip.z };
      const spineTilt = calculateAngle(verticalAboveHip, midHip, midShoulder);
      const shoulderAlignment = Math.abs(
        calculateAngle(rShoulder, lShoulder, {
          x: rShoulder.x,
          y: lShoulder.y,
          z: lShoulder.z,
        })
      );

      const hipLevel = Math.abs(lHip.y - rHip.y);
      let balanceScore = Math.max(0, Math.min(100, 100 - hipLevel * 500));
      if (analysisType === "bowling") {
        balanceScore = Math.max(0, Math.min(100, 100 - hipLevel * 120));
      }

      const warnings: string[] = [];
      let techniqueScore = 100;

      if (analysisType === "bowling") {
        const isArmOverhead = wrist && shoulder && (wrist.y < shoulder.y);
        const elbowScore = isArmOverhead ? Math.max(0, 100 - Math.max(0, 155 - elbowAngle) * 2.5) : 0;
        if (elbowAngle < 140) warnings.push("Illegal elbow flexion (Chucking risk)");
        if (!isArmOverhead) warnings.push("Low arm release angle");

        const kneeScore = kneeAngle === -1 ? 100 : Math.max(0, 100 - Math.max(0, 135 - kneeAngle) * 2.0);
        if (kneeAngle !== -1 && kneeAngle < 120) warnings.push("Collapsed front landing knee");

        let spineScore = 100;
        if (spineTilt > 30) {
          spineScore = Math.max(0, 100 - (spineTilt - 30) * 3);
          warnings.push("Excessive lateral spine tilt");
        } else if (spineTilt < 5) {
          spineScore = 90;
        }

        const shoulderScore = Math.max(0, 100 - Math.max(0, shoulderAlignment - 25) * 1.5);
        if (shoulderAlignment > 35) warnings.push("Poor shoulder rotation");

        if (kneeAngle === -1) {
          techniqueScore =
            balanceScore * 0.25 +
            elbowScore * 0.4 +
            spineScore * 0.25 +
            shoulderScore * 0.1;
        } else {
          techniqueScore =
            balanceScore * 0.2 +
            elbowScore * 0.3 +
            kneeScore * 0.2 +
            spineScore * 0.2 +
            shoulderScore * 0.1;
        }

        if (kneeAngle === -1) {
          techniqueScore = techniqueScore * 0.55;
        }

        if (!isArmOverhead) {
          techniqueScore = techniqueScore * 0.15;
        }
      } else if (analysisType === "basketball") {
        const isHandActive = wrist && hip && (wrist.y < hip.y - 0.05);
        const elbowScore = isHandActive ? Math.max(0, 100 - Math.abs(elbowAngle - 90) * 2.5) : 0;
        if (elbowAngle > 110) warnings.push("Low set-point elbow flexion (Pushing shot)");
        if (elbowAngle < 70) warnings.push("Excessive set-point elbow flexion");

        const kneeScore = kneeAngle === -1 ? 100 : Math.max(0, 100 - Math.max(0, 115 - kneeAngle) * 3 - Math.max(0, kneeAngle - 130) * 2.5);
        if (kneeAngle !== -1 && kneeAngle > 140) warnings.push("Shallow leg drive dip");
        if (kneeAngle !== -1 && kneeAngle < 105) warnings.push("Too deep shooting leg loading");

        const spineScore = Math.max(0, 100 - Math.max(0, spineTilt - 10) * 5);
        if (spineTilt > 12) warnings.push("Lateral spine lean on release (Balance drift)");

        if (kneeAngle === -1) {
          techniqueScore = balanceScore * 0.25 + elbowScore * 0.45 + spineScore * 0.3;
        } else {
          techniqueScore = balanceScore * 0.2 + elbowScore * 0.35 + kneeScore * 0.25 + spineScore * 0.2;
        }

        if (!isHandActive) {
          techniqueScore = techniqueScore * 0.15;
        }
      } else if (analysisType === "badminton") {
        const isWristOverhead = wrist && shoulder && (wrist.y < shoulder.y);
        const elbowScore = isWristOverhead ? Math.max(0, 100 - Math.max(0, 155 - elbowAngle) * 3.5) : 0;
        if (!isWristOverhead || elbowAngle < 145) warnings.push("Short overhead reach (Low contact point)");

        const kneeScore = kneeAngle === -1 ? 100 : Math.max(0, 100 - Math.max(0, 120 - kneeAngle) * 3.5 - Math.max(0, kneeAngle - 145) * 2);
        if (kneeAngle !== -1 && kneeAngle < 110) warnings.push("Knee translated past toe (Patellar stress)");
        if (kneeAngle !== -1 && kneeAngle > 155) warnings.push("Stiff shock lunge landing");

        const spineScore = Math.max(0, 100 - Math.abs(spineTilt - 20) * 3.5);
        if (spineTilt < 10) warnings.push("Rigid trunk loading posture");
        if (spineTilt > 30) warnings.push("Excessive lateral lean (Recovery lag)");

        if (kneeAngle === -1) {
          techniqueScore = balanceScore * 0.25 + elbowScore * 0.45 + spineScore * 0.3;
        } else {
          techniqueScore = balanceScore * 0.2 + elbowScore * 0.35 + kneeScore * 0.25 + spineScore * 0.2;
        }

        if (!isWristOverhead) {
          techniqueScore = techniqueScore * 0.15;
        }
      } else {
        // Cricket Batting
        const isHandActive = wrist && hip && (wrist.y < hip.y);
        const kneeScore = kneeAngle === -1 ? 100 : Math.max(0, 100 - Math.max(0, 135 - kneeAngle) * 3 - Math.max(0, kneeAngle - 155) * 2);
        if (kneeAngle !== -1 && kneeAngle < 125) warnings.push("Front foot delayed / collapsed knee");
        if (kneeAngle !== -1 && kneeAngle > 160) warnings.push("Stiff front-foot landing stride");

        const elbowScore = isHandActive ? Math.max(0, 100 - Math.max(0, 90 - elbowAngle) * 2.5) : 0;
        if (elbowAngle < 85) warnings.push("Low bat lift backswing");
        if (!isHandActive) warnings.push("Low bat position (No active swing)");

        const spineScore = Math.max(0, 100 - Math.max(0, spineTilt - 15) * 4);
        if (spineTilt > 15) warnings.push("Balance unstable (Excessive lean)");

        const shoulderScore = Math.max(0, 100 - Math.max(0, shoulderAlignment - 12) * 3);
        if (shoulderAlignment > 15) warnings.push("Open shoulder position too early");

        if (kneeAngle === -1) {
          techniqueScore = balanceScore * 0.25 + elbowScore * 0.35 + spineScore * 0.25 + shoulderScore * 0.15;
          techniqueScore = techniqueScore * 0.55;
        } else {
          techniqueScore = balanceScore * 0.2 + elbowScore * 0.3 + kneeScore * 0.2 + spineScore * 0.2 + shoulderScore * 0.1;
        }

        if (!isHandActive) {
          techniqueScore = techniqueScore * 0.15;
        }
      }

      const now = performance.now();
      let handSpeed = 0;
      let dominantWristSpeed = 0;
      if (lWrist && rWrist) {
        const history = wristHistoryRef.current;
        if (history.length > 0) {
          const prev = history[history.length - 1];
          const dt = (now - prev.time) / 1000;
          if (dt > 0.02 && dt < 0.6) {
            const dl = Math.hypot(lWrist.x - prev.lw.x, lWrist.y - prev.lw.y);
            const dr = Math.hypot(rWrist.x - prev.rw.x, rWrist.y - prev.rw.y);
            const vl = dl / dt;
            const vr = dr / dt;
            dominantWristSpeed = isRight ? vr : vl;
            handSpeed = Math.max(vl, vr);
          }
        }
        history.push({
          time: now,
          lw: { x: lWrist.x, y: lWrist.y },
          rw: { x: rWrist.x, y: rWrist.y },
        });
        if (history.length > 10) history.shift();
      }
      const isActionActive = handSpeed >= 0.40;

      setMetrics({
        elbowAngle: Math.round(elbowAngle),
        kneeAngle: kneeAngle === -1 ? -1 : Math.round(kneeAngle),
        shoulderAlignment: Math.round(shoulderAlignment),
        spineTilt: Math.round(spineTilt),
        headStability: 95,
        balanceScore: Math.round(balanceScore),
        techniqueScore: Math.max(0, Math.min(100, Math.round(techniqueScore))),
        warnings,
        bodyDetected: true,
        handSpeed: Math.round(handSpeed * 100) / 100,
        dominantWristSpeed: Math.round(dominantWristSpeed * 100) / 100,
        isActionActive,
      });
    },
    [analysisType, dominantHand]
  );

  const startAnalysis = useCallback(
    (videoElement: HTMLVideoElement, canvasElement: HTMLCanvasElement, isMirrored = false) => {
      if (!poseLandmarkerRef.current) return;
      if (isRunningRef.current) return;

      isRunningRef.current = true;
      const ctx = canvasElement.getContext("2d");
      if (!ctx) return;

      const onSeeked = () => {
        lastVideoTimeRef.current = -1;
        forceDetectRef.current = true;
      };
      videoElement.addEventListener("seeked", onSeeked);

      const loop = () => {
        if (!isRunningRef.current) return;

        const now = performance.now();
        const hasSource = (videoElement.srcObject !== null || videoElement.src !== "");
        const ready =
          videoElement.readyState >= 2 &&
          videoElement.videoWidth > 0 &&
          videoElement.videoHeight > 0 &&
          hasSource;

        if (ready) {
          if (
            canvasElement.width !== videoElement.videoWidth ||
            canvasElement.height !== videoElement.videoHeight
          ) {
            canvasElement.width = videoElement.videoWidth;
            canvasElement.height = videoElement.videoHeight;
          }

          const isPaused = videoElement.paused;
          const frameChanged = Math.abs(videoElement.currentTime - lastVideoTimeRef.current) > 0.001;
          const throttleOk = now - lastInferenceTimeRef.current >= FPS_INTERVAL;
          const shouldProcess =
            ((frameChanged && (throttleOk || isPaused)) || forceDetectRef.current) &&
            !graphDeadRef.current;

          if (shouldProcess) {
            forceDetectRef.current = false;
            lastVideoTimeRef.current = videoElement.currentTime;
            lastInferenceTimeRef.current = now;

            try {
              const result = poseLandmarkerRef.current!.detectForVideo(
                videoElement,
                now
              );

              ctx.save();
              ctx.clearRect(0, 0, canvasElement.width, canvasElement.height);

              if (result.landmarks && result.landmarks.length > 0) {
                // 1. Evaluate all detected candidate people
                const candidates: CandidatePerson[] = result.landmarks.map((lm, idx) => {
                  const box = computePersonBoundingBox(lm);
                  const prom = computeCandidateProminence(lm, box);
                  let visSum = 0;
                  for (let k = 0; k < lm.length; k++) visSum += (lm[k]?.visibility ?? 1);
                  return {
                    index: idx,
                    id: idx === 0 ? "TARGET A" : `PERSON ${String.fromCharCode(65 + idx)}`,
                    bbox: box,
                    prominence: prom,
                    visibility: visSum / Math.max(1, lm.length),
                    isTarget: false,
                  };
                });
                currentCandidatesRef.current = candidates;

                // 2. Target selection & continuous tracking
                let targetIdx = 0;
                let isAmbiguous = false;

                if (manualTargetIndexRef.current !== null && manualTargetIndexRef.current < candidates.length) {
                  targetIdx = manualTargetIndexRef.current;
                  manualTargetIndexRef.current = null;
                  isTargetLockedRef.current = true;
                  missedFramesRef.current = 0;
                } else if (isTargetLockedRef.current && lockedTargetBboxRef.current) {
                  let bestSim = -1;
                  let bestIdx = 0;
                  for (let i = 0; i < candidates.length; i++) {
                    const sim = computeBboxSimilarity(candidates[i].bbox, lockedTargetBboxRef.current);
                    if (sim > bestSim) {
                      bestSim = sim;
                      bestIdx = i;
                    }
                  }

                  const dist = Math.hypot(
                    candidates[bestIdx].bbox.cx - lockedTargetBboxRef.current.cx,
                    candidates[bestIdx].bbox.cy - lockedTargetBboxRef.current.cy
                  );

                  if (bestSim >= 0.18 || dist < 0.35) {
                    targetIdx = bestIdx;
                    missedFramesRef.current = 0;
                  } else {
                    missedFramesRef.current++;
                    if (missedFramesRef.current < 15) {
                      targetIdx = Math.min(targetIdx, candidates.length - 1);
                    } else {
                      isTargetLockedRef.current = false;
                      let maxProm = -1;
                      for (let i = 0; i < candidates.length; i++) {
                        if (candidates[i].prominence > maxProm) {
                          maxProm = candidates[i].prominence;
                          targetIdx = i;
                        }
                      }
                    }
                  }
                } else {
                  let maxProm = -1;
                  for (let i = 0; i < candidates.length; i++) {
                    if (candidates[i].prominence > maxProm) {
                      maxProm = candidates[i].prominence;
                      targetIdx = i;
                    }
                  }

                  if (candidates.length > 1) {
                    const sorted = [...candidates].sort((a, b) => b.prominence - a.prominence);
                    if (sorted[1].prominence > 0.15 && (sorted[0].prominence / sorted[1].prominence) < 1.3) {
                      isAmbiguous = true;
                    } else {
                      isTargetLockedRef.current = true;
                    }
                  } else {
                    isTargetLockedRef.current = true;
                  }
                }

                candidates[targetIdx].isTarget = true;
                candidates[targetIdx].id = "TARGET A";

                // Temporal Exponential Moving Average (EMA) on target bounding box
                const alpha = 0.35;
                const currBbox = candidates[targetIdx].bbox;
                if (!lockedTargetBboxRef.current) {
                  lockedTargetBboxRef.current = currBbox;
                } else {
                  const prev = lockedTargetBboxRef.current;
                  lockedTargetBboxRef.current = {
                    xMin: prev.xMin * (1 - alpha) + currBbox.xMin * alpha,
                    yMin: prev.yMin * (1 - alpha) + currBbox.yMin * alpha,
                    xMax: prev.xMax * (1 - alpha) + currBbox.xMax * alpha,
                    yMax: prev.yMax * (1 - alpha) + currBbox.yMax * alpha,
                    cx: prev.cx * (1 - alpha) + currBbox.cx * alpha,
                    cy: prev.cy * (1 - alpha) + currBbox.cy * alpha,
                    width: prev.width * (1 - alpha) + currBbox.width * alpha,
                    height: prev.height * (1 - alpha) + currBbox.height * alpha,
                  };
                }

                // 3. Draw Background Candidates (Subtle, non-distracting)
                if (candidates.length > 1) {
                  for (let i = 0; i < candidates.length; i++) {
                    if (i !== targetIdx) {
                      drawCandidateHud(
                        ctx,
                        candidates[i].bbox,
                        canvasElement.width,
                        canvasElement.height,
                        isMirrored,
                        candidates[i].id
                      );
                    }
                  }
                }

                // 4. Draw TARGET A Tactical HUD
                drawTacticalTargetHud(
                  ctx,
                  lockedTargetBboxRef.current,
                  canvasElement.width,
                  canvasElement.height,
                  isMirrored,
                  isTargetLockedRef.current && !isAmbiguous,
                  "TARGET A"
                );

                // 5. Draw Biomechanical Pose Skeleton Exclusively for TARGET A
                const landmark = result.landmarks[targetIdx];
                const getPt = (idx: number) => {
                  const pt = landmark[idx];
                  return pt ? { x: pt.x * canvasElement.width, y: pt.y * canvasElement.height } : null;
                };

                const joints = {
                  lsho: getPt(11),
                  rsho: getPt(12),
                  lelb: getPt(13),
                  relb: getPt(14),
                  lwri: getPt(15),
                  rwri: getPt(16),
                  lhip: getPt(23),
                  rhip: getPt(24),
                  lkne: getPt(25),
                  rkne: getPt(26),
                  lank: getPt(27),
                  rank: getPt(28),
                };

                const bones = [
                  [joints.lsho, joints.rsho],
                  [joints.lsho, joints.lelb],
                  [joints.lelb, joints.lwri],
                  [joints.rsho, joints.relb],
                  [joints.relb, joints.rwri],
                  [joints.lsho, joints.lhip],
                  [joints.rsho, joints.rhip],
                  [joints.lhip, joints.rhip],
                  [joints.lhip, joints.lkne],
                  [joints.lkne, joints.lank],
                  [joints.rhip, joints.rkne],
                  [joints.rkne, joints.rank],
                ];

                // Torso Chest Plate
                if (joints.lsho && joints.rsho && joints.rhip && joints.lhip) {
                  ctx.fillStyle = "rgba(34, 197, 94, 0.08)";
                  ctx.beginPath();
                  ctx.moveTo(joints.lsho.x, joints.lsho.y);
                  ctx.lineTo(joints.rsho.x, joints.rsho.y);
                  ctx.lineTo(joints.rhip.x, joints.rhip.y);
                  ctx.lineTo(joints.lhip.x, joints.lhip.y);
                  ctx.closePath();
                  ctx.fill();

                  ctx.strokeStyle = "rgba(34, 197, 94, 0.25)";
                  ctx.lineWidth = 1.5;
                  ctx.stroke();
                }

                // Volumetric Limb Cylinders
                ctx.lineCap = "round";
                ctx.strokeStyle = "rgba(34, 197, 94, 0.15)";
                ctx.lineWidth = 14;
                for (const [ptA, ptB] of bones) {
                  if (ptA && ptB) {
                    ctx.beginPath();
                    ctx.moveTo(ptA.x, ptA.y);
                    ctx.lineTo(ptB.x, ptB.y);
                    ctx.stroke();
                  }
                }

                // Live English Willow Bat tracking
                if (joints.lwri && joints.rwri && joints.relb) {
                  const midX = (joints.lwri.x + joints.rwri.x) / 2;
                  const midY = (joints.lwri.y + joints.rwri.y) / 2;

                  const armDx = joints.rwri.x - joints.relb.x;
                  const armDy = joints.rwri.y - joints.relb.y;
                  const armLen = Math.hypot(armDx, armDy) || 1;
                  const dx = armDx / armLen;
                  const dy = armDy / armLen;

                  const handleEndX = midX + 15 * dx;
                  const handleEndY = midY + 15 * dy;
                  const bladeEndX = handleEndX + 45 * dx;
                  const bladeEndY = handleEndY + 45 * dy;

                  ctx.strokeStyle = "#1e293b";
                  ctx.lineWidth = 3.5;
                  ctx.beginPath();
                  ctx.moveTo(midX, midY);
                  ctx.lineTo(handleEndX, handleEndY);
                  ctx.stroke();

                  ctx.strokeStyle = "#d97706";
                  ctx.lineWidth = 8;
                  ctx.beginPath();
                  ctx.moveTo(handleEndX, handleEndY);
                  ctx.lineTo(bladeEndX, bladeEndY);
                  ctx.stroke();
                }

                // Core skeleton lines
                ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
                ctx.lineWidth = 2.5;
                for (const [ptA, ptB] of bones) {
                  if (ptA && ptB) {
                    ctx.beginPath();
                    ctx.moveTo(ptA.x, ptA.y);
                    ctx.lineTo(ptB.x, ptB.y);
                    ctx.stroke();
                  }
                }

                // Joint Node circles
                ctx.fillStyle = "#22c55e";
                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = 1.2;
                Object.values(joints).forEach((pt) => {
                  if (pt) {
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, 4.5, 0, 2 * Math.PI);
                    ctx.fill();
                    ctx.stroke();
                  }
                });

                // 6. Provide strictly TARGET A landmarks to biomechanics pipeline
                analyzePose([landmark]);

                // 7. Update trackedAthlete state
                setTrackedAthlete({
                  targetId: "TARGET A",
                  isLocked: isTargetLockedRef.current && !isAmbiguous,
                  isAmbiguous,
                  totalDetectedPersons: candidates.length,
                  activeCandidateIndex: targetIdx,
                  targetBbox: lockedTargetBboxRef.current,
                  candidates,
                  selectCandidate: selectTargetCandidate,
                  selectCandidateAtCoord,
                  resetTargetLock,
                });
              } else {
                missedFramesRef.current++;
                if (missedFramesRef.current > 20) {
                  isTargetLockedRef.current = false;
                  lockedTargetBboxRef.current = null;
                }
                analyzePose([]);
                setTrackedAthlete((prev) => ({
                  ...prev,
                  totalDetectedPersons: 0,
                  targetBbox: null,
                  candidates: [],
                }));
              }

              ctx.restore();
            } catch (e) {
              graphDeadRef.current = true;
              lastVideoTimeRef.current = -1;
              setTimeout(() => {
                graphDeadRef.current = false;
              }, 500);
            }
          }
        }

        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);

      return () => {
        videoElement.removeEventListener("seeked", onSeeked);
      };
    },
    [analyzePose, FPS_INTERVAL, selectTargetCandidate, selectCandidateAtCoord, resetTargetLock]
  );

  const stopAnalysis = useCallback(() => {
    isRunningRef.current = false;
    cancelAnimationFrame(rafRef.current);
  }, []);

  return {
    isModelLoading,
    modelError,
    metrics,
    rawLandmarks,
    trackedAthlete,
    startAnalysis,
    stopAnalysis,
  };
}
