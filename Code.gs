const SHEET_WISHES = "LoiChuc";
const SHEET_DOCS = "TaiLieu_HocTap";
const ADMIN_KEY_PROP = "ADMIN_KEY";

const WISH_HEADERS = ["thoi_gian", "mssv", "ho_ten", "email", "nguoi_nhan", "noi_dung", "id", "hien_thi"];
const DOC_HEADERS = ["Mã", "Tiêu đề", "Môn học", "Loại file", "Mô tả", "Link", "Công khai"];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("VNUF2 Profile")
    .addItem("Khởi tạo dữ liệu Buổi 7", "khoiTaoDuLieuBuoi7")
    .addItem("Đặt mã Admin Key", "datAdminKey")
    .addItem("Kiểm tra trạng thái Admin Key", "kiemTraAdminKey")
    .addToUi();
}

function khoiTaoDuLieuBuoi7() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureWishSheet(ss, true);
  ensureDocSheet(ss, true);
}

function datAdminKey() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.prompt("Đặt Admin Key", "Nhập mã Admin Key dùng để đăng nhập trang admin.html:", ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() === ui.Button.OK) {
    const key = res.getResponseText().trim();
    if (!key) {
      ui.alert("Admin Key không được để trống.");
      return;
    }
    PropertiesService.getScriptProperties().setProperty(ADMIN_KEY_PROP, key);
    ui.alert("Đã lưu ADMIN_KEY thành công!");
  }
}

function kiemTraAdminKey() {
  const ui = SpreadsheetApp.getUi();
  const key = PropertiesService.getScriptProperties().getProperty(ADMIN_KEY_PROP);
  ui.alert(key ? "Trạng thái: ĐÃ thiết lập ADMIN_KEY." : "Trạng thái: CHƯA thiết lập ADMIN_KEY.");
}

function ensureWishSheet(ss, seedIfEmpty) {
  let sh = ss.getSheetByName(SHEET_WISHES);
  if (!sh) {
    sh = ss.insertSheet(SHEET_WISHES);
    sh.appendRow(WISH_HEADERS);
    if (seedIfEmpty) {
      const now = formatNow();
      sh.appendRow([now, "2251010001", "Nguyễn Minh Anh", "minhanh@example.edu.vn", "CaLop", "Chúc cả lớp mình hoàn thành đồ án Web thật xuất sắc!", "LC001", true]);
      sh.appendRow([now, "2251010002", "Trần Quốc Bảo", "", "Thầy/Cô bộ môn", "Cảm ơn thầy cô đã tận tình hướng dẫn suốt học kỳ qua ạ!", "LC002", true]);
    }
    return sh;
  }

  const lastCol = sh.getLastColumn();
  if (lastCol < 8) {
    sh.getRange(1, 7).setValue("id");
    sh.getRange(1, 8).setValue("hien_thi");
  }
  const lastRow = sh.getLastRow();
  if (lastRow >= 2) {
    const range = sh.getRange(2, 7, lastRow - 1, 2);
    const vals = range.getValues();
    let maxId = 0;
    vals.forEach(function (r) {
      const m = /^LC(\d+)$/i.exec(String(r[0] || ""));
      if (m) maxId = Math.max(maxId, parseInt(m[1], 10));
    });
    for (let i = 0; i < vals.length; i++) {
      if (!vals[i][0]) {
        maxId++;
        vals[i][0] = "LC" + String(maxId).padStart(3, "0");
      }
      if (vals[i][1] === "" || vals[i][1] === null || vals[i][1] === undefined) {
        vals[i][1] = true;
      }
    }
    range.setValues(vals);
  }
  return sh;
}

function ensureDocSheet(ss, seedIfEmpty) {
  let sh = ss.getSheetByName(SHEET_DOCS);
  if (!sh) {
    sh = ss.insertSheet(SHEET_DOCS);
    sh.appendRow(DOC_HEADERS);
    if (seedIfEmpty) {
      sh.appendRow(["TL01", "Bài giảng Lập trình Web cơ bản", "Lập trình Web", "PDF", "Kiến thức HTML5, CSS3 và Responsive.", "https://developer.mozilla.org/vi/docs/Web/HTML", true]);
      sh.appendRow(["TL02", "Slide JavaScript DOM & Fetch API", "Lập trình Web", "Slide", "Kết nối Google Sheets qua Apps Script.", "https://developer.mozilla.org/vi/docs/Web/API/Fetch_API", true]);
      sh.appendRow(["TL03", "Đề cương Cơ sở dữ liệu (Nháp)", "Cơ sở dữ liệu", "Doc", "Đang bổ sung bài tập SQL.", "https://www.w3schools.com/sql/", false]);
    }
  }
  return sh;
}

