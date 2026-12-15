/**
 * Nơi nhận dữ liệu cho app "Quét thẻ heo" (bản 2).
 *
 * Cài: dán toàn bộ file này vào Tiện ích mở rộng > Apps Script của Google
 * Sheet, lưu, rồi Triển khai > Quản lý triển khai > ✏ > Phiên bản: "Phiên
 * bản mới" > Triển khai. URL /exec giữ nguyên, app không cần sửa gì.
 *
 * - Tab "quet_heo": dữ liệu thô, mỗi lần quét 1 dòng (ghi đè theo id, gửi
 *   lại không nhân đôi; bản ghi bị xoá trên điện thoại có da_xoa = TRUE).
 * - Tab "Tổng hợp": chọn Chuyền + Từ ngày; số con theo nhà/dãy, heo con
 *   nhà đẻ so với tồn hệ thống.
 * - Tab "P1", "P2", "Nhà đẻ": đúng thứ tự ô chuồng của file Excel kiểm kê,
 *   tự điền số tai của lần quét MỚI NHẤT ở mỗi ô (từ ngày đã chọn).
 * - Tab "种猪档案": dán file xuất 种猪档案 (từ ô A1) để có trạng thái hệ
 *   thống, như file Excel cũ.
 * Các tab báo cáo tự tạo ở lần gửi đầu tiên, hoặc bằng menu "Quét heo".
 */
const RAW = "quet_heo";
const COLS = ["id", "so_tai", "nha", "day", "o", "vi_tri", "cach_nhap",
  "ghi_chu", "ghi_chu_khac", "thoi_gian", "nguoi_quet", "dot_quet",
  "dot_quet_id", "thiet_bi", "da_xoa", "cap_nhat_luc", "nhan_luc",
  "chuyen", "so_heo_con", "khoa", "ghi_chu_tai", "ghi_chu_the"];
const TZ = "Asia/Ho_Chi_Minh";
const LINES = ["Chuyền 2", "Chuyền 3"];
const GEST_HOUSES = ["P1", "P2"];
const GEST_ROWS = "ABCDEFGHIJKL".split("");
const GEST_MAX = 110;
const FARROW_HOUSES = ["C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8",
  "C9", "C10"];
const FARROW_ROWS = "ABCD".split("");
const FARROW_MAX = 15;
const T_SUM = "Tổng hợp";
const T_DATA = "_du_lieu";
const T_FARROW = "Nhà đẻ";
const T_ARCHIVE = "种猪档案";
const FIRST = 3;               // first data row of the report tabs
const SEL_LINE = "'" + T_SUM + "'!$B$2";
const SEL_FROM = "'" + T_SUM + "'!$B$3";

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents);
    const recs = body.records || [];
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = rawSheet(ss);
    upsert(sh, recs);
    if (!ss.getSheetByName(T_SUM)) setupReports(ss);
    return out({ ok: true, received: recs.length });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu("Quét heo")
    .addItem("Tạo lại các tab báo cáo", "rebuildReports")
    .addToUi();
}

function rebuildReports() {
  setupReports(SpreadsheetApp.getActiveSpreadsheet());
}

// ------------------------------------------------------------- raw data
function rawSheet(ss) {
  let sh = ss.getSheetByName(RAW);
  if (!sh) {
    sh = ss.insertSheet(RAW);
    sh.setFrozenRows(1);
  }
  // the first version had 17 columns: extend the header in place
  sh.getRange(1, 1, 1, COLS.length).setValues([COLS]);
  return sh;
}

// Ear-tag condition vs paper-card condition: the two columns the
// stocktake sheet keeps apart (耳牌情况 / 档案卡情况).
function isCardNote(n) {
  return /thẻ|卡/i.test(String(n));
}

function rowFor(r, now) {
  const notes = r.notes || [];
  const t = new Date(r.time);
  return [r.id, r.tag, r.house, r.row, r.cell,
    r.house + "-" + r.row + r.cell,
    r.method === "manual" ? "nhap_tay" : "qr",
    notes.join("; "), r.memo || "", isNaN(t.getTime()) ? r.time : t,
    r.scanner || "", r.sessionName || "", r.sessionId, r.device || "",
    !!r.deleted, new Date(r.updated), now,
    r.line || "", r.piglets == null ? "" : r.piglets,
    r.house + "|" + r.row + r.cell,
    notes.filter((n) => !isCardNote(n)).join("; "),
    notes.filter(isCardNote).join("; ")];
}

