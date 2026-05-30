const defaultContacts = [
  { name: "Priya Kumar", role: "Family", phone: "+91 98765 43210", channel: "SMS + WhatsApp" },
  { name: "108 Emergency Response", role: "Ambulance", phone: "108", channel: "Auto-call" },
  { name: "Anna Nagar Police Station", role: "Police", phone: "100", channel: "Police dispatch" },
  { name: "CityCare Trauma Unit", role: "Hospital", phone: "+91 98400 11223", channel: "Hospital API" },
];

const defaultProfile = {
  name: "Arjun Kumar",
  age: "28",
  blood: "O+",
  allergies: "Dust allergy",
  conditions: "Asthma",
  vehicle: "Hyundai i20",
  vehicleNumber: "TN-09-AX-2045",
  notes: "Uses an inhaler. Inform family before surgery.",
  role: "User",
};

const scenarios = {
  normal: {
    label: "Normal mode",
    confidence: 18,
    acceleration: 1.2,
    tilt: 7,
    speedDrop: 4,
    severity: "Not classified",
    eta: "--",
    detected: false,
    verdict: "Monitoring normal motion. No emergency action needed.",
    statuses: ["Below threshold", "No impact", "Stable", "Normal"],
  },
  breaker: {
    label: "Speed breaker rejected",
    confidence: 34,
    acceleration: 3.1,
    tilt: 11,
    speedDrop: 18,
    severity: "Rejected",
    eta: "--",
    detected: false,
    verdict: "Rejected as speed breaker: impact spike is short and the vehicle continues moving.",
    statuses: ["Brief deceleration", "Low impact", "Stable", "Motion resumed"],
  },
  drop: {
    label: "Phone drop rejected",
    confidence: 27,
    acceleration: 4.6,
    tilt: 78,
    speedDrop: 0,
    severity: "Rejected",
    eta: "--",
    detected: false,
    verdict: "Rejected as phone drop: high rotation happened without GPS stop or vehicle deceleration.",
    statuses: ["No vehicle stop", "Device impact only", "Phone rotated", "GPS unchanged"],
  },
  minor: {
    label: "Minor crash detected",
    confidence: 82,
    acceleration: 5.8,
    tilt: 28,
    speedDrop: 41,
    severity: "Moderate",
    eta: "10 min",
    detected: true,
    verdict: "Accepted as likely crash: deceleration, impact, and stopped GPS pattern align.",
    statuses: ["Threshold exceeded", "Moderate impact", "Tilt warning", "Sudden stop pattern"],
  },
  severe: {
    label: "Severe crash detected",
    confidence: 96,
    acceleration: 8.7,
    tilt: 61,
    speedDrop: 74,
    severity: "Severe",
    eta: "7 min",
    detected: true,
    verdict: "Accepted as severe crash: high impact force, abnormal tilt, and sustained stop detected.",
    statuses: ["Threshold exceeded", "High impact detected", "Abnormal tilt", "Sudden stop pattern"],
  },
};

const state = {
  accidentDetected: false,
  severity: "Not classified",
  aiConfidence: 18,
  eta: "--",
  witnessStatus: "Waiting",
  hospitalNotified: false,
  selectedHospital: "CityCare Trauma Unit",
  selectedScenario: "normal",
  contacts: loadContacts(),
  profile: loadProfile(),
  location: loadLocation(),
  evidenceFiles: [],
  authMode: "login",
  timeline: ["Monitoring sensors", "GPS lock acquired", "Emergency contacts loaded"],
};

const hospitals = [
  { name: "CityCare Trauma Unit", distance: "2.1 km", eta: "7 min", beds: 4, trauma: "Level 1 trauma", score: 97 },
  { name: "Metro Emergency Hospital", distance: "3.4 km", eta: "10 min", beds: 2, trauma: "Orthopedic and ICU", score: 89 },
  { name: "Apollo First Response", distance: "5.8 km", eta: "16 min", beds: 7, trauma: "Multi-specialty trauma", score: 84 },
];

const witnesses = [
  { name: "Nisha R.", distance: "120m away", status: "Notification sent" },
  { name: "Karthik S.", distance: "260m away", status: "Opening camera" },
  { name: "Meera P.", distance: "410m away", status: "Available to verify" },
];

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

function loadContacts() {
  try {
    return JSON.parse(localStorage.getItem("safepulseContacts") || localStorage.getItem("rapidaidContacts")) || defaultContacts;
  } catch {
    return defaultContacts;
  }
}

