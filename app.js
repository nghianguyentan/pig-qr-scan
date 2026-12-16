import {
  HOUSES, LINES, CELL_MIN, houseRows, cellMax, isFarrowing,
  posOrder, rowSummary,
  parseQR, normalizeTag, posLabel, stepPos, nextRow, prevRow,
  classifyScan, occupant, toggleNote, toCSV,
} from "./core.js";
import * as db from "./db.js";
import {
  t, setLang, getLang, applyStatic, noteLabel, lineLabel, lineShort,
} from "./i18n.js";

const VERSION = "1.3.1";
const $ = (id) => document.getElementById(id);

const DEFAULT_SETTINGS = {
  scanner: "",
  prefixes: ["HWDP", "HWPR", "LXGP1", "HWZD", "HWQH"],
  notes: [
    "Rớt 1 bên tai",
    "Rớt 2 bên tai",
    "2 bên tai khác nhau",
    "Không có thẻ",
    "Thẻ hỏng",
  ],
  sound: true,
  vibrate: true,
  syncUrl:
    "https://script.google.com/macros/s/AKfycby8eFJ8giCECThYCZCkjxWj503IoaPgTBwGH26ioIrAETBAWdOArYDQHuZBRO2RFZWj/exec",
};

// ---------------------------------------------------------------- state
let settings = { ...DEFAULT_SETTINGS };
let deviceId = "";
let sessions = [];
let session = null;
let records = [];          // every record of every session
let pos = { house: "P1", row: "A", cell: 1, end: false };
let dir = 1;               // +1 down, -1 up
let line = LINES[0];       // Chuyền 2 / Chuyền 3
let lastTag = null;        // tag just recorded (card may still be in view)
let lastRecordId = null;
let history = [];          // undo stack: {type:'scan'|'skip', id?, posBefore}
let recent = [];           // {type, tag?, label}
let cooldownUntil = 0;
let warnKey = "", warnAt = 0;

const sessRecs = () =>
  records.filter((r) => r.sessionId === session.id && !r.deleted);

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return "id-" + Date.now().toString(36) + "-" +
    Math.random().toString(36).slice(2, 10);
}

