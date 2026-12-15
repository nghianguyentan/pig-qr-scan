/**
 * Nơi nhận dữ liệu cho app "Quét thẻ heo" — dán vào Google Apps Script
 * của một Google Sheet, rồi Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone). Dán URL /exec vào app.
 *
 * Mỗi bản ghi có id riêng: gửi lại nhiều lần không bị nhân đôi dòng
 * (ghi đè theo id). Bản ghi bị xoá trên điện thoại được đánh dấu
 * da_xoa = TRUE, không xoá dòng.
 */
const SHEET = "quet_heo";
const COLS = ["id", "so_tai", "nha", "day", "o", "vi_tri", "cach_nhap",
  "ghi_chu", "ghi_chu_khac", "thoi_gian", "nguoi_quet", "dot_quet",
  "dot_quet_id", "thiet_bi", "da_xoa", "cap_nhat_luc", "nhan_luc"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents);
    const recs = body.records || [];
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(SHEET);
    if (!sh) {
      sh = ss.insertSheet(SHEET);
      sh.appendRow(COLS);
      sh.setFrozenRows(1);
    }
    const last = sh.getLastRow();
    const ids = last > 1
      ? sh.getRange(2, 1, last - 1, 1).getValues().map((r) => r[0]) : [];
    const rowOf = {};
    ids.forEach((id, i) => (rowOf[id] = i + 2));
    const now = new Date();
    const append = [];
    recs.forEach((r) => {
      const row = [r.id, r.tag, r.house, r.row, r.cell,
        r.house + "-" + r.row + r.cell,
        r.method === "manual" ? "nhap_tay" : "qr",
        (r.notes || []).join("; "), r.memo || "", r.time, r.scanner || "",
        r.sessionName || "", r.sessionId, r.device || "",
        !!r.deleted, new Date(r.updated), now];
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
