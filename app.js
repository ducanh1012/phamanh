(function () {
  let publicDocs = [];

  document.addEventListener("DOMContentLoaded", function () {
    initThemeToggle("themeToggle");
    initScrollSpy();
    loadDocs();
    loadWishes();
    initWishForm();
    initDocFilters();
    initDocModal();
  });

  // ===== ACTIVE NAV KHI CUỘN =====
  function initScrollSpy() {
    const sections = document.querySelectorAll("main section[id]");
    const navLinks = document.querySelectorAll(".nav-links a[href^='#']");
    if (!sections.length || !navLinks.length) return;

    function updateActive() {
      let currentId = sections[0].id;
      const scrollY = window.scrollY + 120;
      sections.forEach(function (sec) {
        if (scrollY >= sec.offsetTop) {
          currentId = sec.id;
        }
      });
      navLinks.forEach(function (link) {
        link.classList.toggle("active", link.getAttribute("href") === "#" + currentId);
      });
    }

    window.addEventListener("scroll", updateActive, { passive: true });
    updateActive();
  }

  // ===== GÓC CHIA SẺ TÀI LIỆU (CHỈ ĐỌC) =====
  async function loadDocs() {
    const notice = document.getElementById("docsNotice");
    if (!isGasConfigured()) {
      notice.classList.remove("hidden");
      publicDocs = SAMPLE_DOCS.filter(function (d) { return Boolean(d.cong_khai); });
      populateDocFilters(publicDocs);
      renderDocs();
      return;
    }

    try {
      const res = await fetch(GAS_WEBAPP_URL + "?action=docs");
      const json = await res.json();
      if (json && json.ok && Array.isArray(json.items)) {
        publicDocs = json.items.filter(function (d) { return Boolean(d.cong_khai); });
      } else {
        publicDocs = [];
      }
      populateDocFilters(publicDocs);
      renderDocs();
    } catch (err) {
      document.getElementById("docResultCount").textContent = "Không thể tải tài liệu từ Google Sheets.";
      document.getElementById("docsGrid").innerHTML = "";
    }
  }

  function populateDocFilters(docs) {
    const subjectSelect = document.getElementById("docSubjectFilter");
    const typeSelect = document.getElementById("docTypeFilter");

    const subjects = Array.from(new Set(docs.map(function (d) { return d.mon_hoc; }).filter(Boolean))).sort();
    const types = Array.from(new Set(docs.map(function (d) { return d.loai_file; }).filter(Boolean))).sort();

    subjectSelect.innerHTML = '<option value="">Tất cả môn học</option>' +
      subjects.map(function (s) { return '<option value="' + escapeHTML(s) + '">' + escapeHTML(s) + '</option>'; }).join("");
    typeSelect.innerHTML = '<option value="">Tất cả loại file</option>' +
      types.map(function (t) { return '<option value="' + escapeHTML(t) + '">' + escapeHTML(t) + '</option>'; }).join("");
  }

  function initDocFilters() {
    document.getElementById("docSearch").addEventListener("input", renderDocs);
    document.getElementById("docSubjectFilter").addEventListener("change", renderDocs);
    document.getElementById("docTypeFilter").addEventListener("change", renderDocs);
  }

  function renderDocs() {
    const q = document.getElementById("docSearch").value.trim().toLowerCase();
    const subject = document.getElementById("docSubjectFilter").value;
    const type = document.getElementById("docTypeFilter").value;

    const filtered = publicDocs.filter(function (doc) {
      const matchTitle = !q || (doc.tieu_de || "").toLowerCase().includes(q);
      const matchSubject = !subject || doc.mon_hoc === subject;
      const matchType = !type || doc.loai_file === type;
      return matchTitle && matchSubject && matchType;
    });

    document.getElementById("docResultCount").textContent = "Hiển thị " + filtered.length + " / " + publicDocs.length + " tài liệu công khai";

    const grid = document.getElementById("docsGrid");
    if (!filtered.length) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">Không tìm thấy tài liệu phù hợp.</div>';
      return;
    }

    grid.innerHTML = filtered.map(function (doc, idx) {
      return (
        '<article class="card doc-card" tabindex="0" role="button" data-doc-ma="' + escapeHTML(doc.ma) + '">' +
          '<div class="doc-meta">' +
            '<span class="badge">' + escapeHTML(doc.ma) + '</span>' +
            '<span class="badge badge-public">' + escapeHTML(doc.loai_file) + '</span>' +
          '</div>' +
          '<h3>' + escapeHTML(doc.tieu_de) + '</h3>' +
          '<p>' + escapeHTML(doc.mo_ta || "Không có mô tả.") + '</p>' +
          '<div class="wish-meta">Môn: ' + escapeHTML(doc.mon_hoc) + '</div>' +
        '</article>'
      );
    }).join("");

    grid.querySelectorAll(".doc-card").forEach(function (card) {
      card.addEventListener("click", function () {
        const ma = card.getAttribute("data-doc-ma");
        const doc = publicDocs.find(function (d) { return d.ma === ma; });
        if (doc) openDocModal(doc);
      });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          card.click();
        }
      });
    });
  }

  // ===== MODAL XEM CHI TIẾT TÀI LIỆU =====
  function initDocModal() {
    const modal = document.getElementById("docModal");
    document.getElementById("closeDocModal").addEventListener("click", function () { modal.close(); });
    document.getElementById("cancelDocModal").addEventListener("click", function () { modal.close(); });
    modal.addEventListener("click", function (e) {
      if (e.target === modal) modal.close();
    });
  }

  function openDocModal(doc) {
    document.getElementById("modalDocTitle").textContent = doc.tieu_de || "Chi tiết tài liệu";
    document.getElementById("modalDocCode").textContent = doc.ma || "";
    document.getElementById("modalDocSubject").textContent = doc.mon_hoc || "";
    document.getElementById("modalDocType").textContent = doc.loai_file || "";
    document.getElementById("modalDocDesc").textContent = doc.mo_ta || "Không có mô tả.";

    const linkEl = document.getElementById("modalDocLink");
    const safe = getSafeUrl(doc.link);
    if (safe) {
      linkEl.href = safe;
      linkEl.classList.remove("hidden");
    } else {
      linkEl.href = "#";
      linkEl.classList.add("hidden");
    }

    document.getElementById("docModal").showModal();
  }

  // ===== FORM & BẢNG LỜI CHÚC =====
  async function loadWishes() {
    const listEl = document.getElementById("wishesList");
    if (!isGasConfigured()) {
      const publicSample = SAMPLE_WISHES.filter(function (w) { return Boolean(w.hien_thi); });
      renderWishes(publicSample);
      return;
    }

    try {
      const res = await fetch(GAS_WEBAPP_URL);
      const json = await res.json();
      const rows = (json && json.data) ? json.data : [];
      renderWishes(rows);
    } catch (err) {
      listEl.innerHTML = '<div class="empty-state">Không thể tải danh sách lời chúc.</div>';
    }
  }

  function renderWishes(wishes) {
    const listEl = document.getElementById("wishesList");
    if (!wishes.length) {
      listEl.innerHTML = '<div class="empty-state">Chưa có lời chúc công khai nào. Hãy là người đầu tiên nhé!</div>';
      return;
    }

    listEl.innerHTML = wishes.map(function (w) {
      return (
        '<div class="wish-item">' +
          '<div class="wish-header">' +
            '<strong>' + escapeHTML(w.ho_ten) + '</strong>' +
            '<span class="badge">Gửi: ' + escapeHTML(w.nguoi_nhan || "CaLop") + '</span>' +
          '</div>' +
          '<p style="margin:0 0 6px;">' + escapeHTML(w.noi_dung) + '</p>' +
          '<div class="wish-meta">' + escapeHTML(w.thoi_gian || "") + '</div>' +
        '</div>'
      );
    }).join("");
  }

  function showWishStatus(msg, isError) {
    const el = document.getElementById("wishStatus");
    el.textContent = msg;
    el.className = "status-msg " + (isError ? "err" : "ok");
  }

  function initWishForm() {
    const form = document.getElementById("wishForm");
    const submitBtn = document.getElementById("wishSubmitBtn");

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const mssv = document.getElementById("mssv").value.trim();
      const ho_ten = document.getElementById("ho_ten").value.trim();
      const email = document.getElementById("email").value.trim();
      const nguoi_nhan = document.getElementById("nguoi_nhan").value.trim() || "CaLop";
      const noi_dung = document.getElementById("noi_dung").value.trim();

      if (!mssv || !ho_ten || !noi_dung) {
        showWishStatus("Vui lòng nhập đầy đủ MSSV, Họ tên và Nội dung lời chúc.", true);
        return;
      }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showWishStatus("Định dạng email chưa hợp lệ.", true);
        return;
      }

      if (!isGasConfigured()) {
        showWishStatus("Chế độ xem trước: Chưa dán link GAS_WEBAPP_URL nên lời chúc chưa gửi lên Google Sheets.", true);
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Đang gửi...";

      try {
        const res = await fetch(GAS_WEBAPP_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "create_wish",
            mssv: mssv,
            ho_ten: ho_ten,
            email: email,
            nguoi_nhan: nguoi_nhan,
            noi_dung: noi_dung
          })
        });
        const json = await res.json();
        if (json && json.ok) {
          showWishStatus("Gửi lời chúc thành công! Cảm ơn bạn nhiều.", false);
          form.reset();
          document.getElementById("nguoi_nhan").value = "CaLop";
          loadWishes();
        } else {
          showWishStatus((json && json.error) || "Gửi thất bại, vui lòng thử lại.", true);
        }
      } catch (err) {
        showWishStatus("Lỗi kết nối tới Google Apps Script.", true);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Gửi lời chúc";
      }
    });
  }
})();
