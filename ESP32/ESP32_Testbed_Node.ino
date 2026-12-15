/*
 * Remote IoT Testbed Platform - ESP32 Node Firmware (Cloud Edition)
 *
 * Functions:
 * 1. Connects to Wi-Fi (2.4 GHz Laptop / Mobile Hotspot)
 * 2. Registers & sends heartbeats to Next.js Cloud Backend (POST /api/nodes/heartbeat)
 * 3. Reads sensors (DHT11/DHT22 temp & humidity, LDR light) and streams telemetry (POST /api/sensor-data)
 * 4. Checks for OTA firmware updates (GET /api/ota/check-update) and flashes .bin over HTTPS
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <HTTPUpdate.h>
#include <ArduinoJson.h>
#include <DHT.h>
#include <Wire.h>

// =========================================================================
//  1. PARTNER WI-FI HOTSPOT CONFIGURATION (EDIT THESE 2 LINES BEFORE UPLOAD)
// =========================================================================
// IMPORTANT: ESP32 ONLY supports 2.4 GHz Wi-Fi (on iPhone/Android/Laptop
//            hotspot, enable "Maximize Compatibility" / 2.4 GHz band).
const char* WIFI_SSID = "PUT_HOTSPOT_WIFI_NAME_HERE";     // <-- Replace with your Hotspot Name (SSID)
const char* WIFI_PASS = "PUT_HOTSPOT_PASSWORD_HERE";      // <-- Replace with your Hotspot Password

// =========================================================================
//  2. LIVE CLOUD BACKEND URL (VERCEL - DO NOT CHANGE UNLESS REDEPLOYED)
// =========================================================================
const char* SERVER_BASE = "https://iot-based-testbench.vercel.app";

// =========================================================================
//  3. NODE IDENTIFICATION & FIRMWARE VERSION
// =========================================================================
const char* NODE_ID     = "NODE-001";   // Used only if USE_HARDWARE_MAC is false
const char* CURRENT_VER = "1.0.0";      // Must match uploaded firmware version for OTA comparison

// true = auto-identifies each ESP32 by its unique MAC address (recommended)
// false = uses NODE_ID above
const bool USE_HARDWARE_MAC = true;

// Hardware Pin Definitions
#define DHTPIN   4       // DHT sensor connected to GPIO4
#define DHTTYPE  DHT11   // Change to DHT22 if using DHT22
#define LDR_PIN  34      // Analog pin for Light Sensor (ADC1)

DHT dht(DHTPIN, DHTTYPE);

unsigned long lastSensorTime = 0;
const unsigned long SENSOR_INTERVAL = 10000;   // Send telemetry every 10 seconds

unsigned long lastHeartbeatTime = 0;
const unsigned long HEARTBEAT_INTERVAL = 30000; // Send heartbeat every 30 seconds

unsigned long lastOtaCheck = 0;
const unsigned long OTA_INTERVAL = 30000;      // Check for OTA update every 30 seconds

// Helper to get device ID
String getDeviceId() {
  if (USE_HARDWARE_MAC) {
    return WiFi.macAddress();
  }
  return String(NODE_ID);
}

// Helper to connect/reconnect Wi-Fi
void ensureWifiConnected() {
  if (WiFi.status() == WL_CONNECTED) return;

  Serial.print("Connecting to Wi-Fi: ");
  Serial.println(WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 40) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n==============================================");
    Serial.println("[OK] Connected to Wi-Fi!");
    Serial.println("ESP32 IP Address : " + WiFi.localIP().toString());
    Serial.println("ESP32 MAC Address: " + WiFi.macAddress());
    Serial.println("Active Node ID   : " + getDeviceId());
    Serial.println("==============================================\n");
  } else {
    Serial.println("\n[WARN] Wi-Fi connection timed out. Will retry...");
  }
}

// ================= NODE REGISTRATION & HEARTBEAT =================
void sendHeartbeat() {
  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClientSecure client;
  client.setInsecure(); // Skip root CA pinning for Vercel HTTPS

  HTTPClient http;
  String url = String(SERVER_BASE) + "/api/nodes/heartbeat";
  http.begin(client, url);
  http.addHeader("Content-Type", "application/json");

  StaticJsonDocument<256> doc;
  doc["nodeId"]          = getDeviceId();
  doc["batteryLevel"]    = 95;
  doc["ipAddress"]       = WiFi.localIP().toString();
  doc["firmwareVersion"] = CURRENT_VER;

  String requestBody;
  serializeJson(doc, requestBody);

  int httpCode = http.POST(requestBody);
  if (httpCode > 0) {
    Serial.printf("[Heartbeat] Node: %s | HTTP %d\n", getDeviceId().c_str(), httpCode);
  } else {
    Serial.printf("[Heartbeat] Error: %s\n", http.errorToString(httpCode).c_str());
  }
  http.end();
}

// ================= SENSOR TELEMETRY =================
void sendSensorTelemetry() {
  if (WiFi.status() != WL_CONNECTED) return;

  float temp = dht.readTemperature();
  float hum  = dht.readHumidity();
  int lightRaw = analogRead(LDR_PIN);
  int lightVal = map(lightRaw, 0, 4095, 0, 1000);

  // Fallback simulated values if physical sensors are not wired yet
  if (isnan(temp)) temp = 25.5 + (random(-10, 15) / 10.0);
  if (isnan(hum))  hum  = 54.0 + (random(-20, 20) / 10.0);

  WiFiClientSecure client;
  client.setInsecure();

  HTTPClient http;
  String url = String(SERVER_BASE) + "/api/sensor-data";
  http.begin(client, url);
  http.addHeader("Content-Type", "application/json");

  StaticJsonDocument<256> doc;
  doc["nodeId"]      = getDeviceId();
  doc["temperature"] = temp;
  doc["humidity"]    = hum;
  doc["light"]       = lightVal;
  doc["battery"]     = 95;

  String requestBody;
  serializeJson(doc, requestBody);

  int httpCode = http.POST(requestBody);
  if (httpCode > 0) {
    Serial.printf("[Sensor Data] Sent -> Node: %s | Temp: %.1f C | Hum: %.1f%% | Light: %d (HTTP %d)\n",
                  getDeviceId().c_str(), temp, hum, lightVal, httpCode);
  } else {
    Serial.printf("[Sensor Data] Error: %s\n", http.errorToString(httpCode).c_str());
  }
  http.end();
}

// ================= OTA UPDATE CHECK & FLASH =================
void checkAndApplyOTA() {
  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClientSecure client;
  client.setInsecure();

  HTTPClient http;
  String checkUrl = String(SERVER_BASE) + "/api/ota/check-update?version=" + String(CURRENT_VER) + "&nodeId=" + getDeviceId();
  http.begin(client, checkUrl);

  int httpCode = http.GET();
  if (httpCode == HTTP_CODE_OK) {
    String payload = http.getString();
    StaticJsonDocument<512> doc;
    DeserializationError err = deserializeJson(doc, payload);

    if (!err && doc["update"] == true) {
      String newVersion  = doc["version"].as<String>();
      String downloadUrl = doc["url"].as<String>();
      http.end();

      Serial.printf("[OTA] New firmware (%s) found! Downloading from: %s\n", newVersion.c_str(), downloadUrl.c_str());
      Serial.println("[OTA] Flashing firmware Over-The-Air...");

      WiFiClientSecure otaClient;
      otaClient.setInsecure();
      httpUpdate.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
      t_httpUpdate_return ret = httpUpdate.update(otaClient, downloadUrl);

      switch (ret) {
        case HTTP_UPDATE_FAILED:
          Serial.printf("[OTA] Update failed! Error (%d): %s\n",
                        httpUpdate.getLastError(), httpUpdate.getLastErrorString().c_str());
          break;
        case HTTP_UPDATE_NO_UPDATES:
          Serial.println("[OTA] No updates available.");
          break;
        case HTTP_UPDATE_OK:
          Serial.println("[OTA] Update successful! Rebooting node...");
          break;
      }
      return;
    } else {
      Serial.println("[OTA] Firmware is up to date.");
    }
  } else {
    Serial.printf("[OTA] Check failed: HTTP %d\n", httpCode);
  }
  http.end();
}

// ================= SETUP =================
void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n--- Remote IoT Testbed Node Initializing ---");
  Serial.printf("Configured Firmware Version: %s\n", CURRENT_VER);

  dht.begin();
  ensureWifiConnected();

  // Register node immediately on boot
  sendHeartbeat();
}

// ================= MAIN LOOP =================
void loop() {
  ensureWifiConnected();

  unsigned long now = millis();

  if (now - lastSensorTime >= SENSOR_INTERVAL) {
    lastSensorTime = now;
    sendSensorTelemetry();
  }

  if (now - lastHeartbeatTime >= HEARTBEAT_INTERVAL) {
    lastHeartbeatTime = now;
    sendHeartbeat();
  }

  if (now - lastOtaCheck >= OTA_INTERVAL) {
    lastOtaCheck = now;
    checkAndApplyOTA();
  }

  delay(10);
}
