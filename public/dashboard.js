/**
 * dashboard.js
 *
 * Polls the server for the live hazard feed and recurring-zone pattern
 * summary, and renders them as a calm, scannable list — per the design
 * direction, no screen should bury the one urgent item under visual noise.
 */

const reportList = document.getElementById("reportList");
const reportCount = document.getElementById("reportCount");
const patternRow = document.getElementById("patternRow");

function timeAgo(isoString) {
  const seconds = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

function renderReports(reports) {
  reportCount.textContent = `${reports.length} report${reports.length === 1 ? "" : "s"}`;

  if (reports.length === 0) {
    reportList.innerHTML =
      '<div class="empty-state">No reports yet — have a worker tap the mic on the Worker screen.</div>';
    return;
  }

  reportList.innerHTML = reports
    .map(
      (r) => `
      <div class="report-row">
        <span class="sev-dot ${r.severity}"></span>
        <div class="report-main">
          <div class="hazard-type">${r.hazardType.replace("-", " ")}</div>
          <div class="transcript">"${escapeHtml(r.transcript)}"</div>
        </div>
        <div class="report-zone">${escapeHtml(r.zone)}</div>
        <div class="report-time">${timeAgo(r.reportedAt)}</div>
      </div>`
    )
    .join("");
}

function renderPatterns(patterns) {
  if (!patterns.length) {
    patternRow.innerHTML = "";
    return;
  }
  patternRow.innerHTML = patterns
    .map(
      (p) =>
        `<div class="pattern-chip"><strong>${p.count}</strong> reports near <strong>${escapeHtml(
          p.zone
        )}</strong></div>`
    )
    .join("");
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

async function refresh() {
  try {
    const [reportsRes, patternsRes] = await Promise.all([
      fetch("/api/reports"),
      fetch("/api/patterns"),
    ]);
    const { reports } = await reportsRes.json();
    const { recurringZones } = await patternsRes.json();
    renderReports(reports);
    renderPatterns(recurringZones);
  } catch (err) {
    console.error("Failed to refresh dashboard:", err);
  }
}

refresh();
setInterval(refresh, 3000);
