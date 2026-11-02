# KINECTRA LABS — Biomechanical Scoring Methodology

This document details the mathematical derivation, normalization curves, sensory thresholds, and algorithmic implementations for KINECTRA's Technique Scoring Framework.

---

## 1. Overall Scoring Formula

The overall performance score $S_{\text{overall}} \in [0, 100]$ combines four cardinal biomechanical domains:

$$S_{\text{overall}} = 0.30 \cdot S_{\text{posture}} + 0.25 \cdot S_{\text{alignment}} + 0.25 \cdot S_{\text{stability}} + 0.20 \cdot S_{\text{efficiency}}$$

Where:
- $S_{\text{posture}}$: Upper body geometry, arm extension legal boundaries, and spinal alignment.
- $S_{\text{alignment}}$: Rotational planar deviation of shoulder and hip axes relative to target intent.
- $S_{\text{stability}}$: Lower kinetic chain stability, front knee brace rigidity, and center-of-gravity displacement.
- $S_{\text{efficiency}}$: Kinetic whip velocity, bat tip acceleration, and angular rate of energy transfer.

---

## 2. Component Derivations & Normalization Curves

### A. Posture Score ($S_{\text{posture}}$) — Weight: 30%
$$S_{\text{posture}} = 0.60 \cdot f_e(\theta_{\text{elbow}}) + 0.40 \cdot f_s(\theta_{\text{spine}})$$

#### 1. Elbow Extension Function $f_e(\theta_{\text{elbow}})$:
Inner 3D joint angle calculated across Shoulder ($P_{12}$), Elbow ($P_{14}$), and Wrist ($P_{16}$):
$$\theta_{\text{elbow}} = \arccos\left(\frac{\vec{SE} \cdot \vec{EW}}{\|\vec{SE}\| \|\vec{EW}\|}\right)$$
* **Optimal Range ($165^\circ \le \theta \le 180^\circ$)**: $f_e = 100$
* **Marginal Range ($150^\circ \le \theta < 165^\circ$)**: $f_e = 100 - 4 \cdot (165 - \theta)$
* **Illegal Boundary / Flagged Flexion ($\theta < 150^\circ$)**: $f_e = \max(20, \; 40 - 2 \cdot (150 - \theta))$

#### 2. Lateral Spine Tilt Function $f_s(\theta_{\text{spine}})$:
Angle between torso midpoint axis (midpoint of shoulders to midpoint of hips) and vertical gravity vector:
* **Optimal Range ($8^\circ \le \theta \le 22^\circ$)**: $f_s = 100$
* **Mild Deviation ($22^\circ < \theta \le 26^\circ$)**: $f_s = 100 - 5 \cdot (\theta - 22)$
* **Severe Shear Risk ($\theta > 26^\circ$)**: $f_s = \max(10, \; 80 - 6 \cdot (\theta - 26))$

---

### B. Alignment Score ($S_{\text{alignment}}$) — Weight: 25%
Measures rotational tracking error of the shoulder axis vector relative to the target delivery corridor in the horizontal plane:
$$\Delta\theta_{\text{shoulder}} = |\theta_{\text{shoulder\_axis}} - \theta_{\text{target}}|$$
* **Corridor ($\Delta\theta \le 12^\circ$)**: $S_{\text{alignment}} = 100$
* **Moderate Drift ($12^\circ < \Delta\theta \le 20^\circ$)**: $S_{\text{alignment}} = 100 - 2.5 \cdot (\Delta\theta - 12)$
* **Severe Drift ($\Delta\theta > 20^\circ$)**: $S_{\text{alignment}} = \max(30, \; 80 - 4 \cdot (\Delta\theta - 20))$

---

### C. Stability Score ($S_{\text{stability}}$) — Weight: 25%
Measures front-leg landing brace rigidity across Hip ($P_{24}$), Knee ($P_{26}$), and Ankle ($P_{28}$):
$$\theta_{\text{knee}} = \arccos\left(\frac{\vec{HK} \cdot \vec{KA}}{\|\vec{HK}\| \|\vec{KA}\|}\right)$$
* **Braced Rigid Lever ($\theta_{\text{knee}} \ge 148^\circ$)**: $S_{\text{stability}} = 100$
* **Partial Flexion ($135^\circ \le \theta_{\text{knee}} < 148^\circ$)**: $S_{\text{stability}} = 100 - 2.3 \cdot (148 - \theta_{\text{knee}})$
* **Collapsed Knee ($\theta_{\text{knee}} < 135^\circ$)**: $S_{\text{stability}} = \max(25, \; 70 - 3.5 \cdot (135 - \theta_{\text{knee}}))$

---

### D. Efficiency Score ($S_{\text{efficiency}}$) — Weight: 20%
Measures the velocity whip of the wrist at the release/impact apex:
$$S_{\text{efficiency}} = \min\left(100, \; \frac{v_{\text{wrist}}}{1.80} \cdot 100\right)$$
Where $v_{\text{wrist}}$ is the normalized linear wrist speed in meters per second ($m/s$).

When BatSense IMU telemetry is streaming, the optical velocity is fused with high-frequency gyroscope angular rate $\omega_{\text{bat}}$ ($^\circ/\text{s}$):
$$S_{\text{efficiency, fused}} = 0.50 \cdot S_{\text{efficiency, optical}} + 0.50 \cdot \min\left(100, \; \frac{\omega_{\text{bat}}}{1200} \cdot 100\right)$$

---

## 3. Feedback Tiers & Actionable Prescriptions

| Score Range | Classification | System Status | Prescribed Action |
| :--- | :--- | :--- | :--- |
| **$90\text{--}100$** | **Optimal Mastery** | Optimal mechanics detected | Maintain technique and focus on repetition consistency. |
| **$75\text{--}89$** | **Proficient Form** | Minor kinematic drift | Targeted drill to reinforce front-leg lockout or spine posture. |
| **$60\text{--}74$** | **Developing** | Kinetic energy leak | Immediate auditory cue; reduce bowling run-up / stroke speed. |
| **$< 60$** | **Compromised** | Technique flaw / overload risk | Immediate session pause; mandatory review of video playback. |

---

## 4. Medical & Diagnostic Non-Claim Disclaimer

> [!CAUTION]
> **Important Legal & Medical Notice**:  
> The KINECTRA technique scoring engine is an athletic coaching aid developed exclusively for movement analysis, skill development, and biomechanical feedback.  
> - It does **not** diagnose medical conditions, musculoskeletal disorders, or acute injuries.  
> - It does **not** provide clinical orthopedic assessment or medical clearance for sports participation.  
> - Any references to "lumbar risk" or "kinetic strain" reflect theoretical biomechanical loading patterns cited in sports engineering literature, not an individual clinical prognosis.