function upsert(sh, recs) {
  const last = sh.getLastRow();
  const ids = last > 1
    ? sh.getRange(2, 1, last - 1, 1).getValues().map((r) => r[0]) : [];
  const rowOf = {};
  ids.forEach((id, i) => (rowOf[id] = i + 2));
  const now = new Date();
  const append = [];
  recs.forEach((r) => {
    const row = rowFor(r, now);
    if (rowOf[r.id]) {
      sh.getRange(rowOf[r.id], 1, 1, row.length).setValues([row]);
    } else {
      append.push(row);
    }
  });
  if (append.length) {
    sh.getRange(sh.getLastRow() + 1, 1, append.length, COLS.length)
      .setValues(append);
  }
}

// ------------------------------------------------------------- layout
// Crate order of the stocktake workbook: row A goes 1 -> max, row B
// comes back max -> 1, and so on (the walk through the house).
function zigzag(rows, max) {
  const out = [];
  rows.forEach((row, i) => {
    for (let k = 1; k <= max; k++) {
      out.push(row + (i % 2 === 0 ? k : max - k + 1));
    }
  });
  return out;
}

// ------------------------------------------------------------- reports
// ------------------------------------------------------------ locale
// Formulas are written below with "," between arguments. A sheet whose
// locale uses "," as the decimal mark (vi_VN) only parses ";", and
// Apps Script does not translate: a formula written with "," there is
// a parse error (#ERROR!). Probe once, then convert every formula.
let SEP = ",";

function detectSep(ss) {
  const tmp = ss.insertSheet("_probe_" + Date.now());
  try {
    tmp.getRange(1, 1).setFormula("=SUM(1,2)");
    tmp.getRange(1, 2).setFormula("=SUM(1;2)");
    SpreadsheetApp.flush();
    if (tmp.getRange(1, 1).getValue() === 3) SEP = ",";
    else if (tmp.getRange(1, 2).getValue() === 3) SEP = ";";
  } finally {
    ss.deleteSheet(tmp);
  }
}

// "," outside a quoted string becomes the sheet's own separator
function fx(f) {
  if (SEP === "," || typeof f !== "string" || f[0] !== "=") return f;
  let out = "", inStr = false;
  for (const ch of f) {
    if (ch === '"') inStr = !inStr;
    out += (!inStr && ch === ",") ? SEP : ch;
  }
  return out;
}

function fxRows(rows) {
  return rows.map((row) => row.map(fx));
}

function tab(ss, name) {
  const sh = ss.getSheetByName(name) || ss.insertSheet(name);
  sh.clear();
  return sh;
}

function setupReports(ss) {
  ss.setSpreadsheetTimeZone(TZ);
  detectSep(ss);
  rawSheet(ss);
  if (!ss.getSheetByName(T_ARCHIVE)) {
    ss.insertSheet(T_ARCHIVE).getRange(1, 1).setValue(
      "Dán toàn bộ file xuất 种猪档案 vào đây, bắt đầu từ ô A1 (cột A = 耳牌号)");
  }
  setupSummaryControls(ss);
  setupData(ss);
  GEST_HOUSES.forEach((h) => setupGestation(ss, h));
  setupFarrowing(ss);
  setupSummaryTables(ss);
  ss.setActiveSheet(ss.getSheetByName(T_SUM));
}

function setupSummaryControls(ss) {
  const sh = tab(ss, T_SUM);
  sh.getRange(1, 1).setValue("TỔNG HỢP KIỂM KÊ — chọn chuyền và ngày ở ô vàng");
  sh.getRange(2, 1, 2, 1).setValues(fxRows([["Chuyền"], ["Từ ngày"]]));
  sh.getRange(2, 2).setValue(LINES[0]).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(LINES, true).build());
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  sh.getRange(3, 2).setValue(today).setNumberFormat("dd/MM/yyyy")
    .setDataValidation(SpreadsheetApp.newDataValidation().requireDate().build());
  sh.getRange(2, 2, 2, 1).setBackground("#fde68a").setFontWeight("bold");
  sh.getRange(4, 1).setValue(
    "Mỗi ô chuồng lấy lần quét mới nhất kể từ ngày đã chọn (bản ghi đã xoá bị bỏ qua).");
}

