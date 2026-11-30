/**
 * worker.js
 *
 * Drives the worker-facing voice flow described in the Round 1 prompt:
 *   1. Tap button / speak.
 *   2. Listening indicator (pulsing mic), no text instructions required.
 *   3. Transcript is sent to the server for hazard extraction.
 *   4. If zone is missing, ask ONE short follow-up question by voice.
 *   5. Confirm by voice + icon, never text-only.
 *
 * Uses the browser's built-in SpeechRecognition (Web Speech API) so the
 * prototype needs no API key to run end to end.
 */

const micButton = document.getElementById("micButton");
const statusLine = document.getElementById("statusLine");
const transcriptCard = document.getElementById("transcriptCard");
const transcriptText = document.getElementById("transcriptText");
const confirmBanner = document.getElementById("confirmBanner");
const confirmText = document.getElementById("confirmText");
const langChips = document.querySelectorAll(".lang-chip");

let currentLang = "hi-IN";
let pendingTranscript = null; // holds the original report while we ask for zone
let awaitingZoneFollowUp = false;

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;

function speak(text, lang) {
  if (!synth) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang || currentLang;
  synth.cancel();
  synth.speak(utter);
}

function setStatus(text) {
  statusLine.textContent = text;
}

function showTranscript(text) {
  transcriptCard.classList.remove("hidden");
  transcriptText.textContent = text;
}

function showConfirmation(message) {
  confirmBanner.classList.remove("hidden");
  confirmText.textContent = message;
  speak(message);
  setTimeout(() => confirmBanner.classList.add("hidden"), 4000);
}

langChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    langChips.forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    currentLang = chip.dataset.lang;
  });
});

if (!SpeechRecognition) {
  setStatus("Voice input needs Chrome or Edge on this device.");
  micButton.disabled = true;
} else {
  const recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    micButton.classList.add("listening");
    setStatus(awaitingZoneFollowUp ? "Sun rahe hain... zone bataiye" : "Sun rahe hain...");
  };

  recognition.onend = () => {
    micButton.classList.remove("listening");
  };

  recognition.onerror = (event) => {
    micButton.classList.remove("listening");
    setStatus("Sunai nahi diya, dobara try karein (tap)");
    console.warn("Speech recognition error:", event.error);
  };

  recognition.onresult = async (event) => {
    const heard = event.results[0][0].transcript;
    showTranscript(heard);

    if (awaitingZoneFollowUp) {
      await submitReport(pendingTranscript, heard);
      awaitingZoneFollowUp = false;
      pendingTranscript = null;
    } else {
      await submitReport(heard, null);
    }
  };

  micButton.addEventListener("click", () => {
    recognition.lang = currentLang;
    try {
      recognition.start();
    } catch (err) {
      // Calling start() while already started throws; ignore safely.
    }
  });
}

async function submitReport(transcript, zoneFollowUp) {
  setStatus("Report bheja ja raha hai...");

  try {
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript, zoneFollowUp }),
    });
    const data = await res.json();

    if (data.needsZoneFollowUp) {
      // Ask exactly one short follow-up question, by voice, per the
      // "never ask the worker to repeat more than once" rule.
      pendingTranscript = transcript;
      awaitingZoneFollowUp = true;
      setStatus("Kaunsa zone? (tap aur bataiye)");
      speak("Kaunsa zone?");
      return;
    }

    setStatus("Tap to report a hazard");
    showConfirmation("Report bhej diya, dhanyawad.");
    transcriptCard.classList.add("hidden");
  } catch (err) {
    setStatus("Network issue — report save nahi hua, dobara try karein");
    console.error(err);
  }
}
