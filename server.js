/**
 * server.js
 *
 * Minimal Express server for the Awaaz Suraksha prototype.
 *
 * Deliberately has NO required API keys: speech-to-text happens in the
 * browser (Web Speech API), and hazard extraction is a local rule-based
 * module (src/hazardExtractor.js). This keeps the build requirement
 * "must start and show its main screen without any secret keys" satisfied
 * out of the box. An optional LLM-backed extractor can be wired in later
 * behind the LLM_API_KEY env var — see the /api/config endpoint below,
 * which reports whether that key is set without ever exposing its value.
 */

const express = require("express");
const path = require("path");
const { extractHazard } = require("./src/hazardExtractor");
const { addReport, listReports, recurringZones } = require("./src/store");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Lets the frontend know, without ever sending the key itself, whether an
// optional enhanced (LLM-backed) extraction mode is available.
app.get("/api/config", (req, res) => {
  res.json({
    llmConfigured: Boolean(process.env.LLM_API_KEY),
    appName: "Awaaz Suraksha",
  });
});

// Worker submits a raw transcript from the browser's speech recognizer.
app.post("/api/reports", (req, res) => {
  const { transcript, zoneFollowUp } = req.body || {};

  if (typeof transcript !== "string") {
    return res.status(400).json({ error: "transcript (string) is required" });
  }

  const combinedTranscript = zoneFollowUp
    ? `${transcript} ${zoneFollowUp}`
    : transcript;

  const extracted = extractHazard(combinedTranscript);
  const report = addReport(extracted);

  res.status(201).json({ report, needsZoneFollowUp: extracted.needsZoneFollowUp });
});

// Safety officer dashboard reads the live feed.
app.get("/api/reports", (req, res) => {
  res.json({ reports: listReports() });
});

// Weekly-style recurring hazard summary (computed live over current session
// data for the prototype; a real deployment would window this by date).
app.get("/api/patterns", (req, res) => {
  res.json({ recurringZones: recurringZones(5) });
});

app.get("/health", (req, res) => res.json({ status: "ok" }));

app.listen(PORT, () => {
  console.log(`Awaaz Suraksha listening on port ${PORT}`);
});