// Newest-first copy of the raw rows for the chosen line and dates, so
// every report column is one XLOOKUP (first match = newest scan).
function setupData(ss) {
  const sh = tab(ss, T_DATA);
  sh.getRange(1, 1, 1, 9).setValues(fxRows([["khoa", "so_tai", "ghi_chu_tai",
    "ghi_chu_the", "ghi_chu_khac", "cach_nhap", "thoi_gian", "nguoi_quet",
    "so_heo_con"]]));
  const r = (c) => RAW + "!" + c + "2:" + c;
  // HSTACK, not an {a,b} array literal: the literal's column separator
  // depends on the sheet's locale (a comma is the decimal mark in vi_VN)
  // and broke this formula there; a function argument list does not.
  sh.getRange(2, 1).setFormula(fx(
    "=IFERROR(SORT(FILTER(HSTACK(" +
    [r("T"), r("B"), r("U"), r("V"), r("I"), r("G"), r("J"), r("K"), r("S")]
      .join(",") + ")," +
    r("R") + "=" + SEL_LINE + "," +
    r("O") + "=FALSE," +
    "ISNUMBER(" + r("J") + ")," +
    r("J") + ">=" + SEL_FROM + "," +
    r("T") + "<>\"\"),7,FALSE),\"\")"));
  sh.hideSheet();
}

function look(keyExpr, col) {
  return "=ARRAYFORMULA(IF(" + keyExpr + "=\"\",\"\",IFERROR(XLOOKUP(" +
    keyExpr + "," + T_DATA + "!$A$2:$A," + T_DATA + "!$" + col + "$2:$" +
    col + ",\"\"),\"\")))";
}

function archive(tagRange, colIndex) {
  return "=ARRAYFORMULA(IF(" + tagRange + "=\"\",\"\",IFERROR(VLOOKUP(" +
    tagRange + ",'" + T_ARCHIVE + "'!$A:$AE," + colIndex + ",0),\"\")))";
}

// distinct ear tags seen on one crate: >1 means two pigs on one crate
// (blank, not 0, on an empty crate so the column reads at a glance)
function tagsOnCrate(keyExpr) {
  return "LET(n,COUNTUNIQUEIFS(" + T_DATA + "!$B$2:$B," + T_DATA +
    "!$A$2:$A," + keyExpr + "),IF(n=0,\"\",n))";
}

function setupGestation(ss, house) {
  const sh = tab(ss, house);
  const cells = zigzag(GEST_ROWS, GEST_MAX);
  const n = cells.length;
  const end = FIRST + n - 1;
  sh.getRange(1, 1).setFormula(fx("=\"Nhà " + house + " — \"&" + SEL_LINE +
    "&\" — từ \"&TEXT(" + SEL_FROM + ",\"dd/mm/yyyy\")"));
  sh.getRange(2, 1, 1, 14).setValues(fxRows([["栏位\nÔ", "耳牌号\nSố tai",
    "妊娠时间\nNgày mang thai", "耳牌情况\nTình trạng tai",
    "档案卡情况\nTình trạng thẻ", "系统当前状态\nTrạng thái HT",
    "配种批\nLô phối", "最近配种时间\nNgày phối gần nhất",
    "状态是否一致\nKhớp? (tự ghi)", "Ghi chú khác", "Cách nhập",
    "Giờ quét", "Người quét", "Số tai ở ô"]]));
  sh.getRange(FIRST, 1, n, 1).setValues(fxRows(cells.map((c) => [c])));
  const A = "$A$" + FIRST + ":$A$" + end;
  const B = "$B$" + FIRST + ":$B$" + end;
  const F = "$F$" + FIRST + ":$F$" + end;
  const H = "$H$" + FIRST + ":$H$" + end;
  const key = "\"" + house + "|\"&" + A;
  sh.getRange(FIRST, 2).setFormula(fx(look(key, "B")));
  sh.getRange(FIRST, 3).setFormula(fx("=ARRAYFORMULA(IF((" + F +
    "=\"妊娠\")+(" + F + "=\"已配种\"),TODAY()-" + H + ",\"\"))"));
  sh.getRange(FIRST, 4).setFormula(fx(look(key, "C")));
  sh.getRange(FIRST, 5).setFormula(fx(look(key, "D")));
  sh.getRange(FIRST, 6).setFormula(fx(archive(B, 24)));
  sh.getRange(FIRST, 7).setFormula(fx(archive(B, 27)));
  sh.getRange(FIRST, 8).setFormula(fx(archive(B, 7)));
  sh.getRange(FIRST, 10).setFormula(fx(look(key, "E")));
  sh.getRange(FIRST, 11).setFormula(fx(look(key, "F")));
  sh.getRange(FIRST, 12).setFormula(fx(look(key, "G")));
  sh.getRange(FIRST, 13).setFormula(fx(look(key, "H")));
  sh.getRange(FIRST, 14).setFormula(fx("=MAP(" + A + ",LAMBDA(k,IF(k=\"\",\"\"," +
    tagsOnCrate("\"" + house + "|\"&k") + ")))"));
  sh.getRange(FIRST, 8, n, 1).setNumberFormat("dd/MM/yyyy");
  sh.getRange(FIRST, 12, n, 1).setNumberFormat("dd/MM HH:mm");
  sh.setFrozenRows(2);
  sh.getRange(2, 1, 1, 14).setFontWeight("bold").setWrap(true);
}

