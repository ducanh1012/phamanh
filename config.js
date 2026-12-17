const GAS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbwN6PTAGFWE_qqatGGNZTDqapctdARCbgyTmd90sU-Zo5o3H8XOdBusqjLtffldK65d/exec"; // Dán link Web App kết thúc bằng /exec của Google Apps Script vào đây

/**
 * Escape HTML để chống XSS khi render bằng innerHTML.
 */
function escapeHTML(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Kiểm tra người dùng đã cấu hình link GAS /exec hay chưa.
 */
function isGasConfigured() {
  return (
    typeof GAS_WEBAPP_URL === "string" &&
    GAS_WEBAPP_URL.trim() !== "" &&
    !GAS_WEBAPP_URL.includes("DAN_LINK_EXEC") &&
    /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/.test(GAS_WEBAPP_URL.trim())
  );
}

/**
 * Kiểm tra URL an toàn (chỉ cho phép http: hoặc https:).
 */
function getSafeUrl(url) {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
  } catch (e) {
    return "";
  }
  return "";
}

/**
 * Khởi tạo nút chuyển đổi Dark / Light mode (lưu trong localStorage).
 */
function initThemeToggle(btnId) {
  const btn = document.getElementById(btnId || "themeToggle");
  const saved = localStorage.getItem("theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initialTheme = saved || (prefersDark ? "dark" : "light");

  document.documentElement.setAttribute("data-theme", initialTheme);
  updateToggleLabel(btn, initialTheme);

  if (btn) {
    btn.addEventListener("click", function () {
      const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("theme", next);
      updateToggleLabel(btn, next);
    });
  }
}

function updateToggleLabel(btn, theme) {
  if (!btn) return;
  btn.textContent = theme === "dark" ? "☀️ Sáng" : "🌙 Tối";
  btn.setAttribute("aria-label", theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối");
}

/**
 * Dữ liệu mẫu dùng khi chưa dán GAS_WEBAPP_URL hoặc ở chế độ Demo.
 */
const SAMPLE_DOCS = [
  {
    ma: "TL01",
    tieu_de: "Bài giảng Lập trình Web cơ bản (HTML5 & CSS3)",
    mon_hoc: "Lập trình Web",
    loai_file: "PDF",
    mo_ta: "Tổng hợp kiến thức nền tảng HTML5 semantic, Flexbox, CSS Grid và responsive design cho sinh viên.",
    link: "https://developer.mozilla.org/vi/docs/Web/HTML",
    cong_khai: true
  },
  {
    ma: "TL02",
    tieu_de: "Slide Hướng dẫn JavaScript DOM & Fetch API",
    mon_hoc: "Lập trình Web",
    loai_file: "Slide",
    mo_ta: "Cách thao tác DOM an toàn, bắt sự kiện form và kết nối Google Sheets qua Google Apps Script.",
    link: "https://developer.mozilla.org/vi/docs/Web/API/Fetch_API",
    cong_khai: true
  },
  {
    ma: "TL03",
    tieu_de: "Bảng tổng hợp hàm Google Sheets thường dùng",
    mon_hoc: "Tin học văn phòng",
    loai_file: "Sheet",
    mo_ta: "Tài liệu tham khảo VLOOKUP, XLOOKUP, QUERY, FILTER và xử lý dữ liệu bảng tính thực tế.",
    link: "https://support.google.com/docs/table/25273?hl=vi",
    cong_khai: true
  },
  {
    ma: "TL04",
    tieu_de: "Đề cương ôn tập Cơ sở dữ liệu (Bản nháp)",
    mon_hoc: "Cơ sở dữ liệu",
    loai_file: "Doc",
    mo_ta: "Đề cương chuẩn bị cho kỳ thi cuối kỳ, đang cập nhật thêm ví dụ SQL nâng cao.",
    link: "https://www.w3schools.com/sql/",
    cong_khai: false
  }
];

const SAMPLE_WISHES = [
  {
    id: "LC001",
    thoi_gian: "17/12/2026 09:15:00",
    mssv: "2251010001",
    ho_ten: "Nguyễn Minh Anh",
    email: "minhanh@example.edu.vn",
    nguoi_nhan: "CaLop",
    noi_dung: "Chúc cả lớp mình hoàn thành đồ án Web thật xuất sắc và đạt điểm cao nhé!",
    hien_thi: true
  },
  {
    id: "LC002",
    thoi_gian: "17/12/2026 10:30:00",
    mssv: "2251010002",
    ho_ten: "Trần Quốc Bảo",
    email: "",
    nguoi_nhan: "Thầy/Cô bộ môn",
    noi_dung: "Cảm ơn thầy cô đã tận tình hướng dẫn suốt học kỳ qua ạ!",
    hien_thi: true
  },
  {
    id: "LC003",
    thoi_gian: "17/12/2026 11:45:00",
    mssv: "2251010003",
    ho_ten: "Lê Thu Hà",
    email: "thuha@example.edu.vn",
    nguoi_nhan: "CaLop",
    noi_dung: "Tài liệu ở mục Chia sẻ hữu ích quá, cảm ơn bạn đã tổng hợp nha.",
    hien_thi: false
  }
];
