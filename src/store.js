/**
 * store.js
 *
 * In-memory report store for the prototype. Swappable for a real database
 * later (the interface is deliberately tiny: addReport, listReports,
 * weeklyPattern) so persistence can be added without touching server.js.
 */

let reports = [];
let nextId = 1;

function addReport({ transcript, hazardType, severity, zone, confidence }) {
  const report = {
    id: nextId++,
    transcript,
    hazardType,
    severity,
    zone: zone || "unspecified",
    confidence,
    reportedAt: new Date().toISOString(),
  };
  reports.unshift(report); // newest first
  return report;
}

function listReports() {
  return reports;
}

function clearReports() {
  reports = [];
  nextId = 1;
}

/**
 * Returns the zones with the most reports in the current session, as a
 * stand-in for the "weekly voice-readable summary of recurring hazard
 * zones" described in the pitch deck.
 */
function recurringZones(limit = 3) {
  const counts = {};
  for (const r of reports) {
    counts[r.zone] = (counts[r.zone] || 0) + 1;
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([zone, count]) => ({ zone, count }));
}

module.exports = { addReport, listReports, clearReports, recurringZones };
