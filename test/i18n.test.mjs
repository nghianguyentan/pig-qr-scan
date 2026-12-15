import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KEYS, t, setLang, noteLabel, lineLabel, lineShort } from "../i18n.js";

const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("vi and zh define exactly the same keys", () => {
  assert.deepEqual([...KEYS.vi].sort(), [...KEYS.zh].sort());
});

test("every key used in app.js and index.html exists", () => {
  const used = new Set();
  for (const m of app.matchAll(/\bt\("([A-Za-z0-9]+)"/g)) used.add(m[1]);
  for (const m of html.matchAll(/data-i18n(?:-ph|-title)?="([A-Za-z0-9]+)"/g)) used.add(m[1]);
  assert.ok(used.size > 80, `found only ${used.size} keys`);
  const missing = [...used].filter((k) => !KEYS.vi.includes(k));
  assert.deepEqual(missing, []);
});

test("placeholders are filled in both languages", () => {
  for (const l of ["vi", "zh"]) {
    setLang(l);
    const s = t("dup", { tag: "HWDP1", pos: "P1-A2" });
    assert.ok(s.includes("HWDP1") && s.includes("P1-A2") && !s.includes("{"), s);
  }
  setLang("vi");
});

test("stored values stay Vietnamese, only the label changes", () => {
  setLang("zh");
  assert.equal(noteLabel("Rớt 1 bên tai"), "掉一边耳牌");
  assert.equal(noteLabel("ghi chú riêng"), "ghi chú riêng");
  assert.equal(lineLabel("Chuyền 3"), "三线");
  assert.equal(lineShort("Chuyền 2"), "二线");
  setLang("vi");
  assert.equal(noteLabel("Rớt 1 bên tai"), "Rớt 1 bên tai");
  assert.equal(lineShort("Chuyền 2"), "C2");
});
