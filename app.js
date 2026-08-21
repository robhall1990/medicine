(() => {
  "use strict";

  const STORAGE_MEDS = "medtracker.medicines";
  const STORAGE_LOGS = "medtracker.logs";
  const DUE_WINDOW_MIN = 15;   // dose counts as "due" this many minutes before scheduled time
  const OVERDUE_AFTER_MIN = 30; // dose counts as "overdue" this many minutes after scheduled time

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // ---------- storage ----------
  function loadMedicines() {
    try { return JSON.parse(localStorage.getItem(STORAGE_MEDS)) || []; }
    catch { return []; }
  }
  function saveMedicines(meds) {
    localStorage.setItem(STORAGE_MEDS, JSON.stringify(meds));
  }
  function loadLogs() {
    try { return JSON.parse(localStorage.getItem(STORAGE_LOGS)) || []; }
    catch { return []; }
  }
  function saveLogs(logs) {
    localStorage.setItem(STORAGE_LOGS, JSON.stringify(logs));
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function todayStr(d = new Date()) {
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function formatTime12(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    const period = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${String(m).padStart(2, "0")} ${period}`;
  }

  // ---------- state ----------
  let medicines = loadMedicines();
  let logs = loadLogs();
  let editingMedId = null;
  let pulseKey = null; // one-shot: which take-btn should play the "just logged" pop

  // ---------- tabs ----------
  $$(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      $$(".tab-btn").forEach(b => b.classList.remove("active"));
      $$(".tab-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      $(`#tab-${btn.dataset.tab}`).classList.add("active");
      if (btn.dataset.tab === "medicines") renderMedicines(true);
      if (btn.dataset.tab === "history") renderHistory(true);
    });
  });

  function playEntrance(el, index) {
    el.classList.add("card-in");
    el.style.animationDelay = `${Math.min(index, 8) * 40}ms`;
  }

  // ---------- today rendering ----------
  function getDoseStatus(medId, time, dateStr) {
    const taken = logs.some(l => l.medId === medId && l.date === dateStr && l.time === time);
    if (taken) return "taken";

    const now = new Date();
    const [h, m] = time.split(":").map(Number);
    const scheduled = new Date(now);
    scheduled.setHours(h, m, 0, 0);
    const diffMin = (now - scheduled) / 60000;

    if (diffMin > OVERDUE_AFTER_MIN) return "overdue";
    if (diffMin > -DUE_WINDOW_MIN) return "due";
    return "upcoming";
  }

  function statusLabel(status, taken) {
    if (status === "taken") {
      return taken ? `Taken at ${formatTime12(toHHMM(taken.takenAt))}` : "Taken";
    }
    if (status === "overdue") return "Overdue";
    if (status === "due") return "Due now";
    return "Upcoming";
  }

  function toHHMM(isoString) {
    const d = new Date(isoString);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function getDoseCountLast24h(medId) {
    const cutoff = Date.now() - 24 * 3600000;
    return logs.filter(l => l.medId === medId && new Date(l.takenAt).getTime() >= cutoff).length;
  }

  function doseCountLine(med) {
    const count = getDoseCountLast24h(med.id);
    const max = med.maxDoses24h;
    if (count === 0 && !max) return "";

    const label = max
      ? `${count} of max ${max} dose${max === 1 ? "" : "s"} in last 24h`
      : `${count} dose${count === 1 ? "" : "s"} in last 24h`;
    const cls = max && count >= max ? "dose-count danger" : max && count === max - 1 ? "dose-count warn" : "dose-count";
    return `<div class="${cls}">${label}</div>`;
  }

  // ---------- interval (PRN) dosing ----------
  function getLastDose(medId) {
    let last = null;
    logs.forEach(l => {
      if (l.medId === medId && (!last || new Date(l.takenAt) > new Date(last.takenAt))) last = l;
    });
    return last;
  }

  function getIntervalState(med) {
    const last = getLastDose(med.id);
    if (!last) return { status: "ready", last: null, nextDue: null };
    const nextDue = new Date(last.takenAt).getTime() + med.intervalHours * 3600000;
    return { status: Date.now() >= nextDue ? "ready" : "waiting", last, nextDue };
  }

  function formatCountdown(ms) {
    if (ms <= 0) return "Ready now";
    const totalMin = Math.ceil(ms / 60000);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }

  function renderToday(animate = false) {
    const dateStr = todayStr();
    $("#today-date").textContent = new Date().toLocaleDateString(undefined, {
      weekday: "long", month: "long", day: "numeric"
    });

    // Order stays fixed (by medicine, in the order they were added) so cards don't
    // reshuffle as doses are logged and countdowns change — only each medicine's own
    // multiple fixed times are ordered chronologically relative to each other.
    const entries = [];
    medicines.forEach(med => {
      if (med.scheduleType === "interval") {
        const state = getIntervalState(med);
        entries.push({ type: "interval", med, state });
      } else {
        (med.times || []).slice().sort().forEach(time => {
          entries.push({ type: "fixed", med, time });
        });
      }
    });

    const list = $("#today-list");
    list.innerHTML = "";
    $("#today-empty").hidden = entries.length > 0;

    entries.forEach((entry, i) => {
      const card = entry.type === "fixed"
        ? renderFixedDoseCard(entry.med, entry.time, dateStr)
        : renderIntervalDoseCard(entry.med, entry.state, dateStr);
      if (animate) playEntrance(card, i);
      list.appendChild(card);
    });
  }

  function renderFixedDoseCard(med, time, dateStr) {
    const status = getDoseStatus(med.id, time, dateStr);
    const log = logs.find(l => l.medId === med.id && l.date === dateStr && l.time === time);

    const card = document.createElement("div");
    card.className = `dose-card ${status}`;

    const info = document.createElement("div");
    info.className = "dose-info";
    info.innerHTML = `
      <div class="dose-time">${formatTime12(time)}</div>
      <div class="dose-name">${escapeHtml(med.name)}</div>
      ${med.dosage ? `<div class="dose-dosage">${escapeHtml(med.dosage)}</div>` : ""}
      <div class="dose-status">${statusLabel(status, log)}</div>
    `;

    const btn = document.createElement("button");
    btn.className = "take-btn";
    btn.setAttribute("aria-label", status === "taken" ? "Mark as not taken" : "Mark as taken");
    btn.textContent = status === "taken" ? "✓" : "○";
    btn.addEventListener("click", () => toggleDose(med, time, dateStr));

    if (pulseKey === `fixed-${med.id}-${time}`) {
      btn.classList.add("pulse");
      pulseKey = null;
    }

    card.appendChild(info);
    card.appendChild(btn);
    return card;
  }

  function renderIntervalDoseCard(med, state, dateStr) {
    const card = document.createElement("div");
    card.className = `dose-card ${state.status}`;

    const info = document.createElement("div");
    info.className = "dose-info";

    const headline = state.status === "ready"
      ? (state.last ? "Ready to take" : "Not yet taken")
      : `Next dose in ${formatCountdown(state.nextDue - Date.now())}
         <span class="dose-time-sub">at ${formatTime12(toHHMM(new Date(state.nextDue).toISOString()))}</span>`;

    const statusLine = state.last
      ? `Last taken at ${formatTime12(toHHMM(state.last.takenAt))}`
      : "No doses logged yet";

    info.innerHTML = `
      <div class="dose-time">${headline}</div>
      <div class="dose-name">${escapeHtml(med.name)}</div>
      ${med.dosage ? `<div class="dose-dosage">${escapeHtml(med.dosage)}</div>` : ""}
      <div class="dose-status">${statusLine}</div>
      ${doseCountLine(med)}
    `;

    const actions = document.createElement("div");
    actions.className = "dose-actions";

    const btn = document.createElement("button");
    btn.className = "take-btn";
    btn.setAttribute("aria-label", `Log ${med.name} taken now`);
    btn.textContent = "○";
    btn.addEventListener("click", () => logIntervalDose(med, state));

    if (pulseKey === `interval-${med.id}`) {
      btn.classList.add("pulse");
      pulseKey = null;
    }

    if (state.last) {
      const total = med.intervalHours * 3600000;
      const elapsed = Date.now() - new Date(state.last.takenAt).getTime();
      const fraction = state.status === "ready" ? 1 : Math.max(0, Math.min(1, elapsed / total));
      const circumference = 2 * Math.PI * 22;
      const offset = circumference * (1 - fraction);

      const ringWrap = document.createElement("div");
      ringWrap.className = "ring-btn-wrap";
      ringWrap.innerHTML = `
        <svg class="progress-ring" width="56" height="56" viewBox="0 0 56 56">
          <circle class="ring-track" cx="28" cy="28" r="22"></circle>
          <circle class="ring-progress" cx="28" cy="28" r="22"
            style="stroke-dasharray:${circumference};stroke-dashoffset:${offset};"></circle>
        </svg>
      `;
      ringWrap.appendChild(btn);
      actions.appendChild(ringWrap);
    } else {
      actions.appendChild(btn);
    }

    if (state.last && state.last.date === dateStr) {
      const undo = document.createElement("button");
      undo.className = "undo-dose-btn";
      undo.type = "button";
      undo.textContent = "Undo";
      undo.setAttribute("aria-label", `Undo last dose of ${med.name}`);
      undo.addEventListener("click", () => undoLastIntervalDose(med, state.last));
      actions.appendChild(undo);
    }

    card.appendChild(info);
    card.appendChild(actions);
    return card;
  }

  function logIntervalDose(med, state) {
    if (state.status === "waiting") {
      const nextTime = formatTime12(toHHMM(new Date(state.nextDue).toISOString()));
      if (!confirm(`It's early — the next dose of ${med.name} isn't due until ${nextTime}. Log it anyway?`)) return;
    }
    if (med.maxDoses24h) {
      const upcomingCount = getDoseCountLast24h(med.id) + 1;
      if (upcomingCount > med.maxDoses24h) {
        if (!confirm(`This would be dose ${upcomingCount} of ${med.name} in the last 24 hours — you've set a maximum of ${med.maxDoses24h}. Log anyway?`)) return;
      }
    }
    const now = new Date();
    logs.push({ id: uid(), medId: med.id, date: todayStr(now), time: toHHMM(now.toISOString()), takenAt: now.toISOString() });
    saveLogs(logs);
    pulseKey = `interval-${med.id}`;
    showToast(`${med.name} marked as taken`);
    renderToday();
  }

  function undoLastIntervalDose(med, last) {
    const idx = logs.findIndex(l => l.id === last.id);
    if (idx < 0) return;
    logs.splice(idx, 1);
    saveLogs(logs);
    showToast(`Undid ${med.name}`);
    renderToday();
  }

  function toggleDose(med, time, dateStr) {
    const idx = logs.findIndex(l => l.medId === med.id && l.date === dateStr && l.time === time);
    if (idx >= 0) {
      logs.splice(idx, 1);
      showToast(`Undid ${med.name} at ${formatTime12(time)}`);
    } else {
      logs.push({ id: uid(), medId: med.id, date: dateStr, time, takenAt: new Date().toISOString() });
      pulseKey = `fixed-${med.id}-${time}`;
      showToast(`${med.name} marked as taken`);
    }
    saveLogs(logs);
    renderToday();
  }

  // ---------- medicines tab ----------
  function renderMedicines(animate = false) {
    const list = $("#medicine-list");
    list.innerHTML = "";
    medicines.forEach((med, i) => {
      const card = document.createElement("div");
      card.className = "medicine-card";
      if (animate) playEntrance(card, i);
      card.innerHTML = `
        <div class="medicine-card-header">
          <div>
            <h3>${escapeHtml(med.name)}</h3>
            ${med.dosage ? `<div class="dosage">${escapeHtml(med.dosage)}</div>` : ""}
          </div>
          <button class="edit-btn">Edit</button>
        </div>
        ${med.notes ? `<div class="dosage">${escapeHtml(med.notes)}</div>` : ""}
        <div class="times">
          ${med.scheduleType === "interval"
            ? `<span class="time-chip">Every ${med.intervalHours}h</span>` +
              (med.maxDoses24h ? `<span class="time-chip">Max ${med.maxDoses24h}/24h</span>` : "")
            : (med.times || []).map(t => `<span class="time-chip">${formatTime12(t)}</span>`).join("")}
        </div>
      `;
      card.querySelector(".edit-btn").addEventListener("click", () => openMedicineModal(med));
      list.appendChild(card);
    });
  }

  // ---------- modal ----------
  const modal = $("#medicine-modal");
  const form = $("#medicine-form");
  const scheduleTypeBtns = $$(".schedule-type-btn");
  let currentScheduleType = "interval";

  function setScheduleType(type) {
    currentScheduleType = type;
    scheduleTypeBtns.forEach(b => b.classList.toggle("active", b.dataset.type === type));
    $("#interval-fields").hidden = type !== "interval";
    $("#fixed-fields").hidden = type !== "fixed";
  }

  scheduleTypeBtns.forEach(btn => {
    btn.addEventListener("click", () => setScheduleType(btn.dataset.type));
  });

  function openMedicineModal(med) {
    editingMedId = med ? med.id : null;
    $("#modal-title").textContent = med ? "Edit Medicine" : "Add Medicine";
    $("#med-name").value = med ? med.name : "";
    $("#med-dosage").value = med ? med.dosage || "" : "";
    $("#med-notes").value = med ? med.notes || "" : "";
    $("#delete-med-btn").hidden = !med;

    setScheduleType(med ? (med.scheduleType || "fixed") : "interval");
    $("#med-interval-hours").value = med && med.intervalHours ? med.intervalHours : "";
    $("#med-max-doses").value = med && med.maxDoses24h ? med.maxDoses24h : "";

    const timesContainer = $("#med-times");
    timesContainer.innerHTML = "";
    const times = med && med.times && med.times.length ? med.times : [""];
    times.forEach(t => addTimeRow(t));

    modal.hidden = false;
  }

  function closeMedicineModal() {
    modal.hidden = true;
    editingMedId = null;
    form.reset();
  }

  function addTimeRow(value = "") {
    const row = document.createElement("div");
    row.className = "med-time-row";
    row.innerHTML = `
      <input type="time" value="${value}">
      <button type="button" class="remove-time-btn" aria-label="Remove time">×</button>
    `;
    row.querySelector(".remove-time-btn").addEventListener("click", () => row.remove());
    $("#med-times").appendChild(row);
  }

  $("#add-medicine-btn").addEventListener("click", () => openMedicineModal(null));
  $("#cancel-modal-btn").addEventListener("click", closeMedicineModal);
  $("#add-time-btn").addEventListener("click", () => addTimeRow());

  $("#delete-med-btn").addEventListener("click", () => {
    if (!editingMedId) return;
    if (!confirm("Delete this medicine? Its history will be kept.")) return;
    medicines = medicines.filter(m => m.id !== editingMedId);
    saveMedicines(medicines);
    closeMedicineModal();
    renderMedicines(true);
    renderToday(true);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#med-name").value.trim();
    const dosage = $("#med-dosage").value.trim();
    const notes = $("#med-notes").value.trim();

    let times = [];
    let intervalHours = null;
    let maxDoses24h = null;

    if (currentScheduleType === "fixed") {
      times = $$("#med-times input[type=time]").map(i => i.value).filter(Boolean).sort();
      if (!name || times.length === 0) {
        alert("Please enter a name and at least one scheduled time.");
        return;
      }
    } else {
      intervalHours = parseFloat($("#med-interval-hours").value);
      if (!name || !intervalHours || intervalHours <= 0) {
        alert("Please enter a name and the number of hours between doses.");
        return;
      }
      maxDoses24h = parseInt($("#med-max-doses").value, 10) || null;
    }

    const fields = { name, dosage, notes, scheduleType: currentScheduleType, times, intervalHours, maxDoses24h };
    if (editingMedId) {
      const med = medicines.find(m => m.id === editingMedId);
      Object.assign(med, fields);
    } else {
      medicines.push({ id: uid(), ...fields });
    }
    saveMedicines(medicines);
    closeMedicineModal();
    renderMedicines(true);
    renderToday(true);
  });

  // ---------- log a past dose (manual entry) ----------
  const entryModal = $("#entry-modal");
  const entryForm = $("#entry-form");

  function updateEntryFieldsForMed() {
    const med = medicines.find(m => m.id === $("#entry-med").value);
    const isInterval = med && med.scheduleType === "interval";
    $("#entry-interval-time-wrap").hidden = !isInterval;
    $("#entry-fixed-slot-wrap").hidden = isInterval;
    if (med && !isInterval) {
      $("#entry-slot").innerHTML = (med.times || [])
        .map(t => `<option value="${t}">${formatTime12(t)}</option>`)
        .join("");
    }
  }

  function openEntryModal() {
    if (medicines.length === 0) {
      alert("Add a medicine first, then you can log a past dose for it.");
      return;
    }
    $("#entry-med").innerHTML = medicines
      .map(m => `<option value="${m.id}">${escapeHtml(m.name)}${m.dosage ? " — " + escapeHtml(m.dosage) : ""}</option>`)
      .join("");
    const now = new Date();
    $("#entry-date").value = todayStr(now);
    $("#entry-time").value = toHHMM(now.toISOString());
    updateEntryFieldsForMed();
    entryModal.hidden = false;
  }

  function closeEntryModal() {
    entryModal.hidden = true;
    entryForm.reset();
  }

  $("#add-entry-btn").addEventListener("click", openEntryModal);
  $("#cancel-entry-btn").addEventListener("click", closeEntryModal);
  $("#entry-med").addEventListener("change", updateEntryFieldsForMed);

  entryForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const med = medicines.find(m => m.id === $("#entry-med").value);
    if (!med) return;

    const date = $("#entry-date").value;
    if (!date) {
      alert("Please choose a date.");
      return;
    }

    const isInterval = med.scheduleType === "interval";
    const time = isInterval ? $("#entry-time").value : $("#entry-slot").value;
    if (!time) {
      alert(isInterval ? "Please choose a time." : "Please choose which scheduled time this was for.");
      return;
    }

    const takenAt = new Date(`${date}T${time}`);
    if (isNaN(takenAt.getTime())) {
      alert("That date/time doesn't look valid.");
      return;
    }
    if (takenAt.getTime() > Date.now() + 60000) {
      alert("Can't log a dose in the future.");
      return;
    }

    if (!isInterval) {
      const existing = logs.find(l => l.medId === med.id && l.date === date && l.time === time);
      if (existing) {
        if (!confirm(`${med.name} is already logged for ${formatTime12(time)} on ${date}. Update the recorded time?`)) return;
        existing.takenAt = takenAt.toISOString();
        saveLogs(logs);
        showToast(`Updated ${med.name}`);
        closeEntryModal();
        renderToday();
        renderHistory(true);
        return;
      }
    }

    logs.push({ id: uid(), medId: med.id, date, time, takenAt: takenAt.toISOString() });
    saveLogs(logs);
    showToast(`Logged ${med.name} for ${formatTime12(time)}`);
    closeEntryModal();
    renderToday();
    renderHistory(true);
  });

  // ---------- history tab ----------
  function renderHistory(animate = false) {
    const container = $("#history-list");
    container.innerHTML = "";
    if (logs.length === 0) {
      $("#history-empty").hidden = false;
      return;
    }
    $("#history-empty").hidden = true;

    const byDate = {};
    logs.forEach(l => {
      byDate[l.date] = byDate[l.date] || [];
      byDate[l.date].push(l);
    });

    let entryIndex = 0;
    Object.keys(byDate).sort().reverse().forEach(date => {
      const dayEntries = byDate[date].slice().sort((a, b) => a.time.localeCompare(b.time));
      const dayDiv = document.createElement("div");
      dayDiv.className = "history-day";
      const dateLabel = new Date(date + "T00:00:00").toLocaleDateString(undefined, {
        weekday: "short", month: "short", day: "numeric"
      });
      dayDiv.innerHTML = `<h4>${dateLabel}</h4>`;
      dayEntries.forEach(l => {
        const med = medicines.find(m => m.id === l.medId);
        const entry = document.createElement("div");
        entry.className = "history-entry";
        if (animate) playEntrance(entry, entryIndex++);
        entry.innerHTML = `
          <span>${escapeHtml(med ? med.name : "Deleted medicine")}${med && med.dosage ? ` — ${escapeHtml(med.dosage)}` : ""}</span>
          <span class="h-time">${formatTime12(toHHMM(l.takenAt))}</span>
        `;
        dayDiv.appendChild(entry);
      });
      container.appendChild(dayDiv);
    });
  }

  // ---------- backup / restore ----------
  $("#export-btn").addEventListener("click", () => {
    const data = { medicines, logs, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medicine-tracker-backup-${todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Backup saved");
  });

  $("#import-btn").addEventListener("click", () => $("#import-file-input").click());

  $("#import-file-input").addEventListener("change", (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      let data;
      try {
        data = JSON.parse(reader.result);
      } catch {
        alert("That file doesn't look like a valid backup.");
        return;
      }
      if (!Array.isArray(data.medicines) || !Array.isArray(data.logs)) {
        alert("That file doesn't look like a valid backup.");
        return;
      }
      const when = data.exportedAt ? new Date(data.exportedAt).toLocaleString() : "the file";
      if (!confirm(`Replace all current medicines and history with the backup from ${when}? This can't be undone.`)) return;

      medicines = data.medicines;
      logs = data.logs;
      saveMedicines(medicines);
      saveLogs(logs);
      renderMedicines(true);
      renderToday(true);
      renderHistory(true);
      showToast("Backup restored");
    };
    reader.readAsText(file);
  });

  // ---------- helpers ----------
  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  let toastTimer = null;
  function showToast(msg) {
    const toast = $("#toast");
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2000);
  }

  // ---------- notifications (best-effort, only while app is open) ----------
  function maybeRequestNotificationPermission() {
    if (!("Notification" in window)) return;
    if (Notification.permission === "default") {
      Notification.requestPermission();
    }
  }

  const notifiedThisSession = new Set();
  function checkDueNotifications() {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const dateStr = todayStr();
    medicines.forEach(med => {
      if (med.scheduleType === "interval") {
        const state = getIntervalState(med);
        if (state.status !== "ready" || !state.last) return;
        const key = `interval-${med.id}-${state.last.id}`;
        if (notifiedThisSession.has(key)) return;
        notifiedThisSession.add(key);
        new Notification("Next dose ready", {
          body: `${med.name}${med.dosage ? " — " + med.dosage : ""} can be taken now`,
          tag: key
        });
        return;
      }
      (med.times || []).forEach(time => {
        const status = getDoseStatus(med.id, time, dateStr);
        const key = `${dateStr}-${med.id}-${time}`;
        if ((status === "due" || status === "overdue") && !notifiedThisSession.has(key)) {
          notifiedThisSession.add(key);
          new Notification("Time for medicine", {
            body: `${med.name}${med.dosage ? " — " + med.dosage : ""} at ${formatTime12(time)}`,
            tag: key
          });
        }
      });
    });
  }

  // ---------- init ----------
  function refreshAll() {
    renderToday();
    if ($("#tab-medicines").classList.contains("active")) renderMedicines();
    if ($("#tab-history").classList.contains("active")) renderHistory();
    checkDueNotifications();
  }

  renderToday(true);
  maybeRequestNotificationPermission();
  setInterval(refreshAll, 30 * 1000);

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").then((reg) => {
      // Chrome throttles automatic update checks to roughly once a day; force one
      // now and periodically while the app is open so new versions arrive quickly.
      reg.update();
      setInterval(() => reg.update(), 60 * 60 * 1000);
    }).catch(() => {});

    let reloadedForUpdate = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloadedForUpdate) return;
      // Don't yank the page out from under her mid-entry; the new version will
      // still be there next time a modal isn't open.
      if (!modal.hidden || !entryModal.hidden) return;
      reloadedForUpdate = true;
      window.location.reload();
    });
  }
})();