function formatNow() {
  return Utilities.formatDate(new Date(), "Asia/Ho_Chi_Minh", "dd/MM/yyyy HH:mm:ss");
}

function jsonOutput(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function toBool(val) {
  if (typeof val === "boolean") return val;
  return String(val).toUpperCase() === "TRUE";
}

function verifyAdminKey(provided) {
  const stored = PropertiesService.getScriptProperties().getProperty(ADMIN_KEY_PROP);
  if (!stored) return { ok: false, error: "Chưa cấu hình ADMIN_KEY trong Script Properties." };
  if (!provided || String(provided) !== String(stored)) return { ok: false, error: "Admin Key không chính xác." };
  return { ok: true };
}

function doGet(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const action = (e && e.parameter && e.parameter.action) ? e.parameter.action : "";

  if (action === "docs") {
    const sh = ensureDocSheet(ss, false);
    const rows = sh.getDataRange().getValues();
    const items = [];
    for (let i = 1; i < rows.length; i++) {
      if (toBool(rows[i][6])) {
        items.push({
          ma: String(rows[i][0]),
          tieu_de: String(rows[i][1]),
          mon_hoc: String(rows[i][2]),
          loai_file: String(rows[i][3]),
          mo_ta: String(rows[i][4]),
          link: String(rows[i][5]),
          cong_khai: true
        });
      }
    }
    return jsonOutput({ ok: true, items: items });
  }

  const sh = ensureWishSheet(ss, false);
  const rows = sh.getDataRange().getValues();
  const data = [];
  for (let i = rows.length - 1; i >= 1; i--) {
    if (toBool(rows[i][7])) {
      data.push({
        thoi_gian: String(rows[i][0]),
        ho_ten: String(rows[i][2]),
        nguoi_nhan: String(rows[i][4]),
        noi_dung: String(rows[i][5]),
        id: String(rows[i][6])
      });
    }
  }
  return jsonOutput({ ok: true, data: data });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const action = body.action || "create_wish";
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === "create_wish") {
      const mssv = String(body.mssv || "").trim();
      const ho_ten = String(body.ho_ten || "").trim();
      const email = String(body.email || "").trim();
      const nguoi_nhan = String(body.nguoi_nhan || "CaLop").trim() || "CaLop";
      const noi_dung = String(body.noi_dung || "").trim();
      if (!mssv || !ho_ten || !noi_dung) {
        return jsonOutput({ ok: false, error: "Thiếu thông tin bắt buộc." });
      }
      const sh = ensureWishSheet(ss, false);
      const nextId = getNextCode(sh, 7, "LC", 3);
      sh.appendRow([formatNow(), mssv, ho_ten, email, nguoi_nhan, noi_dung, nextId, true]);
      return jsonOutput({ ok: true, id: nextId });
    }

    const auth = verifyAdminKey(body.admin_key);
    if (!auth.ok) return jsonOutput(auth);

    if (action === "admin_verify") {
      return jsonOutput({ ok: true });
    }

    if (action === "admin_list_all") {
      const dSh = ensureDocSheet(ss, false);
      const dRows = dSh.getDataRange().getValues();
      const docs = [];
      for (let i = 1; i < dRows.length; i++) {
        docs.push({
          ma: String(dRows[i][0]),
          tieu_de: String(dRows[i][1]),
          mon_hoc: String(dRows[i][2]),
          loai_file: String(dRows[i][3]),
          mo_ta: String(dRows[i][4]),
          link: String(dRows[i][5]),
          cong_khai: toBool(dRows[i][6])
        });
      }
      const wSh = ensureWishSheet(ss, false);
      const wRows = wSh.getDataRange().getValues();
      const wishes = [];
      for (let i = wRows.length - 1; i >= 1; i--) {
        wishes.push({
          thoi_gian: String(wRows[i][0]),
          mssv: String(wRows[i][1]),
          ho_ten: String(wRows[i][2]),
          email: String(wRows[i][3]),
          nguoi_nhan: String(wRows[i][4]),
          noi_dung: String(wRows[i][5]),
          id: String(wRows[i][6]),
          hien_thi: toBool(wRows[i][7])
        });
      }
      return jsonOutput({ ok: true, docs: docs, wishes: wishes });
    }

    if (action === "create_doc") {
      const sh = ensureDocSheet(ss, false);
      const ma = getNextCode(sh, 1, "TL", 2);
      sh.appendRow([ma, body.tieu_de || "", body.mon_hoc || "", body.loai_file || "", body.mo_ta || "", body.link || "", toBool(body.cong_khai)]);
      return jsonOutput({ ok: true, ma: ma });
    }

    if (action === "update_doc") {
      const sh = ensureDocSheet(ss, false);
      const r = findRowByCol(sh, 1, body.ma);
      if (r === -1) return jsonOutput({ ok: false, error: "Không tìm thấy tài liệu." });
      sh.getRange(r, 2, 1, 6).setValues([[body.tieu_de || "", body.mon_hoc || "", body.loai_file || "", body.mo_ta || "", body.link || "", toBool(body.cong_khai)]]);
      return jsonOutput({ ok: true });
    }

    if (action === "toggle_doc_public") {
      const sh = ensureDocSheet(ss, false);
      const r = findRowByCol(sh, 1, body.ma);
      if (r === -1) return jsonOutput({ ok: false, error: "Không tìm thấy tài liệu." });
      const cur = toBool(sh.getRange(r, 7).getValue());
      sh.getRange(r, 7).setValue(!cur);
      return jsonOutput({ ok: true, cong_khai: !cur });
    }

    if (action === "delete_doc") {
      const sh = ensureDocSheet(ss, false);
      const r = findRowByCol(sh, 1, body.ma);
      if (r === -1) return jsonOutput({ ok: false, error: "Không tìm thấy tài liệu." });
      sh.deleteRow(r);
      return jsonOutput({ ok: true });
    }

    if (action === "update_wish") {
      const sh = ensureWishSheet(ss, false);
      const r = findRowByCol(sh, 7, body.id);
      if (r === -1) return jsonOutput({ ok: false, error: "Không tìm thấy lời chúc." });
      sh.getRange(r, 2, 1, 5).setValues([[body.mssv || "", body.ho_ten || "", body.email || "", body.nguoi_nhan || "CaLop", body.noi_dung || ""]]);
      sh.getRange(r, 8).setValue(toBool(body.hien_thi));
      return jsonOutput({ ok: true });
    }

    if (action === "toggle_wish_visible") {
      const sh = ensureWishSheet(ss, false);
      const r = findRowByCol(sh, 7, body.id);
      if (r === -1) return jsonOutput({ ok: false, error: "Không tìm thấy lời chúc." });
      const cur = toBool(sh.getRange(r, 8).getValue());
      sh.getRange(r, 8).setValue(!cur);
      return jsonOutput({ ok: true, hien_thi: !cur });
    }

    if (action === "delete_wish") {
      const sh = ensureWishSheet(ss, false);
      const r = findRowByCol(sh, 7, body.id);
      if (r === -1) return jsonOutput({ ok: false, error: "Không tìm thấy lời chúc." });
      sh.deleteRow(r);
      return jsonOutput({ ok: true });
    }

    return jsonOutput({ ok: false, error: "Action không hợp lệ." });
  } catch (err) {
    return jsonOutput({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function findRowByCol(sheet, colIndex, target) {
  const vals = sheet.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][colIndex - 1]) === String(target)) return i + 1;
  }
  return -1;
}

function getNextCode(sheet, colIndex, prefix, padLen) {
  const vals = sheet.getDataRange().getValues();
  let max = 0;
  const re = new RegExp("^" + prefix + "(\\d+)$", "i");
  for (let i = 1; i < vals.length; i++) {
    const m = re.exec(String(vals[i][colIndex - 1] || ""));
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return prefix + String(max + 1).padStart(padLen, "0");
}
