/*
  =============================================================================
  KINECTRA LABS — HYT-1203C ACTIVE BUZZER HARDWARE TEST SKETCH
  =============================================================================
  Target MCU: ESP32-WROOM-32D / ESP32 DevKit V1
  Component:  HYT-1203C Active Buzzer driven via 2N2222 NPN Transistor
  Pinout:
    - ESP32 GPIO 23 -> 1kΩ Resistor -> 2N2222 Base
    - 2N2222 Collector -> HYT-1203C Negative (-) Lead
    - HYT-1203C Positive (+) Lead -> +3.3V or +5V VCC
    - 2N2222 Emitter -> GND
    - Flyback Diode (1N4148 / 1N4001) across Buzzer (+ to cathode, - to anode)
  
  Description:
    Tests non-blocking rhythmic pulse generation for audio coaching cues:
    1. Short selection beep (90 ms)
    2. Double start recording beep (90 ms on, 90 ms off, 90 ms on)
    3. Three-pulse session completion melody
    4. Rapid illegal extension / warning alarm pulses
  =============================================================================
*/

#include <Arduino.h>

const int BUZZER_PIN = 23;

// Pattern timings in milliseconds: alternate [ON, OFF, ON, OFF...]
const uint16_t PATTERN_SELECTION[]   = { 90, 1 };
const uint16_t PATTERN_RECORD_START[] = { 90, 90, 90, 1 };
const uint16_t PATTERN_COMPLETE[]    = { 90, 90, 90, 250, 90, 90, 90, 90, 90, 1 };
const uint16_t PATTERN_WARNING[]     = { 50, 50, 50, 50, 50, 50, 50, 1 };

const uint16_t* currentPattern = nullptr;
uint8_t patternLength = 0;
uint8_t patternIndex = 0;
unsigned long nextStepTime = 0;
bool isBuzzerPlaying = false;

void stopBuzzer() {
  digitalWrite(BUZZER_PIN, LOW);
  isBuzzerPlaying = false;
  currentPattern = nullptr;
}

void playPattern(const uint16_t* pattern, uint8_t length) {
  stopBuzzer();
  if (!pattern || length == 0) return;

  currentPattern = pattern;
  patternLength = length;
  patternIndex = 0;
  isBuzzerPlaying = true;

  digitalWrite(BUZZER_PIN, HIGH);
  nextStepTime = millis() + currentPattern[0];
}

void updateBuzzer() {
  if (!isBuzzerPlaying || !currentPattern) return;
  if ((long)(millis() - nextStepTime) < 0) return;

  patternIndex++;
  if (patternIndex >= patternLength) {
    stopBuzzer();
    return;
  }

  // Even index = ON, Odd index = OFF
  digitalWrite(BUZZER_PIN, (patternIndex % 2 == 0) ? HIGH : LOW);
  nextStepTime = millis() + currentPattern[patternIndex];
}

void setup() {
  Serial.begin(115200);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);

  Serial.println("\n--- KINECTRA HYT-1203C Buzzer Test Initialized ---");
  Serial.println("Testing Buzzer Patterns sequentially...");

  delay(500);
  Serial.println("Pattern 1: Shot Selection Beep");
  playPattern(PATTERN_SELECTION, sizeof(PATTERN_SELECTION) / sizeof(PATTERN_SELECTION[0]));
}

unsigned long lastTestRun = 0;
int testStage = 1;

void loop() {
  updateBuzzer();

  // Cycle through patterns every 3 seconds
  if (millis() - lastTestRun > 3000) {
    lastTestRun = millis();
    testStage++;
    if (testStage > 4) testStage = 1;

    switch (testStage) {
      case 1:
        Serial.println(">> Playing Shot Selection Beep...");
        playPattern(PATTERN_SELECTION, sizeof(PATTERN_SELECTION) / sizeof(PATTERN_SELECTION[0]));
        break;
      case 2:
        Serial.println(">> Playing Session Start Beep...");
        playPattern(PATTERN_RECORD_START, sizeof(PATTERN_RECORD_START) / sizeof(PATTERN_RECORD_START[0]));
        break;
      case 3:
        Serial.println(">> Playing Session Complete Melody...");
        playPattern(PATTERN_COMPLETE, sizeof(PATTERN_COMPLETE) / sizeof(PATTERN_COMPLETE[0]));
        break;
      case 4:
        Serial.println(">> Playing Biomechanical Deviation Warning...");
        playPattern(PATTERN_WARNING, sizeof(PATTERN_WARNING) / sizeof(PATTERN_WARNING[0]));
        break;
    }
  }
}
