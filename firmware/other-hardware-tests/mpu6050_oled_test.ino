/*
  =============================================================================
  KINECTRA LABS — I2C BUS SCANNER & MPU6050 + SSD1306 OLED TEST SKETCH
  =============================================================================
  Target MCU: ESP32-WROOM-32D / ESP32 DevKit V1
  I2C Bus:
    - SDA: GPIO 21
    - SCL: GPIO 22
  Peripherals:
    - MPU-6050 6-DOF IMU (Address 0x68)
    - SSD1306 0.96" Monochrome I2C OLED (Address 0x3C, 128x64 resolution)
  
  Required Arduino Libraries:
    - Wire
    - Adafruit GFX Library
    - Adafruit SSD1306
  =============================================================================
*/

#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <math.h>

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET -1
#define OLED_ADDRESS 0x3C
#define MPU_ADDRESS  0x68

Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);

bool mpuDetected = false;
bool oledDetected = false;

// MPU-6050 Registers
const uint8_t REG_PWR_MGMT_1   = 0x6B;
const uint8_t REG_ACCEL_XOUT_H = 0x3B;

bool writeMPU(uint8_t reg, uint8_t val) {
  Wire.beginTransmission(MPU_ADDRESS);
  Wire.write(reg);
  Wire.write(val);
  return (Wire.endTransmission() == 0);
}

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22); // SDA = 21, SCL = 22
  delay(100);

  Serial.println("\n--- KINECTRA I2C Hardware Scanner ---");

  // Check OLED
  if (display.begin(SSD1306_SWITCHCAPVCC, OLED_ADDRESS)) {
    oledDetected = true;
    display.clearDisplay();
    display.setTextColor(SSD1306_WHITE);
    display.setTextSize(1);
    display.setCursor(0, 0);
    display.println("KINECTRA LABS");
    display.println("I2C Scanner Active");
    display.display();
    Serial.println("✓ SSD1306 OLED found at 0x3C");
  } else {
    Serial.println("✗ SSD1306 OLED not found at 0x3C");
  }

  // Wake up MPU-6050 from sleep
  if (writeMPU(REG_PWR_MGMT_1, 0x00)) {
    mpuDetected = true;
    Serial.println("✓ MPU-6050 found at 0x68 and awakened.");
  } else {
    Serial.println("✗ MPU-6050 failed to respond at 0x68.");
  }
}

void loop() {
  if (!mpuDetected) {
    Serial.println("Retrying MPU-6050 connection...");
    mpuDetected = writeMPU(REG_PWR_MGMT_1, 0x00);
    delay(1000);
    return;
  }

  // Read 14 bytes from MPU: Accel X, Y, Z, Temp, Gyro X, Y, Z
  Wire.beginTransmission(MPU_ADDRESS);
  Wire.write(REG_ACCEL_XOUT_H);
  Wire.endTransmission(false);
  Wire.requestFrom((uint8_t)MPU_ADDRESS, (uint8_t)14, (bool)true);

  if (Wire.available() >= 14) {
    int16_t rawAx = (Wire.read() << 8) | Wire.read();
    int16_t rawAy = (Wire.read() << 8) | Wire.read();
    int16_t rawAz = (Wire.read() << 8) | Wire.read();
    int16_t rawTemp = (Wire.read() << 8) | Wire.read();
    int16_t rawGx = (Wire.read() << 8) | Wire.read();
    int16_t rawGy = (Wire.read() << 8) | Wire.read();
    int16_t rawGz = (Wire.read() << 8) | Wire.read();

    float ax = rawAx / 16384.0;
    float ay = rawAy / 16384.0;
    float az = rawAz / 16384.0;
    float gx = rawGx / 131.0;
    float gy = rawGy / 131.0;
    float gz = rawGz / 131.0;

    float dynamicG = sqrt(ax * ax + ay * ay + az * az) - 1.0;

    // Serial Stream
    Serial.printf("Accel (g): X=%0.2f Y=%0.2f Z=%0.2f | Gyro (deg/s): X=%0.1f Y=%0.1f Z=%0.1f\n",
                  ax, ay, az, gx, gy, gz);

    // OLED Render
    if (oledDetected) {
      display.clearDisplay();
      display.setCursor(0, 0);
      display.setTextSize(1);
      display.println("KINECTRA IMU TEST");
      display.drawLine(0, 9, 127, 9, SSD1306_WHITE);

      display.setCursor(0, 14);
      display.printf("Ax: %0.2f  Gx: %0.0f\n", ax, gx);
      display.printf("Ay: %0.2f  Gy: %0.0f\n", ay, gy);
      display.printf("Az: %0.2f  Gz: %0.0f\n", az, gz);
      display.printf("Dynamic G: %0.2f g\n", dynamicG);
      display.printf("Status: SENSING OK\n");

      display.display();
    }
  }

  delay(100);
}
