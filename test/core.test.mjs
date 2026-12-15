import test from "node:test";
import assert from "node:assert/strict";
import {
  parseQR, normalizeTag, stepPos, classifyScan, occupant,
  toggleNote, toCSV, nextRow, posLabel, cellMax, houseRows,
  isFarrowing, rowSummary, posOrder, isValidPos,
} from "../core.js";

test("parseQR keeps only the part before the first comma", () => {
  assert.equal(parseQR('"HWDP12345","LX","2026-01-02"'), "HWDP12345");
  assert.equal(parseQR("HWPR778,abc,def"), "HWPR778");
  assert.equal(parseQR(" lxgp1 0042 ,x"), "LXGP10042");
  assert.equal(parseQR("﻿HWDP1"), "HWDP1");
  assert.equal(parseQR("HWDP9，中文"), "HWDP9");
  assert.equal(parseQR(""), "");
  assert.equal(parseQR(null), "");
});

test("down from A1 goes to A2, up from A110 goes to A109", () => {
  assert.deepEqual(stepPos({ house: "P1", row: "A", cell: 1 }, 1),
    { house: "P1", row: "A", cell: 2, end: false });
  assert.deepEqual(stepPos({ house: "P1", row: "A", cell: 110 }, -1),
    { house: "P1", row: "A", cell: 109, end: false });
});

test("stepping past either end of the row flags end, no wrap", () => {
  assert.equal(stepPos({ house: "P2", row: "L", cell: 110 }, 1).end, true);
  assert.equal(stepPos({ house: "P2", row: "L", cell: 1 }, -1).end, true);
  assert.equal(stepPos({ house: "C3", row: "D", cell: 15 }, 1).end, true);
  assert.equal(stepPos({ house: "C3", row: "D", cell: 14 }, 1).end, false);
  assert.equal(nextRow("P1", "L"), null);
  assert.equal(nextRow("P1", "A"), "B");
  assert.equal(nextRow("C1", "D"), null);
});

test("layout matches the stocktake workbook", () => {
  assert.equal(cellMax("P1"), 110);
  assert.equal(houseRows("P2").join(""), "ABCDEFGHIJKL");
  assert.equal(cellMax("C10"), 15);
  assert.equal(houseRows("C10").join(""), "ABCD");
  assert.ok(isFarrowing("C7") && !isFarrowing("P1"));
  assert.equal(isValidPos({ house: "C1", row: "E", cell: 1 }), false);
  assert.equal(isValidPos({ house: "C1", row: "D", cell: 16 }), false);
  assert.equal(isValidPos({ house: "P1", row: "L", cell: 110 }), true);
  assert.ok(posOrder({ house: "P2", row: "A", cell: 1 }) >
    posOrder({ house: "P1", row: "L", cell: 110 }));
  assert.ok(posOrder({ house: "C1", row: "A", cell: 1 }) >
    posOrder({ house: "P2", row: "L", cell: 110 }));
});

test("rowSummary counts pigs, cells, conflicts and piglets", () => {
  const recs = [
    { house: "C1", row: "A", cell: 1, piglets: 11 },
    { house: "C1", row: "A", cell: 2, piglets: 9, method: "manual" },
    { house: "C1", row: "A", cell: 2, piglets: null },
    { house: "C1", row: "A", cell: 3, deleted: true, piglets: 5 },
    { house: "C1", row: "B", cell: 1, piglets: 7 },
  ];
  assert.deepEqual(rowSummary(recs, "C1", "A"), {
    pigs: 3, cellsUsed: 2, cellsTotal: 15, conflicts: 1, manual: 1,
    piglets: 20, pigletsCounted: 2,
  });
});

test("classifyScan: ignore card still in view, refuse duplicates", () => {
  const pos = { house: "P1", row: "A", cell: 3, end: false };
  const records = [
    { tag: "HWDP1", house: "P1", row: "A", cell: 1 },
    { tag: "HWDP2", house: "P1", row: "A", cell: 2 },
    { tag: "HWDP9", house: "P1", row: "A", cell: 9, deleted: true },
  ];
  assert.equal(classifyScan({ tag: "HWDP2", records, lastTag: "HWDP2", pos })
    .action, "ignore");
  const d = classifyScan({ tag: "HWDP1", records, lastTag: "HWDP2", pos });
  assert.equal(d.action, "duplicate");
  assert.equal(posLabel(d.prev), "P1-A1");
  assert.equal(classifyScan({ tag: "HWDP9", records, lastTag: null, pos })
    .action, "ok", "a deleted record does not block");
  assert.equal(classifyScan({ tag: "X", records, lastTag: null,
    pos: { ...pos, end: true } }).action, "end");
  assert.equal(classifyScan({ tag: "", records, lastTag: null, pos })
    .action, "ignore");
});

test("occupant finds a live record on the same cell, same line", () => {
  const recs = [{ tag: "A", house: "P1", row: "B", cell: 4, line: "Chuyền 2" }];
  assert.ok(occupant(recs, { house: "P1", row: "B", cell: 4, line: "Chuyền 2" }));
  assert.equal(occupant(recs,
    { house: "P1", row: "B", cell: 4, line: "Chuyền 3" }), undefined);
  assert.equal(occupant(recs, { house: "P2", row: "B", cell: 4 }), undefined);
});

test("toggleNote adds and removes", () => {
  assert.deepEqual(toggleNote([], "x"), ["x"]);
  assert.deepEqual(toggleNote(["x", "y"], "x"), ["y"]);
});

test("CSV quotes commas and skips deleted rows", () => {
  const csv = toCSV([
    { id: "1", tag: "HWDP1", house: "P1", row: "A", cell: 1, method: "qr",
      notes: ["Rớt 1 bên tai"], memo: "ghi, chú", time: "t" },
    { id: "2", tag: "HWDP2", house: "P1", row: "A", cell: 2, deleted: true },
  ]);
  const lines = csv.split("\r\n");
  assert.equal(lines.length, 2);
  assert.ok(lines[1].includes('"Rớt 1 bên tai; ghi, chú"'));
});

test("normalizeTag strips quotes/spaces and uppercases", () => {
  assert.equal(normalizeTag(' "hwdp 12" '), "HWDP12");
});
