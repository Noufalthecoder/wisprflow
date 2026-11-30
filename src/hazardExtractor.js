/**
 * hazardExtractor.js
 *
 * Lightweight, dependency-free extraction of structured hazard data from a
 * raw transcript. This is a rule-based stand-in for the NLP/LLM extraction
 * layer described in the pitch — it keeps the prototype runnable with no
 * API keys while still demonstrating the end-to-end voice-report pipeline.
 *
 * In the full version this module would be replaced (or backed) by a
 * language model call, but the interface below (extractHazard) is written
 * so that swap requires no change anywhere else in the app.
 */

// Keyword -> hazard type, in rough order of severity so the first match
// found in a transcript wins when multiple hazard words are present.
const HAZARD_KEYWORDS = [
  { type: "fire", severity: "red", words: ["aag", "fire", "spark", "short circuit", "jal raha"] },
  { type: "structural", severity: "red", words: ["crack", "dhasak", "collapse", "gir", "toot"] },
  { type: "electrical", severity: "red", words: ["current", "bijli", "wire", "shock"] },
  { type: "leak", severity: "amber", words: ["leak", "risaav", "chhed", "paani", "oil", "tel"] },
  { type: "machinery", severity: "amber", words: ["machine", "crane", "motor", "awaaz ajeeb", "jam"] },
  { type: "fall-hazard", severity: "amber", words: ["guardrail", "railing", "khula gaddha", "pit", "slip", "fisal"] },
  { type: "ppe-missing", severity: "green", words: ["helmet", "glove", "dastane", "belt nahi"] },
  { type: "other", severity: "amber", words: [] },
];

// Zone words we try to pick out of the sentence. In the real product this
// would be matched against the specific site's zone map, spoken or
// auto-detected from a badge/beacon; here it is a small illustrative list.
const ZONE_HINTS = [
  "crane bay",
  "gate 1",
  "gate 2",
  "gate 3",
  "scaffolding",
  "basement",
  "loading dock",
  "boiler room",
  "zone a",
  "zone b",
  "zone c",
];

function normalize(text) {
  return text.toLowerCase().trim();
}

function detectHazard(normalizedText) {
  for (const entry of HAZARD_KEYWORDS) {
    if (entry.words.some((w) => normalizedText.includes(w))) {
      return { type: entry.type, severity: entry.severity };
    }
  }
  return { type: "unclassified", severity: "amber" };
}

function detectZone(normalizedText) {
  for (const zone of ZONE_HINTS) {
    if (normalizedText.includes(zone)) {
      return zone;
    }
  }
  return null;
}

/**
 * Extracts a structured hazard record from a raw transcript string.
 * @param {string} transcript - what the worker said, already converted
 *   to text by the browser's speech recognizer (or any STT engine).
 * @returns {{
 *   transcript: string,
 *   hazardType: string,
 *   severity: "red"|"amber"|"green",
 *   zone: string|null,
 *   needsZoneFollowUp: boolean,
 *   confidence: "high"|"low"
 * }}
 */
function extractHazard(transcript) {
  if (!transcript || !transcript.trim()) {
    return {
      transcript: "",
      hazardType: "unclassified",
      severity: "amber",
      zone: null,
      needsZoneFollowUp: true,
      confidence: "low",
    };
  }

  const normalized = normalize(transcript);
  const { type, severity } = detectHazard(normalized);
  const zone = detectZone(normalized);

  // A very rough confidence proxy: if we matched a known hazard word *and*
  // a known zone, call it high confidence. Otherwise flag for human review,
  // mirroring the "ask once, then fall back to human review" rule in the
  // prompt rather than silently guessing on a possibly misheard report.
  const confidence = type !== "unclassified" && zone ? "high" : "low";

  return {
    transcript,
    hazardType: type,
    severity,
    zone,
    needsZoneFollowUp: zone === null,
    confidence,
  };
}

module.exports = { extractHazard, HAZARD_KEYWORDS, ZONE_HINTS };
