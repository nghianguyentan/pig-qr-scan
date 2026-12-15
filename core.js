// Pure logic, no DOM: QR parsing, barn positions, duplicate rules.
// Imported by app.js in the browser and by test/core.test.mjs in node.

export const LINES = ["Chuyền 2", "Chuyền 3"];

// Barn layout, taken from the farm's own stocktake workbook:
// gestation houses P1/P2 = rows A-L x crates 1-110,
// farrowing houses C1-C10 = rows A-D x crates 1-15.
const GESTATION = { rows: "ABCDEFGHIJKL".split(""), max: 110 };
const FARROWING = { rows: "ABCD".split(""), max: 15 };
export const HOUSES = [
  "P1", "P2",
  "C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9", "C10",
];
export const CELL_MIN = 1;

export function isFarrowing(house) {
  return /^C\d+$/.test(house || "");
}

function layout(house) {
  return isFarrowing(house) ? FARROWING : GESTATION;
}

export const houseRows = (house) => layout(house).rows;
export const cellMax = (house) => layout(house).max;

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
    houseRows(pos.house).includes(pos.row) &&
    Number.isInteger(pos.cell) &&
    pos.cell >= CELL_MIN &&
    pos.cell <= cellMax(pos.house)
  );
}

export function posLabel(pos) {
  if (!pos) return "—";
  return `${pos.house}-${pos.row}${pos.cell}`;
}

// dir: +1 = down (A1 -> A2), -1 = up (A110 -> A109).
// Moving past either end of a row does not wrap: the position is
// flagged end=true so the scanner refuses until a new row is chosen.
export function stepPos(pos, dir) {
  const cell = pos.cell + (dir < 0 ? -1 : 1);
  if (cell < CELL_MIN || cell > cellMax(pos.house)) {
    return { ...pos, end: true };
  }
  return { house: pos.house, row: pos.row, cell, end: false };
}

export function nextRow(house, row) {
  const rows = houseRows(house);
  const i = rows.indexOf(row);
  return i >= 0 && i < rows.length - 1 ? rows[i + 1] : null;
}

export function prevRow(house, row) {
  const rows = houseRows(house);
  const i = rows.indexOf(row);
  return i > 0 ? rows[i - 1] : null;
}

// Sort key that follows the barn layout: house, row, crate.
export function posOrder(r) {
  return HOUSES.indexOf(r.house) * 100000 +
    houseRows(r.house).indexOf(r.row) * 1000 + r.cell;
}

// Counts for one house row, used by the list filter so the scanned
// count can be checked against the pigs actually standing there.
export function rowSummary(records, house, row) {
  const recs = records.filter(
    (r) => !r.deleted && r.house === house && r.row === row,
  );
  const cells = new Set(recs.map((r) => r.cell));
  return {
    pigs: recs.length,
    cellsUsed: cells.size,
    cellsTotal: cellMax(house),
    conflicts: recs.length - cells.size,
    manual: recs.filter((r) => r.method === "manual").length,
    piglets: recs.reduce((s, r) => s + (Number(r.piglets) || 0), 0),
    pigletsCounted: recs.filter((r) => r.piglets != null).length,
  };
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
      (r.line || "") === (pos.line || "") &&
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
  "chuyen",
  "so_tai",
  "nha",
  "day",
  "o",
  "so_heo_con",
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
        r.line || "",
        r.tag,
        r.house,
        r.row,
        r.cell,
        r.piglets == null ? "" : r.piglets,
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