function setupFarrowing(ss) {
  const sh = tab(ss, T_FARROW);
  const one = zigzag(FARROW_ROWS, FARROW_MAX);
  const rows = [];
  FARROW_HOUSES.forEach((h) => one.forEach((c) => rows.push([h, c])));
  const n = rows.length;
  const end = FIRST + n - 1;
  sh.getRange(1, 1).setFormula(fx("=\"Nhà đẻ — \"&" + SEL_LINE +
    "&\" — từ \"&TEXT(" + SEL_FROM + ",\"dd/mm/yyyy\")"));
  sh.getRange(2, 1, 1, 13).setValues(fxRows([["单元\nĐơn nguyên", "栏位\nÔ",
    "耳牌号\nSố tai", "实际盘点仔猪数量\nHeo con thực tế",
    "系统单元\nĐơn nguyên HT", "母猪系统状态\nTrạng thái HT",
    "差异备注\nGhi chú chênh lệch (tự ghi)", "耳牌情况\nTình trạng tai",
    "档案卡情况\nTình trạng thẻ", "Ghi chú khác", "Cách nhập", "Giờ quét",
    "Số tai ở ô"]]));
  sh.getRange(FIRST, 1, n, 2).setValues(fxRows(rows));
  const A = "$A$" + FIRST + ":$A$" + end;
  const B = "$B$" + FIRST + ":$B$" + end;
  const C = "$C$" + FIRST + ":$C$" + end;
  const key = A + "&\"|\"&" + B;
  sh.getRange(FIRST, 3).setFormula(fx(look(key, "B")));
  sh.getRange(FIRST, 4).setFormula(fx(look(key, "I")));
  sh.getRange(FIRST, 5).setFormula(fx(archive(C, 31)));
  sh.getRange(FIRST, 6).setFormula(fx(archive(C, 24)));
  sh.getRange(FIRST, 8).setFormula(fx(look(key, "C")));
  sh.getRange(FIRST, 9).setFormula(fx(look(key, "D")));
  sh.getRange(FIRST, 10).setFormula(fx(look(key, "E")));
  sh.getRange(FIRST, 11).setFormula(fx(look(key, "F")));
  sh.getRange(FIRST, 12).setFormula(fx(look(key, "G")));
  sh.getRange(FIRST, 13).setFormula(fx("=MAP(" + A + "," + B +
    ",LAMBDA(u,o,IF(o=\"\",\"\"," + tagsOnCrate("u&\"|\"&o") + ")))"));
  sh.getRange(FIRST, 12, n, 1).setNumberFormat("dd/MM HH:mm");
  sh.setFrozenRows(2);
  sh.getRange(2, 1, 1, 13).setFontWeight("bold").setWrap(true);
}