function loadProfile() {
  try {
    return { ...defaultProfile, ...JSON.parse(localStorage.getItem("safepulseProfile") || localStorage.getItem("rapidaidProfile")) };
  } catch {
    return defaultProfile;
  }
}

function loadLocation() {
  try {
    return {
      label: "Anna Nagar, Chennai",
      lat: "13.0843",
      lng: "80.2107",
      ...JSON.parse(localStorage.getItem("safepulseLocation") || localStorage.getItem("rapidaidLocation")),
    };
  } catch {
    return { label: "Anna Nagar, Chennai", lat: "13.0843", lng: "80.2107" };
  }
}

function saveContacts() {
  localStorage.setItem("safepulseContacts", JSON.stringify(state.contacts));
}

function saveProfile() {
  localStorage.setItem("safepulseProfile", JSON.stringify(state.profile));
}

function saveLocation() {
  localStorage.setItem("safepulseLocation", JSON.stringify(state.location));
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function switchView(viewId) {
  $$(".view").forEach((view) => view.classList.toggle("active", view.id === viewId));
  $$(".nav-button").forEach((button) => button.classList.toggle("active", button.dataset.view === viewId));
  $("#viewTitle").textContent = $(`#${viewId}`).dataset.title;
}

function addTimeline(event) {
  state.timeline.unshift(event);
  state.timeline = state.timeline.slice(0, 7);
  renderTimeline();
}

function renderContacts() {
  const compactContacts = state.contacts
    .map((contact) => `<div><strong>${contact.role}</strong><span>${contact.name} | ${contact.phone}</span></div>`)
    .join("");

  $("#dashboardContactList").innerHTML = compactContacts;
  $("#contactManager").innerHTML = state.contacts
    .map(
      (contact, index) => `
        <div class="editable-contact">
          <strong>${contact.name}</strong>
          <span>${contact.role} | ${contact.phone} | ${contact.channel}</span>
          <button class="ghost-button small-button" data-delete-contact="${index}">Remove</button>
        </div>
      `
    )
    .join("");
}

function renderProfile() {
  $("#sidebarName").textContent = state.profile.name;
  $("#sidebarProfile").textContent = `${state.profile.blood} | ${state.profile.conditions || "No conditions"} | ${state.profile.vehicle}`;
  $("#coordPatient").textContent = `${state.profile.name}, ${state.profile.age}, ${state.profile.blood}`;
  $("#profileName").value = state.profile.name;
  $("#profileAge").value = state.profile.age;
  $("#profileBlood").value = state.profile.blood;
  $("#profileAllergies").value = state.profile.allergies;
  $("#profileConditions").value = state.profile.conditions;
  $("#profileVehicle").value = state.profile.vehicle;
  $("#profileVehicleNumber").value = state.profile.vehicleNumber;
  $("#profileNotes").value = state.profile.notes;
  $("#medicalSummary").innerHTML = `
    <div><strong>${state.profile.name}</strong><span>${state.profile.age} years | ${state.profile.blood} blood group | ${state.profile.role}</span></div>
    <div><strong>Medical risks</strong><span>${state.profile.conditions || "None recorded"} | Allergies: ${state.profile.allergies || "None recorded"}</span></div>
    <div><strong>Vehicle</strong><span>${state.profile.vehicle} | ${state.profile.vehicleNumber}</span></div>
    <div><strong>Emergency notes</strong><span>${state.profile.notes || "No notes added"}</span></div>
  `;
}

function getMapsUrl() {
  return `https://maps.google.com/?q=${state.location.lat},${state.location.lng}`;
}

function renderLocation() {
  const coordText = `${state.location.lat}, ${state.location.lng}`;
  $("#gpsOutput").textContent = coordText;
  $("#gpsSummary").textContent = `${state.location.label} | ${coordText}`;
  $("#claimGps").textContent = coordText;
  $("#mapsLink").href = getMapsUrl();
  renderAlertMessage();
}

function renderAlertMessage() {
  const scenario = scenarios[state.selectedScenario];
  $("#alertMessage").value = [
    `Emergency Alert! ${scenario.detected ? scenario.severity : "Possible"} accident detected.`,
    `Victim: ${state.profile.name}, ${state.profile.blood}, ${state.profile.conditions || "No conditions recorded"}.`,
    `Vehicle: ${state.profile.vehicle} (${state.profile.vehicleNumber}).`,
    `Location: ${state.location.label} - ${state.location.lat}, ${state.location.lng}.`,
    `Severity: ${state.severity}. AI confidence: ${state.aiConfidence}%.`,
    `Live Location: ${getMapsUrl()}`,
  ].join(" ");
}

function renderEvidence() {
  const fileText = state.evidenceFiles.length
    ? state.evidenceFiles.map((file) => `${file.name} (${file.type || "file"})`).join(", ")
    : "No uploads yet";

  $("#claimEvidence").textContent = fileText;
  $("#evidenceList").innerHTML = state.evidenceFiles.length
    ? state.evidenceFiles
        .map(
          (file) => `
            <div>
              <strong>${file.name}</strong>
              <span>${file.type || "Unknown type"} | ${(file.size / 1024).toFixed(1)} KB</span>
            </div>
          `
        )
        .join("")
    : `<div><strong>No evidence uploaded</strong><span>Add photos or videos from the witness screen.</span></div>`;
}

function renderHospitals() {
  $("#hospitalList").innerHTML = hospitals
    .map(
      (hospital) => `
        <article class="hospital-item">
          <div>
            <strong>${hospital.name}</strong>
            <span>${hospital.distance} | ${hospital.eta} | ${hospital.beds} beds | ${hospital.trauma}</span>
          </div>
          <span class="score-pill">${hospital.score}% match</span>
        </article>
      `
    )
    .join("");
}

function renderWitnesses() {
  $("#witnessList").innerHTML = witnesses
    .map(
      (witness) => `
        <article class="witness-item">
          <strong>${witness.name}</strong>
          <span>${witness.distance} | ${witness.status}</span>
        </article>
      `
    )
    .join("");
}

function renderTimeline() {
  $("#timeline").innerHTML = state.timeline
    .map((event) => `<div><strong>${new Date().toLocaleTimeString()}</strong><span>${event}</span></div>`)
    .join("");
}

function renderReport() {
  const scenario = scenarios[state.selectedScenario];
  const report = [
    "SafePulse Accident Report",
    "--------------------------------",
    `Victim: ${state.profile.name}`,
    `Age / Blood group: ${state.profile.age} / ${state.profile.blood}`,
    `Medical conditions: ${state.profile.conditions || "None recorded"}`,
    `Allergies: ${state.profile.allergies || "None recorded"}`,
    `Vehicle: ${state.profile.vehicle} | ${state.profile.vehicleNumber}`,
    `Location: ${state.location.label}`,
    `GPS: ${state.location.lat}, ${state.location.lng}`,
    `Maps link: ${getMapsUrl()}`,
    `Time: ${new Date().toLocaleString()}`,
    `Severity: ${state.severity}`,
    `AI confidence: ${state.aiConfidence}%`,
    `AI decision: ${scenario.verdict}`,
    `Nearest hospital: ${state.selectedHospital}`,
    `Ambulance ETA: ${state.eta}`,
    `Witness verification: ${state.witnessStatus}`,
    `Evidence files: ${state.evidenceFiles.length ? state.evidenceFiles.map((file) => file.name).join(", ") : "No files uploaded"}`,
    `Sensor evidence: acceleration ${scenario.acceleration}g, tilt ${scenario.tilt} deg, sudden stop ${scenario.speedDrop} km/h`,
    `Contacts alerted: ${state.contacts.map((contact) => `${contact.role} (${contact.channel})`).join(", ")}`,
  ].join("\n");

  $("#reportPreview").textContent = report;
  return report;
}

function updateMetrics() {
  $("#confidenceMetric").textContent = `${state.aiConfidence}%`;
  $("#etaMetric").textContent = state.eta;
  $("#witnessMetric").textContent = state.witnessStatus;
  $("#coordSeverity").textContent = state.severity;
  $("#coordEta").textContent = state.eta;
  $("#claimWitness").textContent = state.witnessStatus;
  $("#adminStatus").textContent = state.accidentDetected ? "Active emergency" : "Monitoring";
  $("#coordPrep").textContent = state.hospitalNotified ? "Trauma bay preparing" : "Standby";
  renderProfile();
  renderLocation();
  renderEvidence();
  renderReport();
}

function applyScenario(name, announce = true) {
  const scenario = scenarios[name];
  state.selectedScenario = name;
  state.accidentDetected = scenario.detected;
  state.aiConfidence = scenario.confidence;
  state.severity = scenario.severity;
  state.eta = scenario.eta;

  $("#riskScore").textContent = scenario.confidence;
  $(".gauge-ring").style.setProperty("--risk", scenario.confidence);
  $("#driveMode").textContent = scenario.label;
  $("#accelValue").textContent = `${scenario.acceleration}g`;
  $("#accelBar").value = scenario.acceleration;
  $("#gyroValue").textContent = `${scenario.tilt} deg`;
  $("#gyroBar").value = scenario.tilt;
  $("#speedValue").textContent = `-${scenario.speedDrop} km/h`;
  $("#speedBar").value = scenario.speedDrop;
  $("#decelStatus").textContent = scenario.statuses[0];
  $("#impactStatus").textContent = scenario.statuses[1];
  $("#tiltStatus").textContent = scenario.statuses[2];
  $("#motionStatus").textContent = scenario.statuses[3];
  $("#aiVerdict span").textContent = scenario.verdict;
  $("#alertState").textContent = scenario.detected ? "Accident confirmed" : "Standby";
  $("#alertCopy").textContent = scenario.detected
    ? `AI model confirmed a ${scenario.severity.toLowerCase()} accident. Emergency alerts are ready.`
    : "AI rejected the event as a false positive. Emergency automation remains armed.";
  $("#countdown").textContent = scenario.detected ? "05" : "--";
  $("#routeStatus").textContent = scenario.detected ? "Best hospital selected" : "Traffic aware";

  $$(".scenario-button").forEach((button) => button.classList.toggle("active", button.dataset.scenario === name));

  if (announce) {
    addTimeline(`AI scenario checked: ${scenario.label} at ${scenario.confidence}% confidence`);
  }

  updateMetrics();
}

function resetDemo() {
  state.witnessStatus = "Waiting";
  state.hospitalNotified = false;
  state.timeline = ["Monitoring sensors", "GPS lock acquired", "Emergency contacts loaded"];
  witnesses[0].status = "Notification sent";
  witnesses[1].status = "Opening camera";
  applyScenario("normal", false);
  renderWitnesses();
  renderTimeline();
  showToast("Demo reset to normal monitoring mode.");
}

function sendAlerts() {
  if (!state.accidentDetected) {
    applyScenario("severe");
  }

  addTimeline(`Alerts sent to ${state.contacts.length} emergency contacts`);
  addTimeline("SMS, WhatsApp, auto-call, and hospital message queued");
  switchView("alert");
  showToast("Emergency alerts sent with live GPS location.");
}

function notifyHospital() {
  state.hospitalNotified = true;
  addTimeline(`${state.selectedHospital} notified and trauma bay assigned`);
  updateMetrics();
  showToast("Hospital notified with severity, ETA, and medical profile.");
}

function confirmWitness() {
  state.witnessStatus = "Confirmed";
  witnesses[0].status = "Confirmed accident and uploaded evidence";
  witnesses[1].status = "Added witness statement";
  addTimeline(`Crowdsourced verification confirmed accident with ${state.evidenceFiles.length} evidence file(s)`);
  renderWitnesses();
  updateMetrics();
  showToast("Witness verification added to the case file.");
}

function markFalseAlert() {
  state.witnessStatus = "False alert";
  state.severity = "Cancelled";
  state.accidentDetected = false;
  addTimeline("Alert marked false by nearby verified users");
  updateMetrics();
  showToast("False alert recorded. Emergency escalation stopped.");
}

function useCurrentLocation() {
  if (!navigator.geolocation) {
    showToast("GPS is not available in this browser.");
    return;
  }

  showToast("Requesting GPS permission...");
  navigator.geolocation.getCurrentPosition(
    (position) => {
      state.location = {
        label: "Current GPS location",
        lat: position.coords.latitude.toFixed(6),
        lng: position.coords.longitude.toFixed(6),
      };
      saveLocation();
      renderLocation();
      renderReport();
      addTimeline("Live GPS coordinates captured");
      showToast("Live GPS location updated.");
    },
    () => {
      showToast("GPS permission denied or unavailable. Using demo Chennai location.");
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

function handleEvidenceUpload(event) {
  state.evidenceFiles = Array.from(event.target.files).map((file) => ({
    name: file.name,
    type: file.type,
    size: file.size,
  }));
  renderEvidence();
  renderReport();
  addTimeline(`${state.evidenceFiles.length} evidence file(s) attached`);
  showToast("Evidence attached to insurance report.");
}

function downloadReport() {
  const report = renderReport();
  const blob = new Blob([report], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "safepulse-accident-report.txt";
  link.click();
  URL.revokeObjectURL(url);
  addTimeline("Insurance report generated for download");
  showToast("Insurance report downloaded.");
}

function printReport() {
  document.body.classList.add("printing");
  window.print();
  window.setTimeout(() => document.body.classList.remove("printing"), 500);
  addTimeline("Printable insurance report opened");
}

function submitAuth(event) {
  event.preventDefault();
  state.profile.name = $("#authName").value.trim() || state.profile.name;
  state.profile.role = $("#authRole").value;
  saveProfile();
  renderProfile();
  $("#authScreen").classList.add("hidden");
  addTimeline(`${state.profile.role} session started for ${state.profile.name}`);
  showToast(`Welcome, ${state.profile.name}.`);
}

function setAuthMode(mode) {
  state.authMode = mode;
  $$(".auth-tab").forEach((button) => button.classList.toggle("active", button.dataset.authMode === mode));
  $("#authName").required = mode === "register";
}

function saveMedicalProfile(event) {
  event.preventDefault();
  state.profile = {
    ...state.profile,
    name: $("#profileName").value.trim(),
    age: $("#profileAge").value.trim(),
    blood: $("#profileBlood").value.trim(),
    allergies: $("#profileAllergies").value.trim(),
    conditions: $("#profileConditions").value.trim(),
    vehicle: $("#profileVehicle").value.trim(),
    vehicleNumber: $("#profileVehicleNumber").value.trim(),
    notes: $("#profileNotes").value.trim(),
  };
  saveProfile();
  renderProfile();
  renderReport();
  addTimeline("Medical profile updated");
  showToast("Medical profile saved.");
}

function addContact(event) {
  event.preventDefault();
  state.contacts.push({
    name: $("#contactName").value.trim(),
    role: $("#contactRole").value.trim(),
    phone: $("#contactPhone").value.trim(),
    channel: $("#contactChannel").value,
  });
  saveContacts();
  renderContacts();
  event.target.reset();
  addTimeline("Emergency contact added");
  showToast("Contact saved for future alerts.");
}

function bindEvents() {
  $$(".nav-button").forEach((button) => button.addEventListener("click", () => switchView(button.dataset.view)));
  $$("[data-view-link]").forEach((button) => button.addEventListener("click", () => switchView(button.dataset.viewLink)));
  $$(".scenario-button").forEach((button) => button.addEventListener("click", () => applyScenario(button.dataset.scenario)));
  $$(".auth-tab").forEach((button) => button.addEventListener("click", () => setAuthMode(button.dataset.authMode)));

  $("#authForm").addEventListener("submit", submitAuth);
  $("#demoLogin").addEventListener("click", () => {
    $("#authScreen").classList.add("hidden");
    showToast("Demo profile loaded.");
  });
  $("#profileForm").addEventListener("submit", saveMedicalProfile);
  $("#useGps").addEventListener("click", useCurrentLocation);
  $("#evidenceUpload").addEventListener("change", handleEvidenceUpload);
  $("#triggerCrash").addEventListener("click", () => {
    applyScenario("severe");
    switchView("alert");
    showToast("Crash simulation started.");
  });

  $("#runAiCheck").addEventListener("click", () => {
    applyScenario(state.selectedScenario);
    showToast("AI check completed.");
  });

  $("#contactForm").addEventListener("submit", addContact);
  $("#contactManager").addEventListener("click", (event) => {
    const deleteIndex = event.target.dataset.deleteContact;
    if (deleteIndex === undefined) return;
    state.contacts.splice(Number(deleteIndex), 1);
    saveContacts();
    renderContacts();
    showToast("Contact removed.");
  });

  $("#sendAlerts").addEventListener("click", sendAlerts);
  $("#cancelAlert").addEventListener("click", resetDemo);
  $("#resetDemo").addEventListener("click", resetDemo);
  $("#notifyHospital").addEventListener("click", notifyHospital);
  $("#confirmWitness").addEventListener("click", confirmWitness);
  $("#markFalse").addEventListener("click", markFalseAlert);
  $("#downloadReport").addEventListener("click", downloadReport);
  $("#printReport").addEventListener("click", printReport);
}

renderContacts();
renderProfile();
renderLocation();
renderEvidence();
renderHospitals();
renderWitnesses();
renderTimeline();
applyScenario("normal", false);
bindEvents();
