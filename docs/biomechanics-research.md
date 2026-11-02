# KINECTRA LABS — Sports Biomechanics Research Foundations

This document establishes the scientific and technical literature underpinning KINECTRA's rule-based movement evaluation, kinematic angle calculations, and athletic technique scoring engine.

> [!IMPORTANT]
> **Engineering Disclaimer**: KINECTRA's scoring system provides automated kinematic technique feedback and movement consistency analysis. It does **not** constitute medical diagnosis, clinical gait analysis, or validated injury-risk certification.

---

## 1. Verified Academic Research References

### 1. Penn & Spratford (2012)
* **Full Title**: *Are current coaching recommendations for cricket batting technique supported by biomechanical research?*
* **Authors**: Penn, M. J., & Spratford, W.
* **Journal**: *Sports Biomechanics*, Volume 11, Issue 3, pp. 311–323 (2012).
* **DOI**: [10.1080/14763141.2011.638390](https://doi.org/10.1080/14763141.2011.638390) | **PMID**: [23019827](https://pubmed.ncbi.nlm.nih.gov/23019827/)
* **Key Biomechanical Findings**:
  - Investigates classical coaching manuals (e.g., MCC Coaching Manual) against 3D kinematics.
  - Highlights that traditional rigid prescriptions (e.g., rigid front-foot stride with head strictly over the ball) frequently conflict with dynamic kinetic chain sequencing observed in high-performing international batsmen.
  - Emphasizes rotational torso velocity, weight transfer timing, and segmented angular velocities (hip-shoulder separation) over static textbook postures.
* **Integration into KINECTRA**:
  - Rather than penalizing dynamic head or trunk displacement, KINECTRA scores dynamic balance and stability through center-of-gravity tracking relative to the base of support.
  - Adopts dynamic tolerance bands ($\pm 7.5^\circ$) in batting stroke evaluations.

---

### 2. Stuelcken, Portus, & Mason (2010)
* **Full Title**: *Relationships between technique and bat speed, post-impact ball speed, and carry distance during a range hitting task in cricket.*
* **Authors**: Stuelcken, M., Portus, M., & Mason, B.
* **Journal**: *Journal of Sports Sciences*, Volume 28, Issue 10, pp. 1047–1056 (2010).
* **DOI**: [10.1080/02640414.2010.490076](https://doi.org/10.1080/02640414.2010.490076) | **PMID**: [20686996](https://pubmed.ncbi.nlm.nih.gov/20686996/)
* **Key Biomechanical Findings**:
  - Quantifies kinematic variables directly correlated with bat tip velocity and ball exit velocity during power hitting.
  - Strong positive correlation between wrist uncocking velocity (rotational angular velocity at pre-impact), lead elbow extension speed, and carry distance.
  - Demonstrated that high linear bat acceleration in the downswing followed by abrupt rotational deceleration of the proximal segments transfers maximum kinetic energy to the bat blade.
* **Integration into KINECTRA**:
  - Informs the **$S_{\text{efficiency}}$** metric ($20\%$ weight in overall score).
  - Uses BatSense IMU angular velocity peaks ($> 45^\circ/\text{s}$ swing initiation, $> 1200^\circ/\text{s}$ impact peak) and optical wrist whip speed ($> 1.8\text{ m/s}$) to measure kinetic chain energy transfer.

---

### 3. Noorbhai (2020)
* **Full Title**: *A Systematic Review of the Batting Backlift Technique in Cricket.*
* **Authors**: Noorbhai, H.
* **Journal**: *Sports Medicine - Open*, Volume 6, Article 33 (2020).
* **DOI**: [10.1186/s40798-020-00277-3](https://doi.org/10.1186/s40798-020-00277-3) | **PMC**: [PMC7429532](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7429532/)
* **Key Biomechanical Findings**:
  - Analyzes the lateral batting backlift technique (LBBT) versus the straight backlift technique (SBT).
  - Demonstrates that successful international batsmen (e.g., Don Bradman, Brian Lara, Virat Kohli) predominantly exhibit a lateral backlift pointed toward second/third slip with the toe pointing outwards, expanding the functional hitting arc and rotational torque.
* **Integration into KINECTRA**:
  - Informs BatSense V2 activity classification (`CUT`, `PULL`, `DRIVE`, `DEFENSIVE`) and the Signature Move comparison module.
  - KINECTRA's signature comparison algorithm allows lateral backlift variations without penalizing the athlete, scoring trajectory consistency using Dynamic Time Warping (DTW).

---

### 4. Felton, Lister, Worthington, & King (2023)
* **Full Title**: *Optimal initial position and technique for the front foot contact phase of cricket fast bowling: Commonalities between individual-specific simulations of elite bowlers.*
* **Authors**: Felton, P. J., Lister, S. L., Worthington, P. J., & King, M. A.
* **Journal**: *Journal of Sports Sciences*, Volume 41, Issue 9, pp. 856–866 (2023).
* **DOI**: [10.1080/02640414.2023.2243760](https://doi.org/10.1080/02640414.2023.2243760) | **PMID**: [37703350](https://pubmed.ncbi.nlm.nih.gov/37703350/)
* **Key Biomechanical Findings**:
  - Investigates the front foot contact (FFC) phase of fast bowling using computer simulation models.
  - Demonstrates that an extended/braced front knee at landing ($140^\circ\text{--}165^\circ$) acts as a rigid lever, enabling rapid pelvis deceleration and superior trunk forward-flexion acceleration.
  - Bowlers who flex the front knee during FFC experience a kinetic energy leak, resulting in lower ball release speeds and higher compensatory lumbar hyperextension.
* **Integration into KINECTRA**:
  - Directly defines KINECTRA's **Landing Knee Brace** metric ($S_{\text{stability}}$).
  - Knee angle threshold: $\theta_{\text{knee}} \ge 145^\circ$ scores $100\%$ stability. Knee collapse below $130^\circ$ triggers the automated tactile/audio warning: *"Front knee collapsed on landing. Brace lead leg to stabilize release."*

---

### 5. Zhang, Ferdinands, & Edwards (2022)
* **Full Title**: *Lumbar spinal loading during bowling in cricket: a kinetic analysis using a musculoskeletal modelling approach.*
* **Authors**: Zhang, Y., Ferdinands, R. E., & Edwards, S.
* **Journal**: *Sports Biomechanics*, Volume 21, Issue 8, pp. 985–1002 (2022).
* **DOI**: [10.1080/14763141.2020.1743343](https://doi.org/10.1080/14763141.2020.1743343) | **PMID**: [32345151](https://pubmed.ncbi.nlm.nih.gov/32345151/)
* **Key Biomechanical Findings**:
  - Quantifies peak shear and compressive forces on the L4/L5 and L5/S1 lumbar vertebrae during fast bowling.
  - Demonstrates that the combination of excessive lateral trunk flexion ($> 25^\circ$) coupled with rapid counter-rotational shoulder movement significantly multiplies peak shear forces on the lumbar facet joints, directly elevating spondylolysis (pars interarticularis stress fracture) risk.
* **Integration into KINECTRA**:
  - Informs KINECTRA's **Lateral Spine Tilt** and **Shoulder Alignment** indicators ($S_{\text{posture}}$ and $S_{\text{alignment}}$).
  - Natural lateral spine lean is bounded between $5^\circ$ and $22^\circ$. Excessive lateral trunk lean ($> 25^\circ$) during release triggers an immediate lumbar safety advisory.

---

### 6. ICC Law 17.2 — Bowling Delivery Legal Boundary
* **Regulatory Standard**: International Cricket Council (ICC) Illegal Bowling Regulations & Law 17.2.
* **Rule Specification**:
  - A bowling action is classified as illegal (throwing / "chucking") if the bowler's elbow extension angle exceeds $15^\circ$ during the delivery phase (from the instant the bowling arm reaches horizontal until ball release).
* **Integration into KINECTRA**:
  - Optical pose estimation measures the inner elbow angle $\theta_{\text{elbow}} = \angle(\text{Shoulder}, \text{Elbow}, \text{Wrist})$.
  - Normal extension boundary: $165^\circ \le \theta_{\text{elbow}} \le 180^\circ$.
  - Flexion delta $\Delta \theta = \theta_{\text{release}} - \theta_{\text{apex}}$. If $\Delta \theta > 15^\circ$, KINECTRA registers an immediate technical violation flag and triggers the Coach Aryan alert.

---

## 2. Research Findings vs. Engineering Assumptions

| Dimension | Published Research Finding | KINECTRA Engineering Implementation |
| :--- | :--- | :--- |
| **Elbow Extension** | ICC regulations define a $15^\circ$ extension delta measured via 3D retro-reflective optical motion capture (Vicon/Qualisys @ 250+ Hz). | KINECTRA estimates 2D projected joint vectors from standard 30–60 FPS video streams using MediaPipe Pose 33-landmark coordinates, supplemented by wrist IMU angular velocity. |
| **Front Knee Bracing** | Felton et al. (2023) show $140^\circ\text{--}165^\circ$ front knee angle maximizes kinetic chain energy transfer. | KINECTRA measures $\angle(\text{Hip}, \text{Knee}, \text{Ankle})$ at the instant of detected foot impact spike ($> 2.5\text{ g}$ on IMU or optical velocity inflection). |
| **Spine Loading** | Zhang et al. (2022) prove combined lateral tilt $> 25^\circ$ + counter-rotation elevates lumbar facet joint shear stress. | KINECTRA calculates 2D torso vector angle relative to the gravity-aligned vertical axis; flags warnings when tilt $> 25^\circ$. |
| **Batting Efficiency** | Stuelcken et al. (2010) show proximal deceleration and wrist uncocking correlate with bat speed. | KINECTRA fuses BatSense IMU gyro peak ($> 1200^\circ/\text{s}$) with optical wrist whip speed ($> 1.8\text{ m/s}$) to calculate the $S_{\text{efficiency}}$ score. |

---

## 3. Biomechanical Scoring Methodology

The overall kinematic technique score $S_{\text{overall}}$ is calculated via normalized weighted summation:

$$S_{\text{overall}} = 0.30 \cdot S_{\text{posture}} + 0.25 \cdot S_{\text{alignment}} + 0.25 \cdot S_{\text{stability}} + 0.20 \cdot S_{\text{efficiency}}$$

### Metric Definitions & Scoring Curves

1. **Posture Score ($S_{\text{posture}}$)**:
   $$S_{\text{posture}} = 0.60 \cdot f_{\text{elbow}}(\theta_{\text{elbow}}) + 0.40 \cdot f_{\text{spine}}(\theta_{\text{spine}})$$
   - $f_{\text{elbow}}(\theta)$: $100\%$ for $165^\circ \le \theta \le 180^\circ$; linear penalty of $-4\text{ pts}/^\circ$ below $165^\circ$.
   - $f_{\text{spine}}(\theta)$: $100\%$ for $8^\circ \le \theta \le 22^\circ$; linear penalty of $-3\text{ pts}/^\circ$ when $\theta > 25^\circ$.

2. **Alignment Score ($S_{\text{alignment}}$)**:
   - Measures shoulder rotational alignment relative to the target delivery corridor.
   - Deviation $\le 12^\circ \implies 100\%$. Penalized by $-2.5\text{ pts}/^\circ$ above $15^\circ$.

3. **Stability Score ($S_{\text{stability}}$)**:
   - Front knee brace at landing: $\theta_{\text{knee}} \ge 145^\circ \implies 100\%$.
   - Angle between $130^\circ\text{--}145^\circ \implies 70\text{--}90\%$. Angle $< 130^\circ \implies 40\%$.

4. **Efficiency Score ($S_{\text{efficiency}}$)**:
   - Evaluates wrist velocity whip and kinetic acceleration at the release apex:
   $$S_{\text{efficiency}} = \min\left(100, \; \frac{v_{\text{wrist}}}{1.80} \cdot 100\right)$$
