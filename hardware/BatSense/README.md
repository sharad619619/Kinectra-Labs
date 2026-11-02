# KINECTRA BatSense Module

BatSense is KINECTRA's sports hardware module designed to attach securely to the top of a cricket bat handle or athlete's wrist band.

## Directory Contents
- **`firmware/`**: Contains the full production Arduino sketch (`BatSense_V2.ino`) implementing the MPU6050 sampling, SSD1306 OLED rendering, HYT-1203C buzzer driver, and status LEDs.
- **`circuit/`**: Schematics and wiring diagrams for the BatSense module.
- **`wiring/`**: Detailed pinout interconnect tables.
- **`components.md`**: Bill of materials, voltage tolerances, and supplier links.

## Hardware Architectures Supported
1. **BatSense V2 (Self-Contained Training Sensor)**:
   - Features SSD1306 OLED display for immediate on-bat telemetry.
   - Features HYT-1203C active buzzer for auditory coaching feedback without needing a phone screen.
   - 4-color LED status indicator and tactile buttons for session control.
2. **BatSense V1 / Badge (Ultra-Lightweight Wrist Node)**:
   - Features FreeRTOS C++ PlatformIO firmware (`hardware/firmware/`).
   - Streams 200 Hz raw DMP quaternions and accelerometer spikes over 2.4 GHz 802.11 b/g/n WebSockets to the Python sensor fusion backend.
   - Actuates an ERM coin motor for silent haptic alerts.