function localISO(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? "+" : "-";
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T` +
    `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}` +
    `${sign}${p(Math.floor(Math.abs(off) / 60))}:${p(Math.abs(off) % 60)}`;
}

function today() {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, "0")}/` +
    `${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

// ------------------------------------------------------------ feedback
let audio = null;
function unlockAudio() {
  if (!audio) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audio = new AC();
  }
  if (audio && audio.state === "suspended") audio.resume();
}

function beep(freq, ms, times = 1, gap = 90) {
  if (!settings.sound || !audio) return;
  for (let i = 0; i < times; i++) {
    const t = audio.currentTime + i * (ms + gap) / 1000;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = "square";
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.25, t);
    g.gain.setValueAtTime(0, t + ms / 1000);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + ms / 1000 + 0.02);
  }
}

function buzz(pattern) {
  if (settings.vibrate && navigator.vibrate) navigator.vibrate(pattern);
}

let toastTimer = 0;
function toast(msg, kind = "info", ms = 1600) {
  const el = $("toast");
  el.textContent = msg;
  el.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.className = "toast"), ms);
}

function flash(kind) {
  const el = $("flash");
  el.className = `flash ${kind}`;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => (el.className = "flash")),
  );
}

function feedback(kind) {
  if (kind === "ok") { beep(1760, 70); buzz(40); flash("ok"); }
  else if (kind === "warn") { beep(880, 120, 2); buzz([80, 60, 80]); flash("warn"); }
  else if (kind === "bad") { beep(330, 260, 3); buzz([300, 100, 300]); flash("bad"); }
  else { beep(1200, 40); buzz(20); }
}

// ------------------------------------------------------------- persist
async function savePos() {
  await db.setMeta("pos", { pos, dir, line, sessionId: session.id });
}

async function saveSessions() {
  await db.setMeta("sessions", sessions);
  await db.setMeta("currentSessionId", session.id);
}

// ------------------------------------------------------------ recording
async function addRecord(tag, method, notes = []) {
  const occ = occupant(sessRecs(), { ...pos, line });
  const rec = {
    id: uuid(),
    sessionId: session.id,
    sessionName: session.name,
    line,
    tag,
    house: pos.house,
    row: pos.row,
    cell: pos.cell,
    method,
    notes,
    memo: "",
    piglets: null,
    time: localISO(),
    scanner: settings.scanner,
    device: deviceId,
    deleted: false,
    synced: false,
    updated: Date.now(),
  };
  await db.putRecord(rec);
  records.push(rec);
  history.push({ type: "scan", id: rec.id, posBefore: { ...pos } });
  recent.push({ type: "scan", id: rec.id });
  lastTag = tag;
  lastRecordId = rec.id;
  pos = stepPos(pos, dir);
  await savePos();
  cooldownUntil = Date.now() + 700;
  if (occ) {
    feedback("warn");
    toast(t("occWarn", { pos: posLabel(rec), tag: occ.tag }),
      "warn", 3500);
  } else {
    feedback("ok");
    toast(t("okScan", { tag, pos: posLabel(rec) }), "ok", 1200);
  }
  render();
  scheduleSync();
  return rec;
}

function warnOnce(key, fn) {
  const now = Date.now();
  if (key === warnKey && now - warnAt < 2500) return;
  warnKey = key;
  warnAt = now;
  fn();
}

function onDecoded(raw) {
  if (Date.now() < cooldownUntil) return;
  if (!$("posModal").hidden || !$("manModal").hidden ||
      !$("editModal").hidden) return;
  const tag = parseQR(raw);
  const c = classifyScan({ tag, records: sessRecs(), lastTag, pos });
  if (c.action === "ignore") return;
  if (c.action === "duplicate") {
    warnOnce("dup:" + tag, () => {
      feedback("bad");
      toast(t("dup", { tag, pos: posLabel(c.prev) }), "bad", 3000);
    });
    return;
  }
  if (c.action === "end") {
    warnOnce("end", () => {
      feedback("bad");
      toast(t("endRow"), "bad", 2500);
    });
    return;
  }
  addRecord(tag, "qr");
}

async function skipCell() {
  if (pos.end) { toast(t("endRow"), "bad"); return; }
  history.push({ type: "skip", posBefore: { ...pos } });
  recent.push({ type: "skip", label: posLabel(pos) });
  toast(t("skipped", { pos: posLabel(pos) }), "info", 900);
  feedback("info");
  pos = stepPos(pos, dir);
  await savePos();
  render();
}

async function undo() {
  const h = history.pop();
  if (!h) { toast(t("nothingUndo"), "info"); return; }
  recent.pop();
  if (h.type === "scan") {
    const r = records.find((x) => x.id === h.id);
    if (r) await removeRecord(r);
    toast(t("undoneScan", { tag: r ? r.tag : "", pos: posLabel(h.posBefore) }),
      "info", 1800);
  } else {
    toast(t("undoneSkip", { pos: posLabel(h.posBefore) }), "info");
  }
  pos = { ...h.posBefore, end: false };
  lastTag = null;
  const live = sessRecs();
  lastRecordId = live.length ? live[live.length - 1].id : null;
  await savePos();
  render();
}

async function removeRecord(r) {
  if (r.syncedOnce || inFlight.has(r.id)) {
    // the server already has it (or is receiving it right now): keep a tombstone so sync deletes it
    r.deleted = true;
    r.synced = false;
    r.updated = Date.now();
    await db.putRecord(r);
  } else {
    records = records.filter((x) => x.id !== r.id);
    await db.deleteRecordHard(r.id);
  }
  scheduleSync();
}

async function updateRecord(r) {
  r.synced = false;
  r.updated = Date.now();
  await db.putRecord(r);
  scheduleSync();
}

// --------------------------------------------------------------- camera
const video = $("video");
let stream = null, track = null, running = false, detector = null;
let worker = null, workerBusy = false, frameId = 0;
const canvas = document.createElement("canvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });
let torchOn = false, wakeLock = null;

async function initDetector() {
  if ("BarcodeDetector" in window) {
    try {
      const f = await window.BarcodeDetector.getSupportedFormats();
      if (f.includes("qr_code")) {
        detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        return;
      }
    } catch (e) { /* fall back */ }
  }
  worker = new Worker("qr-worker.js");
  worker.onmessage = (e) => {
    workerBusy = false;
    if (e.data.text) onDecoded(e.data.text);
  };
}

async function startCamera() {
  unlockAudio();
  if (running) return;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
    });
  } catch (e) {
    toast(t("camFail", { e: e.name || e }), "bad", 4000);
    return;
  }
  video.srcObject = stream;
  await video.play().catch(() => {});
  track = stream.getVideoTracks()[0];
  try {
    const caps = track.getCapabilities ? track.getCapabilities() : {};
    $("btnTorch").hidden = !caps.torch;
    if (caps.focusMode && caps.focusMode.includes("continuous")) {
      track.applyConstraints({ advanced: [{ focusMode: "continuous" }] })
        .catch(() => {});
    }
  } catch (e) { /* optional */ }
  if (!detector && !worker) await initDetector();
  running = true;
  $("camOff").hidden = true;
  $("btnCamPause").textContent = "⏸";
  keepAwake();
  loop();
}

function stopCamera() {
  running = false;
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null; track = null; torchOn = false;
  $("camOff").hidden = false;
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
}

async function keepAwake() {
  try {
    if ("wakeLock" in navigator) {
      wakeLock = await navigator.wakeLock.request("screen");
    }
  } catch (e) { /* not fatal */ }
}

async function loop() {
  if (!running) return;
  if (video.readyState >= 2) {
    if (detector) {
      try {
        const codes = await detector.detect(video);
        if (codes.length) onDecoded(codes[0].rawValue);
      } catch (e) { /* frame not ready */ }
    } else if (worker && !workerBusy) {
      // jsQR cost grows with pixels: decode only the centre square
      // (the aim box), scaled to at most 480 px (~100-160 ms/frame).
      const vw = video.videoWidth, vh = video.videoHeight;
      const side = Math.round(Math.min(vw, vh) * 0.8);
      const sx = Math.round((vw - side) / 2), sy = Math.round((vh - side) / 2);
      const w = Math.min(480, side), h = w;
      canvas.width = w; canvas.height = h;
      ctx.drawImage(video, sx, sy, side, side, 0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h);
      workerBusy = true;
      worker.postMessage(
        { id: ++frameId, width: w, height: h, buffer: img.data.buffer },
        [img.data.buffer],
      );
    }
  }
  if (detector) setTimeout(loop, 60);
  else requestAnimationFrame(loop);
}

async function toggleTorch() {
  if (!track) return;
  torchOn = !torchOn;
  try { await track.applyConstraints({ advanced: [{ torch: torchOn }] }); }
  catch (e) { toast(t("noTorch"), "info"); }
}

// ---------------------------------------------------------- render: scan
function render() {
  const recs = sessRecs();
  $("countNum").textContent = recs.length;
  $("sessionName").textContent = session.name;
  $("posHouse").textContent = pos.house;
  $("posLine").textContent = lineShort(line);
  $("posRowCell").textContent = `${pos.row}${pos.cell}`;
  $("btnPos").classList.toggle("end", !!pos.end);
  $("btnDir").textContent = dir > 0 ? "⬇" : "⬆";
  renderEndBar();
  renderLast();
  renderRecent();
  renderNet();
  if ($("tab-list").classList.contains("active")) renderList();
  if ($("tab-set").classList.contains("active")) renderSettings();
}

function renderEndBar() {
  const bar = $("endBar");
  if (!pos.end) { bar.hidden = true; return; }
  bar.hidden = false;
  $("endText").textContent =
    t("endText", { row: pos.row, house: pos.house });
  const box = $("endBtns");
  box.innerHTML = "";
  const add = (label, fn) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    box.appendChild(b);
  };
  const go = async (house, row, cell, d) => {
    pos = { house, row, cell, end: false };
    dir = d;
    lastTag = null;
    await savePos();
    render();
  };
  const nr = nextRow(pos.house, pos.row);
  const max = cellMax(pos.house);
  if (nr) {
    // zig-zag walk first (A up to 110, then B back down from 110),
    // the order the farm's own stocktake sheet lists crates in
    const up = t("nextRowFrom", { row: nr, cell: max, arrow: "⬆" });
    const down = t("nextRowFrom", { row: nr, cell: 1, arrow: "⬇" });
    const first = dir > 0
      ? [up, () => go(pos.house, nr, max, -1)]
      : [down, () => go(pos.house, nr, CELL_MIN, 1)];
    const second = dir > 0
      ? [down, () => go(pos.house, nr, CELL_MIN, 1)]
      : [up, () => go(pos.house, nr, max, -1)];
    add(...first);
    add(...second);
  } else {
    const hi = HOUSES.indexOf(pos.house);
    const nh = HOUSES[hi + 1];
    if (nh) {
      add(t("nextHouse", { house: nh }), () => go(nh, "A", CELL_MIN, 1));
    }
  }
  add(t("otherPos"), openPosModal);
}

function lastRecord() {
  return records.find((r) => r.id === lastRecordId && !r.deleted) || null;
}

function noteChips(box, rec, onChange) {
  box.innerHTML = "";
  for (const n of settings.notes) {
    const b = document.createElement("button");
    b.className = "chip" + (rec && (rec.notes || []).includes(n) ? " on" : "");
    b.textContent = noteLabel(n);
    b.disabled = !rec;
    b.onclick = () => onChange(n);
    box.appendChild(b);
  }
}

function renderLast() {
  const r = lastRecord();
  $("lastTag").textContent = r ? r.tag : "—";
  $("lastPos").textContent = r
    ? `${lineShort(r.line)} ${posLabel(r)}` +
      (r.method === "manual" ? t("manualTag") : "") : "";
  const box = $("quickNotes");
  noteChips(box, r, async (n) => {
    r.notes = toggleNote(r.notes, n);
    await updateRecord(r);
    feedback("info");
    renderLast();
  });
  const more = document.createElement("button");
  more.className = "chip add";
  more.textContent = t("moreNote");
  more.disabled = !r;
  more.onclick = async () => {
    const txt = prompt(t("notePrompt", { tag: r.tag, pos: posLabel(r) }),
      r.memo || "");
    if (txt === null) return;
    r.memo = txt.trim();
    await updateRecord(r);
    renderLast();
  };
  box.appendChild(more);
  renderPiglets(r);
  if (r && r.memo) {
    const m = document.createElement("div");
    m.className = "memo";
    m.textContent = "📝 " + r.memo;
    box.appendChild(m);
  }
}

// Farrowing houses: piglet count for the sow just scanned, one tap.
// Scanning never waits for it; it can be set or changed any time.
function renderPiglets(r) {
  const box = $("pigletBox");
  if (!r || !isFarrowing(r.house)) { box.hidden = true; return; }
  box.hidden = false;
  $("pigletHead").textContent = r.piglets == null
    ? t("pigletAsk", { tag: r.tag }) : t("pigletSet", { n: r.piglets });
  const grid = $("pigletGrid");
  grid.innerHTML = "";
  for (let n = 0; n <= 20; n++) {
    const b = document.createElement("button");
    b.textContent = noteLabel(n);
    b.className = r.piglets === n ? "on" : "";
    b.onclick = async () => {
      r.piglets = r.piglets === n ? null : n;
      await updateRecord(r);
      feedback("info");
      renderLast();
      renderRecent();
    };
    grid.appendChild(b);
  }
}

function renderRecent() {
  const ol = $("recentList");
  ol.innerHTML = "";
  for (const ev of recent.slice(-6).reverse()) {
    const li = document.createElement("li");
    if (ev.type === "skip") {
      li.className = "skip";
      li.innerHTML = `<span></span><span class="p"></span>`;
      li.querySelector("span").textContent = t("emptyCell");
      li.querySelector(".p").textContent = ev.label;
    } else {
      const r = records.find((x) => x.id === ev.id);
      if (!r || r.deleted) continue;
      li.innerHTML = `<span class="t"></span><span class="p"></span>`;
      li.querySelector(".t").textContent =
        r.tag + (r.method === "manual" ? " ⌨" : "") +
        (r.piglets != null ? t("pigletShort", { n: r.piglets }) : "") +
        ((r.notes || []).length || r.memo ? " 📝" : "");
      li.querySelector(".p").textContent = posLabel(r);
      li.onclick = () => openEdit(r);
    }
    ol.appendChild(li);
  }
}

// ---------------------------------------------------------- position UI
let draft = null, cellTyping = false;

function openPosModal() {
  draft = { house: pos.house, row: pos.row, cell: pos.cell, dir, line };
  cellTyping = false;
  renderPosModal();
  $("posModal").hidden = false;
}

function renderPosModal() {
  const ls = $("lineSeg");
  ls.innerHTML = "";
  for (const l of LINES) {
    const b = document.createElement("button");
    b.textContent = lineLabel(l);
    b.className = draft.line === l ? "on" : "";
    b.onclick = () => { draft.line = l; renderPosModal(); };
    ls.appendChild(b);
  }
  const hs = $("houseSeg");
  hs.innerHTML = "";
  for (const h of HOUSES) {
    const b = document.createElement("button");
    b.textContent = h;
    b.className = draft.house === h ? "on" : "";
    b.onclick = () => {
      draft.house = h;
      if (!houseRows(h).includes(draft.row)) draft.row = "A";
      draft.cell = clampCell(draft.cell);
      renderPosModal();
    };
    hs.appendChild(b);
  }
  const rg = $("rowGrid");
  rg.innerHTML = "";
  for (const r of houseRows(draft.house)) {
    const b = document.createElement("button");
    b.textContent = r;
    b.className = draft.row === r ? "on" : "";
    b.onclick = () => { draft.row = r; renderPosModal(); };
    rg.appendChild(b);
  }
  $("cellNum").textContent = draft.cell;
  $("cellMaxHint").textContent = t("cellRange", { n: cellMax(draft.house) });
  const mx = cellMax(draft.house);
  $("dirSeg").children[0].textContent = t("dirDown", { a: 1, b: mx });
  $("dirSeg").children[1].textContent = t("dirUp", { a: 1, b: mx });
  for (const b of $("dirSeg").children) {
    b.className = Number(b.dataset.dir) === draft.dir ? "on" : "";
  }
}

function clampCell(n) {
  return Math.max(CELL_MIN, Math.min(cellMax(draft.house), n));
}

function buildPosKeypad() {
  const kp = $("posKeypad");
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "1↺"];
  for (const k of keys) {
    const b = document.createElement("button");
    b.textContent = k === "1↺" ? t("cellOne") : k;
    if (k === "1↺") b.dataset.i18n = "cellOne";
    if (k === "⌫" || k === "1↺") b.className = "fn";
    b.onclick = () => {
      if (k === "⌫") {
        const s = String(draft.cell).slice(0, -1);
        draft.cell = s ? Number(s) : CELL_MIN;
        cellTyping = true;
      } else if (k === "1↺") {
        draft.cell = CELL_MIN; cellTyping = false;
      } else {
        const s = (cellTyping ? String(draft.cell) : "") + k;
        let n = Number(s);
        if (n > cellMax(draft.house)) n = Number(k);
        draft.cell = clampCell(n || CELL_MIN);
        cellTyping = true;
      }
      renderPosModal();
    };
    kp.appendChild(b);
  }
  document.querySelectorAll(".cellset .step").forEach((b) => {
    b.onclick = () => {
      draft.cell = clampCell(draft.cell + Number(b.dataset.d));
      cellTyping = false;
      renderPosModal();
    };
  });
  for (const b of $("dirSeg").children) {
    b.onclick = () => { draft.dir = Number(b.dataset.dir); renderPosModal(); };
  }
  $("posCancel").onclick = () => ($("posModal").hidden = true);
  $("posOk").onclick = async () => {
    pos = { house: draft.house, row: draft.row, cell: draft.cell, end: false };
    dir = draft.dir;
    line = draft.line;
    lastTag = null;
    await savePos();
    $("posModal").hidden = true;
    toast(t("startFrom", { line: lineLabel(line), pos: posLabel(pos),
      arrow: dir > 0 ? "⬇" : "⬆" }),
      "info");
    render();
  };
}

async function toggleDir() {
  dir = -dir;
  if (pos.end) pos = stepPos({ ...pos, end: false }, dir);
  await savePos();
  toast(dir > 0 ? t("dirDownToast") : t("dirUpToast"),
    "info", 1000);
  render();
}

// --------------------------------------------------------- manual entry
let man = { prefix: "", digits: "", notes: [], custom: false };

function openManual() {
  if (pos.end) { toast(t("endRow"), "bad"); return; }
  man = { prefix: man.prefix || settings.prefixes[0] || "", digits: "",
    notes: [], custom: man.custom };
  // The typed box keeps last time's custom prefix; a chip clears it.
  $("manCustom").value = man.custom ? man.prefix : "";
  $("manPos").textContent = posLabel(pos);
  renderManual();
  $("manModal").hidden = false;
}

function manTag() {
  return normalizeTag(man.prefix + man.digits);
}

function renderManual(err) {
  const pb = $("prefixBox");
  pb.innerHTML = "";
  for (const p of settings.prefixes) {
    const b = document.createElement("button");
    b.textContent = p;
    b.className = !man.custom && man.prefix === p ? "on" : "";
    b.onclick = () => {
      man.prefix = !man.custom && man.prefix === p ? "" : p;
      man.custom = false;
      $("manCustom").value = "";
      renderManual();
    };
    pb.appendChild(b);
  }
  const d = $("manDisp");
  d.textContent = manTag() || " ";
  d.style.borderColor = err ? "var(--red)" : "";
  d.style.color = err ? "var(--red)" : "";
  const nb = $("manNotes");
  nb.innerHTML = "";
  for (const n of settings.notes) {
    const b = document.createElement("button");
    b.className = "chip" + (man.notes.includes(n) ? " on" : "");
    b.textContent = noteLabel(n);
    b.onclick = () => { man.notes = toggleNote(man.notes, n); renderManual(); };
    nb.appendChild(b);
  }
}

function buildManKeypad() {
  const kp = $("manKeypad");
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"];
  for (const k of keys) {
    const b = document.createElement("button");
    b.textContent = k;
    if (k === "C" || k === "⌫") b.className = "fn";
    b.onclick = () => {
      if (k === "⌫") man.digits = man.digits.slice(0, -1);
      else if (k === "C") man.digits = "";
      else if (man.digits.length < 12) man.digits += k;
      feedback("tap");
      renderManual();
    };
    kp.appendChild(b);
  }
  $("manCustom").oninput = () => {
    const v = normalizeTag($("manCustom").value);
    man.custom = !!v;
    man.prefix = v;
    renderManual();
  };
  $("manCancel").onclick = () => ($("manModal").hidden = true);
  $("manOk").onclick = async () => {
    const tag = manTag();
    if (!man.digits && !man.custom) {
      toast(t("noDigits"), "bad"); return;
    }
    const c = classifyScan({ tag, records: sessRecs(), lastTag: null, pos });
    if (c.action === "duplicate") {
      feedback("bad");
      renderManual(true);
      alert(t("dupAlert", { tag, pos: posLabel(c.prev) }));
      return;
    }
    if (c.action === "end") { toast(t("endRow"), "bad"); return; }
    $("manModal").hidden = true;
    await addRecord(tag, "manual", man.notes.slice());
  };
}

// ------------------------------------------------------------- list tab
function listFilter() {
  return {
    line: $("filterLine").value,
    house: $("filterHouse").value,
    row: $("filterRow").value,
  };
}

function renderRowSummary(recs, f) {
  const box = $("rowSum");
  box.innerHTML = "";
  if (!f.house) { box.hidden = true; return; }
  box.hidden = false;
  const lineTxt = f.line ? lineLabel(f.line) : t("allLines");
  if (!f.row) {
    // whole house: one tappable count per row
    const head = document.createElement("div");
    head.className = "rsHead";
    head.textContent = t("houseTap", { house: f.house, line: lineTxt });
    box.appendChild(head);
    const grid = document.createElement("div");
    grid.className = "rsGrid";
    let total = 0;
    for (const r of houseRows(f.house)) {
      const s = rowSummary(recs, f.house, r);
      total += s.pigs;
      const b = document.createElement("button");
      b.innerHTML = `<b>${r}</b><span>${s.pigs}</span>`;
      if (s.conflicts) b.className = "warn";
      b.onclick = () => { $("filterRow").value = r; renderList(); };
      grid.appendChild(b);
    }
    box.appendChild(grid);
    const foot = document.createElement("div");
    foot.className = "rsFoot";
    foot.textContent = t("houseTotal", { house: f.house, n: total });
    box.appendChild(foot);
    return;
  }
  const s = rowSummary(recs, f.house, f.row);
  box.innerHTML =
    `<div class="rsHead"></div><div class="rsBig"></div>` +
    `<div class="rsFoot"></div>`;
  box.querySelector(".rsHead").textContent =
    t("rowHead", { house: f.house, row: f.row, line: lineTxt });
  box.querySelector(".rsBig").textContent = t("rowBig", { n: s.pigs });
  const parts = [
    t("cellsUsed", { a: s.cellsUsed, b: s.cellsTotal }),
    t("cellsFree", { n: s.cellsTotal - s.cellsUsed }),
  ];
  if (s.manual) parts.push(t("nManual", { n: s.manual }));
  if (s.conflicts) parts.push(t("nConflict", { n: s.conflicts }));
  if (isFarrowing(f.house)) {
    parts.push(t("pigletsSum",
      { n: s.piglets, a: s.pigletsCounted, b: s.pigs }));
  }
  box.querySelector(".rsFoot").textContent = parts.join(" · ");
}

function renderList() {
  const q = normalizeTag($("search").value);
  const f = listFilter();
  const recs = sessRecs().filter((r) => !f.line || r.line === f.line);
  const key = (r) => `${r.line || ""}|${posLabel(r)}`;
  const cellCount = {};
  for (const r of recs) cellCount[key(r)] = (cellCount[key(r)] || 0) + 1;
  renderRowSummary(recs, f);
  const shown = recs
    .filter((r) => !f.house || r.house === f.house)
    .filter((r) => !f.row || r.row === f.row)
    .filter((r) => !q || r.tag.includes(q) ||
      `${r.row}${r.cell}` === q || posLabel(r).replace("-", "") === q)
    .sort((a, b) => posOrder(a) - posOrder(b));
  const manual = recs.filter((r) => r.method === "manual").length;
  const noted = recs.filter((r) => (r.notes || []).length || r.memo).length;
  const conflicts = Object.values(cellCount).filter((n) => n > 1).length;
  $("listSum").textContent =
    t("listSum", { n: recs.length, m: manual, k: noted }) +
    (conflicts ? t("listConflicts", { n: conflicts }) : "") +
    (shown.length !== recs.length ? t("listShown", { n: shown.length }) : "");
  const ul = $("rList");
  ul.innerHTML = "";
  for (const r of shown.slice(0, 600)) {
    const li = document.createElement("li");
    if (cellCount[key(r)] > 1) li.className = "conflict";
    li.innerHTML =
      '<span class="p"></span><span class="t"></span><span class="s"></span>' +
      '<span class="m"></span><span class="n"></span>';
    li.querySelector(".p").textContent = `${r.row}${r.cell}`;
    li.querySelector(".t").textContent =
      r.tag + (r.piglets != null ? ` · ${r.piglets} con` : "");
    li.querySelector(".s").textContent = r.synced ? t("synced") : t("unsynced");
    li.querySelector(".m").textContent =
      `${lineLabel(r.line)} · ${r.house} · ${r.time.slice(11, 16)} ` +
      `${r.time.slice(8, 10)}/${r.time.slice(5, 7)}` +
      (r.method === "manual" ? t("manualTag") : "");
    const notes = [...(r.notes || []).map(noteLabel), r.memo]
      .filter(Boolean).join(" · ");
    li.querySelector(".n").textContent = notes ? "📝 " + notes : "";
    li.onclick = () => openEdit(r);
    ul.appendChild(li);
  }
}

function fillRowSelect(sel, house, allLabel) {
  sel.innerHTML = "";
  if (allLabel) sel.add(new Option(allLabel, ""));
  for (const r of houseRows(house || "P1")) {
    sel.add(new Option(t("row", { r }), r));
  }
}

function fillFilterOptions() {
  const fl = $("filterLine"), fh = $("filterHouse"), fr = $("filterRow");
  const keep = [fl.value, fh.value, fr.value];
  fl.innerHTML = "";
  fl.add(new Option(t("allLines"), ""));
  for (const l of LINES) fl.add(new Option(lineLabel(l), l));
  fh.innerHTML = "";
  fh.add(new Option(t("allHouses"), ""));
  for (const h of HOUSES) fh.add(new Option(t("house", { h }), h));
  fl.value = keep[0];
  fh.value = keep[1];
  fillRowSelect(fr, fh.value, t("allRows"));
  fr.value = keep[2];
  fr.disabled = !fh.value;
}

function fillEditLines() {
  const sel = $("editLine");
  const keep = sel.value;
  sel.innerHTML = "";
  for (const l of LINES) sel.add(new Option(lineLabel(l), l));
  if (keep) sel.value = keep;
}

// Language button: everything on screen is rebuilt in the new language.
async function switchLang() {
  setLang(getLang() === "vi" ? "zh" : "vi");
  await db.setMeta("lang", getLang());
  applyStatic();
  $("ver").textContent = t("version", { v: VERSION });
  fillFilterOptions();
  fillEditLines();
  if (!$("posModal").hidden) renderPosModal();
  if (!$("manModal").hidden) renderManual();
  if (!$("editModal").hidden) renderEditNotes();
  render();
}

function buildRowFilter() {
  fillFilterOptions();
  const fl = $("filterLine");
  const fh = $("filterHouse");
  fl.onchange = renderList;
  fh.onchange = () => {
    fillRowSelect($("filterRow"), fh.value, t("allRows"));
    $("filterRow").disabled = !fh.value;
    renderList();
  };
  $("filterRow").onchange = renderList;
  $("search").oninput = renderList;
}

// --------------------------------------------------------- edit record
let editing = null, editNotes = [];

function openEdit(r) {
  editing = r;
  editNotes = (r.notes || []).slice();
  $("editTag").value = r.tag;
  $("editLine").value = r.line || LINES[0];
  $("editHouse").value = r.house;
  fillRowSelect($("editRow"), r.house);
  $("editRow").value = r.row;
  $("editCell").value = r.cell;
  $("editPiglets").value = r.piglets == null ? "" : r.piglets;
  $("editPigletsBox").hidden = !isFarrowing(r.house);
  $("editFree").value = r.memo || "";
  renderEditNotes();
  $("editModal").hidden = false;
}

function renderEditNotes() {
  const box = $("editNotes");
  box.innerHTML = "";
  for (const n of settings.notes) {
    const b = document.createElement("button");
    b.className = "chip" + (editNotes.includes(n) ? " on" : "");
    b.textContent = noteLabel(n);
    b.onclick = () => { editNotes = toggleNote(editNotes, n); renderEditNotes(); };
    box.appendChild(b);
  }
}

function buildEdit() {
  fillEditLines();
  for (const h of HOUSES) $("editHouse").add(new Option(h, h));
  $("editHouse").onchange = () => {
    const h = $("editHouse").value;
    const keep = $("editRow").value;
    fillRowSelect($("editRow"), h);
    if (houseRows(h).includes(keep)) $("editRow").value = keep;
    $("editPigletsBox").hidden = !isFarrowing(h);
  };
  $("editCancel").onclick = () => ($("editModal").hidden = true);
  $("editDelete").onclick = async () => {
    if (!confirm(t("confirmDel", { tag: editing.tag, pos: posLabel(editing) }))) {
      return;
    }
    await removeRecord(editing);
    if (lastRecordId === editing.id) lastRecordId = null;
    if (lastTag === editing.tag) lastTag = null;
    $("editModal").hidden = true;
    render();
  };
  $("editOk").onclick = async () => {
    const tag = normalizeTag($("editTag").value);
    const house = $("editHouse").value;
    const cell = Number($("editCell").value);
    const max = cellMax(house);
    if (!tag) { alert(t("tagEmpty")); return; }
    if (!Number.isInteger(cell) || cell < CELL_MIN || cell > max) {
      alert(t("cellRangeErr", { house, max }));
      return;
    }
    const pv = $("editPiglets").value.trim();
    const piglets = isFarrowing(house) && pv !== "" ? Number(pv) : null;
    if (piglets != null && !(Number.isInteger(piglets) && piglets >= 0)) {
      alert(t("pigletErr"));
      return;
    }
    const dup = sessRecs().find((x) => x.id !== editing.id && x.tag === tag);
    if (dup && !confirm(t("dupConfirm", { tag, pos: posLabel(dup) }))) return;
    Object.assign(editing, {
      tag,
      line: $("editLine").value,
      house,
      row: $("editRow").value,
      cell,
      piglets,
      notes: editNotes.slice(),
      memo: $("editFree").value.trim(),
    });
    await updateRecord(editing);
    $("editModal").hidden = true;
    render();
  };
}

// ------------------------------------------------------ sessions/settings
function newSessionObj(name) {
  return { id: uuid(), name: name || t("sessionDefault", { d: today() }), created: localISO() };
}

function renderSettings() {
  const recs = sessRecs();
  $("sessionInfo").textContent =
    t("sessionNow", { name: session.name, n: recs.length });
  const sel = $("sessionSelect");
  sel.innerHTML = "";
  for (const s of [...sessions].reverse()) {
    const n = records.filter((r) => r.sessionId === s.id && !r.deleted).length;
    sel.add(new Option(t("sessionOpt", { name: s.name, n }), s.id, false,
      s.id === session.id));
  }
  const pending = records.filter((r) => !r.synced).length;
  $("syncInfo").textContent = pending
    ? t("pendingN", { n: pending }) : t("allSent");
  $("scannerName").value = settings.scanner;
  $("prefixes").value = settings.prefixes.join(", ");
  $("noteList").value = settings.notes.join(", ");
  $("optSound").checked = settings.sound;
  $("optVibrate").checked = settings.vibrate;
  $("syncUrl").value = settings.syncUrl;
}

const splitList = (s) =>
  s.split(/[,，]/).map((x) => x.trim()).filter(Boolean);

function buildSettings() {
  $("btnSaveSettings").onclick = async () => {
    settings.scanner = $("scannerName").value.trim();
    settings.prefixes = splitList($("prefixes").value).map(normalizeTag);
    settings.notes = splitList($("noteList").value);
    settings.sound = $("optSound").checked;
    settings.vibrate = $("optVibrate").checked;
    settings.syncUrl = $("syncUrl").value.trim();
    await db.setMeta("settings", settings);
    toast(t("settingsSaved"), "ok");
    render();
  };
  $("btnNewSession").onclick = async () => {
    const name = $("newSessionName").value.trim();
    if (!confirm(t("confirmNewSession",
      { name: name || t("sessionDefault", { d: today() }) }))) return;
    session = newSessionObj(name);
    sessions.push(session);
    resetRun();
    await saveSessions();
    await savePos();
    $("newSessionName").value = "";
    render();
    toast(t("sessionCreated"), "ok");
  };
  $("sessionSelect").onchange = async (e) => {
    const s = sessions.find((x) => x.id === e.target.value);
    if (!s) return;
    session = s;
    resetRun();
    await saveSessions();
    render();
  };
  $("btnSync").onclick = () => syncNow(true);
  $("btnExport").onclick = exportCSV;
}

function resetRun() {
  history = [];
  lastTag = null;
  const live = sessRecs();
  lastRecordId = live.length ? live[live.length - 1].id : null;
  recent = live.slice(-6).map((r) => ({ type: "scan", id: r.id }));
}

async function exportCSV() {
  const csv = toCSV(sessRecs());
  const safe = session.name.replace(/[^\p{L}\p{N}_-]+/gu, "_");
  const name = `quet_heo_${safe}.csv`;
  const file = new File([csv], name, { type: "text/csv" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ----------------------------------------------------------------- sync
let syncing = false, syncTimer = 0;
const inFlight = new Set();   // ids inside the POST being sent now

function renderNet() {
  const el = $("netStatus");
  const pending = records.filter((r) => !r.synced).length;
  el.className = "net";
  if (!navigator.onLine) {
    el.classList.add("off");
    el.textContent = pending ? t("netOffN", { n: pending }) : t("netOff");
  } else if (pending) {
    el.classList.add("pending");
    el.textContent = syncing ? t("sending") : t("pendingShort", { n: pending });
  } else {
    el.textContent = t("netOk");
  }
}

function scheduleSync() {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => syncNow(false), 8000);
}

async function syncNow(manual) {
  renderNet();
  if (syncing) return;
  const batch = records.filter((r) => !r.synced);
  if (!batch.length) { if (manual) toast(t("nothingToSend"), "info"); return; }
  if (!settings.syncUrl) {
    if (manual) toast(t("noUrl"), "bad", 3000);
    return;
  }
  if (!navigator.onLine) {
    if (manual) toast(t("offlineKept"), "warn");
    return;
  }
  syncing = true;
  renderNet();
  const sent = batch.map((r) => ({ id: r.id, updated: r.updated }));
  for (const s of sent) inFlight.add(s.id);
  try {
    const res = await fetch(settings.syncUrl, {
      method: "POST",
      // text/plain avoids a CORS preflight (Google Apps Script needs this)
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        app: "pig_qr_scan",
        version: VERSION,
        device: deviceId,
        records: batch.map(({ synced, syncedOnce, ...r }) => r),
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.ok) throw new Error(body.error || `HTTP ${res.status}`);
    for (const s of sent) {
      const r = records.find((x) => x.id === s.id);
      if (!r) continue;
      r.syncedOnce = true;           // the server has a row for it now
      if (r.updated === s.updated) r.synced = true; // else edited meanwhile
      await db.putRecord(r);
    }
    if (manual) toast(t("sentN", { n: sent.length }), "ok");
  } catch (e) {
    if (manual) toast(t("sendErr", { e: e.message }), "bad", 4000);
  } finally {
    syncing = false;
    inFlight.clear();
    render();
  }
}

// ----------------------------------------------------------------- tabs
function showTab(name) {
  document.querySelectorAll(".tab").forEach((t) =>
    t.classList.toggle("active", t.id === `tab-${name}`));
  document.querySelectorAll(".tabs button").forEach((b) =>
    b.classList.toggle("active", b.dataset.tab === name));
  if (name === "scan") { if (wasRunning) startCamera(); }
  else { wasRunning = running || wasRunning; if (running) stopCamera(); }
  render();
}
let wasRunning = false;

// ----------------------------------------------------------------- boot
async function boot() {
  setLang((await db.getMeta("lang")) || "vi");
  applyStatic();
  $("ver").textContent = t("version", { v: VERSION });
  settings = { ...DEFAULT_SETTINGS, ...((await db.getMeta("settings")) || {}) };
  if (!settings.syncUrl) settings.syncUrl = DEFAULT_SETTINGS.syncUrl;
  // Once per phone, add the prefixes introduced in v1.3.0 to whatever
  // list it saved before (edited or not). Done once, so a prefix the
  // user later deletes in Cài đặt stays deleted.
  if (!(await db.getMeta("prefixesV13"))) {
    for (const p of ["HWZD", "HWQH"]) {
      if (!settings.prefixes.includes(p)) settings.prefixes.push(p);
    }
    await db.setMeta("settings", settings);
    await db.setMeta("prefixesV13", true);
  }
  deviceId = (await db.getMeta("deviceId")) || uuid();
  await db.setMeta("deviceId", deviceId);
  sessions = (await db.getMeta("sessions")) || [];
  const curId = await db.getMeta("currentSessionId");
  session = sessions.find((s) => s.id === curId) || sessions[sessions.length - 1];
  if (!session) {
    session = newSessionObj();
    sessions.push(session);
    await saveSessions();
  }
  records = (await db.allRecords()) || [];
  records.sort((a, b) => (a.time < b.time ? -1 : 1));
  const saved = await db.getMeta("pos");
  if (saved && saved.pos) {
    pos = saved.pos;
    dir = saved.dir || 1;
    if (LINES.includes(saved.line)) line = saved.line;
  }
  resetRun();

  buildPosKeypad();
  buildManKeypad();
  buildRowFilter();
  buildEdit();
  buildSettings();

  $("btnCamStart").onclick = () => { wasRunning = true; startCamera(); };
  $("btnCamPause").onclick = () => {
    if (running) { wasRunning = false; stopCamera(); }
    else { wasRunning = true; startCamera(); }
  };
  $("btnTorch").onclick = toggleTorch;
  $("btnLang").onclick = switchLang;
  $("btnPos").onclick = openPosModal;
  $("btnDir").onclick = toggleDir;
  $("btnSkip").onclick = () => { unlockAudio(); skipCell(); };
  $("btnManual").onclick = () => { unlockAudio(); openManual(); };
  $("btnUndo").onclick = undo;
  document.querySelectorAll(".tabs button").forEach((b) =>
    (b.onclick = () => showTab(b.dataset.tab)));

  window.addEventListener("online", () => { render(); syncNow(false); });
  window.addEventListener("offline", render);
  setInterval(() => syncNow(false), 60000);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (running) { stopCamera(); wasRunning = true; }
    } else if (wasRunning && $("tab-scan").classList.contains("active")) {
      startCamera();
    }
  });

  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  render();
  syncNow(false);
}

boot();
