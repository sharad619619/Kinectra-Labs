# BatSense V2 — Cricket Bat Motion Sensor & Audio-Visual Telemetry Firmware

## Hardware Specifications
- **Microcontroller**: ESP32-WROOM-32D (Dual-Core Tensilica Xtensa 32-bit LX6 @ 240 MHz)
- **IMU**: InvenSense MPU-6050 6-Axis MotionTracking (Accelerometer ±2g / Gyroscope ±250°/s)
- **Display**: 0.96" SSD1306 Monochrome I2C OLED (128x64 resolution, Address 0x3C)
- **Audio Actuator**: HYT-1203C Active Buzzer driven by 2N2222 NPN Transistor
- **Visual Indicators**: 4x Status LEDs (Green, Blue, Red, Yellow)
- **Tactile Inputs**: 2x Debounced Pushbuttons (Start/Stop, Shot Selection)

## Pinout Mapping
| Peripheral / Signal | ESP32 GPIO | Description |
| :--- | :--- | :--- |
| **I2C SDA** | `GPIO 21` | Data line for MPU-6050 & SSD1306 OLED |
| **I2C SCL** | `GPIO 22` | Clock line for MPU-6050 & SSD1306 OLED |
| **Buzzer Driver** | `GPIO 23` | Drives 2N2222 base through 1kΩ resistor |
| **LED Green** | `GPIO 25` | Indicates active recording state |
| **LED Blue** | `GPIO 26` | Indicates session complete |
| **LED Red** | `GPIO 27` | Indicates error / MPU bus stall |
| **LED Yellow** | `GPIO 32` | Indicates device ready |
| **Start/Stop Button** | `GPIO 18` | Active-low debounced tactile switch |
| **Activity Button** | `GPIO 19` | Shot category selector |

## Cricket Shot Activities
BatSense V2 classifies swings into 5 primary cricket batting stroke types:
1. `GENERAL` (Unclassified swing / baseline calibration)
2. `DRIVE` (Front-foot or back-foot vertical bat drive)
3. `PULL` (Horizontal bat cross-wicket pull shot)
4. `CUT` (Back-foot square-of-the-wicket cut)
5. `DEFENSIVE` (Forward / back defensive block)

## Algorithmic Pipeline
- **Sampling Frequency**: ~50 Hz loop execution for sensor reads.
- **Dynamic Acceleration Calculation**: $|a| = \sqrt{a_x^2 + a_y^2 + a_z^2} - 1.0\text{ g}$.
- **Swing Hysteresis Thresholds**:
  - Trigger: Gyro magnitude $> 45.0^\circ/\text{s}$.
  - Re-arm: Gyro magnitude $< 25.0^\circ/\text{s}$.
  - Cooldown: $350\text{ ms}$ minimum between swing detections.
- **Audio Signaling**: Non-blocking pattern arrays modulate the active buzzer to play rhythm-based acoustic cues without stalling the sensor loop.

## How to Flash via Arduino IDE
1. Open the Arduino IDE (v2.x recommended).
2. Install the **esp32 by Espressif Systems** board package (`Tools -> Board -> Boards Manager`).
3. Select **ESP32 Dev Module**.
4. Install required libraries:
   - `Adafruit SSD1306`
   - `Adafruit GFX Library`
5. Open `BatSense.ino`.
6. Select the correct COM port and click **Upload**.
