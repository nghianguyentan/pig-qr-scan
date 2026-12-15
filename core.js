// Pure logic, no DOM: QR parsing, barn positions, duplicate rules.
// Imported by app.js in the browser and by test/core.test.mjs in node.

export const HOUSES = ["P1", "P2"];
export const ROWS = "ABCDEFGHIJKL".split("");
export const CELL_MIN = 1;
export const CELL_MAX = 108;

// A QR card reads like: "HWDP12345","xxx","xxx",...
// Only the part before the first comma is the ear tag.
export function parseQR(text) {
  if (typeof text !== "string") return "";
  const first = text.replace(/^﻿/, "").split(/[,，]/)[0];
  return normalizeTag(first);
}

export function normalizeTag(tag) {
  return String(tag || "")
    .replace(/["'“”‘’]/g, "")
    .replace(/\s+/g, "")
    .toUpperCase();
}

export function isValidPos(pos) {
  return (
    !!pos &&
    HOUSES.includes(pos.house) &&
    ROWS.includes(pos.row) &&
    Number.isInteger(pos.cell) &&
    pos.cell >= CELL_MIN &&
    pos.cell <= CELL_MAX
  );
}

export function posLabel(pos) {
  if (!pos) return "—";
  return `${pos.house}-${pos.row}${pos.cell}`;
}

// dir: +1 = down (A1 -> A2), -1 = up (A108 -> A107).
// Moving past either end of a row does not wrap: the position is
// flagged end=true so the scanner refuses until a new row is chosen.
export function stepPos(pos, dir) {
  const cell = pos.cell + (dir < 0 ? -1 : 1);
  if (cell < CELL_MIN || cell > CELL_MAX) {
    return { ...pos, end: true };
  }
  return { house: pos.house, row: pos.row, cell, end: false };
}

export function nextRow(row) {
  const i = ROWS.indexOf(row);
  return i >= 0 && i < ROWS.length - 1 ? ROWS[i + 1] : null;
}

export function prevRow(row) {
  const i = ROWS.indexOf(row);
  return i > 0 ? ROWS[i - 1] : null;
}

// What to do with a freshly decoded tag.
//   ignore    – same tag as the record just made (card still in view)
//   duplicate – tag already recorded earlier in this session
//   end       – position is past the end of the row
//   ok        – record it
export function classifyScan({ tag, records, lastTag, pos }) {
  if (!tag) return { action: "ignore" };
  if (tag === lastTag) return { action: "ignore" };
  const prev = records.find((r) => !r.deleted && r.tag === tag);
  if (prev) return { action: "duplicate", prev };
  if (!pos || pos.end || !isValidPos(pos)) return { action: "end" };
  return { action: "ok" };
}

// Another live record already sitting on this cell (pointer may be off).
export function occupant(records, pos) {
  return records.find(
    (r) =>
      !r.deleted &&
      r.house === pos.house &&
      r.row === pos.row &&
      r.cell === pos.cell,
  );
}

export function toggleNote(notes, note) {
  const list = Array.isArray(notes) ? notes.slice() : [];
  const i = list.indexOf(note);
  if (i >= 0) list.splice(i, 1);
  else list.push(note);
  return list;
}

function csvCell(v) {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const CSV_HEADER = [
  "so_tai",
  "nha",
  "day",
  "o",
  "vi_tri",
  "cach_nhap",
  "ghi_chu",
  "thoi_gian",
  "nguoi_quet",
  "dot_quet",
  "id",
];

export function toCSV(records) {
  const rows = records
    .filter((r) => !r.deleted)
    .map((r) =>
      [
        r.tag,
        r.house,
        r.row,
        r.cell,
        posLabel(r),
        r.method === "manual" ? "nhap_tay" : "qr",
        [...(r.notes || []), r.memo].filter(Boolean).join("; "),
        r.time,
        r.scanner || "",
        r.sessionName || "",
        r.id,
      ]
        .map(csvCell)
        .join(","),
    );
  // BOM so Excel opens Vietnamese text correctly.
  return "﻿" + [CSV_HEADER.join(","), ...rows].join("\r\n");
}