function setupSummaryTables(ss) {
  const sh = ss.getSheetByName(T_SUM);
  // gestation: one line per house row
  let r = 6;
  sh.getRange(r, 1, 1, 6).setValues(fxRows([["Nhà", "Dãy", "Số con đã quét",
    "Ô có >1 số tai", "Nhập tay", "Có ghi chú tai/thẻ"]]))
    .setFontWeight("bold");
  const first = r + 1;
  const gEnd = FIRST + GEST_ROWS.length * GEST_MAX - 1;
  GEST_HOUSES.forEach((h) => {
    const rng = (c) => "'" + h + "'!$" + c + "$" + FIRST + ":$" + c + "$" + gEnd;
    GEST_ROWS.forEach((row) => {
      r++;
      const inRow = "(REGEXEXTRACT(" + rng("A") + ",\"^[A-Z]+\")=$B" + r + ")";
      sh.getRange(r, 1, 1, 6).setValues(fxRows([[h, row,
        "=SUMPRODUCT(" + inRow + "*(" + rng("B") + "<>\"\"))",
        "=SUMPRODUCT(" + inRow + "*ISNUMBER(" + rng("N") + ")*(" +
          rng("N") + ">1))",
        "=SUMPRODUCT(" + inRow + "*(" + rng("K") + "=\"nhap_tay\"))",
        "=SUMPRODUCT(" + inRow + "*(((" + rng("D") + "<>\"\")+(" +
          rng("E") + "<>\"\"))>0))"]]));
    });
  });
  r++;
  sh.getRange(r, 1, 1, 6).setValues(fxRows([["Tổng P1+P2", "",
    "=SUM(C" + first + ":C" + (r - 1) + ")",
    "=SUM(D" + first + ":D" + (r - 1) + ")",
    "=SUM(E" + first + ":E" + (r - 1) + ")",
    "=SUM(F" + first + ":F" + (r - 1) + ")"]])).setFontWeight("bold");

  // farrowing: piglets counted vs system stock (typed in, per line)
  r += 2;
  sh.getRange(r, 1, 1, 7).setValues(fxRows([["产房汇总\nĐơn nguyên",
    "Số nái đã quét", "实际存栏\nHeo con thực tế",
    "系统存栏 Chuyền 2\n(tự nhập)", "系统存栏 Chuyền 3\n(tự nhập)",
    "差异\nChênh lệch (HT − thực tế)", "Nái chưa đếm heo con"]]))
    .setFontWeight("bold").setWrap(true);
  const fEnd = FIRST + FARROW_HOUSES.length * FARROW_ROWS.length *
    FARROW_MAX - 1;
  const f = (c) => "'" + T_FARROW + "'!$" + c + "$" + FIRST + ":$" + c +
    "$" + fEnd;
  const fFirst = r + 1;
  FARROW_HOUSES.forEach((h) => {
    r++;
    sh.getRange(r, 1, 1, 7).setValues(fxRows([[h,
      "=SUMPRODUCT((" + f("A") + "=$A" + r + ")*(" + f("C") + "<>\"\"))",
      "=SUMIF(" + f("A") + ",$A" + r + "," + f("D") + ")",
      "", "",
      "=LET(s,IF(" + SEL_LINE + "=\"Chuyền 2\",D" + r + ",E" + r +
        "),IF(s=\"\",\"\",s-C" + r + "))",
      "=SUMPRODUCT((" + f("A") + "=$A" + r + ")*(" + f("C") + "<>\"\")*(" +
        f("D") + "=\"\"))"]]));
  });
  sh.getRange(fFirst, 4, FARROW_HOUSES.length, 2).setBackground("#fde68a");
  r++;
  sh.getRange(r, 1, 1, 7).setValues(fxRows([["Tổng",
    "=SUM(B" + fFirst + ":B" + (r - 1) + ")",
    "=SUM(C" + fFirst + ":C" + (r - 1) + ")",
    "=SUM(D" + fFirst + ":D" + (r - 1) + ")",
    "=SUM(E" + fFirst + ":E" + (r - 1) + ")",
    "=SUM(F" + fFirst + ":F" + (r - 1) + ")",
    "=SUM(G" + fFirst + ":G" + (r - 1) + ")"]])).setFontWeight("bold");
  sh.setFrozenRows(4);
}
