(function () {
  const SESSION_KEY_STORAGE = "vnuf2_admin_key";
  const DEMO_DOCS_STORAGE = "vnuf2_demo_docs";
  const DEMO_WISHES_STORAGE = "vnuf2_demo_wishes";

  let isDemoMode = false;
  let adminKey = "";
  let allDocs = [];
  let allWishes = [];
  let pendingDelete = null; // { type: 'doc'|'wish', id: string }

  document.addEventListener("DOMContentLoaded", function () {
    initThemeToggle("themeToggle");
    initLoginHandlers();
    initTabs();
    initFilters();
    initModals();

    // Tự bật Demo nếu chưa dán GAS_WEBAPP_URL
    if (!isGasConfigured()) {
      enterDemoMode();
      return;
    }

    const savedKey = sessionStorage.getItem(SESSION_KEY_STORAGE);
    if (savedKey) {
      adminKey = savedKey;
      loadAdminData(false);
    }
  });

  // ===== ĐĂNG NHẬP & DEMO =====
  function initLoginHandlers() {
    document.getElementById("loginForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      const key = document.getElementById("adminKeyInput").value.trim();
      if (!key) return;
      if (!isGasConfigured()) {
        showLoginStatus("Chưa cấu hình GAS_WEBAPP_URL. Đang chuyển sang chế độ Demo cục bộ.", true);
        enterDemoMode();
        return;
      }
      const btn = document.getElementById("loginBtn");
      btn.disabled = true;
      btn.textContent = "Đang xác thực...";
      try {
        const res = await gasPost({ action: "admin_verify", admin_key: key });
        if (res && res.ok) {
          adminKey = key;
          isDemoMode = false;
          sessionStorage.setItem(SESSION_KEY_STORAGE, key);
          await loadAdminData(true);
        } else {
          showLoginStatus((res && res.error) || "Admin Key không đúng.", true);
        }
      } catch (err) {
        showLoginStatus("Lỗi kết nối tới Google Apps Script.", true);
      } finally {
        btn.disabled = false;
        btn.textContent = "Đăng nhập";
      }
    });

    document.getElementById("demoModeBtn").addEventListener("click", enterDemoMode);
    document.getElementById("logoutBtn").addEventListener("click", function () {
      sessionStorage.removeItem(SESSION_KEY_STORAGE);
      adminKey = "";
      isDemoMode = false;
      document.getElementById("dashboardView").classList.add("hidden");
      document.getElementById("logoutBtn").classList.add("hidden");
      document.getElementById("loginView").classList.remove("hidden");
    });

    document.getElementById("resetDemoBtn").addEventListener("click", function () {
      localStorage.setItem(DEMO_DOCS_STORAGE, JSON.stringify(SAMPLE_DOCS));
      localStorage.setItem(DEMO_WISHES_STORAGE, JSON.stringify(SAMPLE_WISHES));
      loadDemoData();
    });
  }

  function showLoginStatus(msg, isErr) {
    const el = document.getElementById("loginStatus");
    el.textContent = msg;
    el.className = "status-msg " + (isErr ? "err" : "ok");
  }

  function enterDemoMode() {
    isDemoMode = true;
    document.getElementById("loginView").classList.add("hidden");
    document.getElementById("dashboardView").classList.remove("hidden");
    document.getElementById("logoutBtn").classList.remove("hidden");
    document.getElementById("demoBanner").classList.remove("hidden");
    loadDemoData();
  }

  function loadDemoData() {
    if (!localStorage.getItem(DEMO_DOCS_STORAGE)) {
      localStorage.setItem(DEMO_DOCS_STORAGE, JSON.stringify(SAMPLE_DOCS));
    }
    if (!localStorage.getItem(DEMO_WISHES_STORAGE)) {
      localStorage.setItem(DEMO_WISHES_STORAGE, JSON.stringify(SAMPLE_WISHES));
    }
    allDocs = JSON.parse(localStorage.getItem(DEMO_DOCS_STORAGE) || "[]");
    allWishes = JSON.parse(localStorage.getItem(DEMO_WISHES_STORAGE) || "[]");
    refreshUI();
  }

  function saveDemoData() {
    localStorage.setItem(DEMO_DOCS_STORAGE, JSON.stringify(allDocs));
    localStorage.setItem(DEMO_WISHES_STORAGE, JSON.stringify(allWishes));
  }

  // ===== API GAS =====
  async function gasPost(payload) {
    const res = await fetch(GAS_WEBAPP_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    return await res.json();
  }

  async function loadAdminData(showErrOnLogin) {
    try {
      const res = await gasPost({ action: "admin_list_all", admin_key: adminKey });
      if (res && res.ok) {
        allDocs = Array.isArray(res.docs) ? res.docs : [];
        allWishes = Array.isArray(res.wishes) ? res.wishes : [];
        document.getElementById("loginView").classList.add("hidden");
        document.getElementById("dashboardView").classList.remove("hidden");
        document.getElementById("logoutBtn").classList.remove("hidden");
        document.getElementById("demoBanner").classList.add("hidden");
        refreshUI();
      } else {
        sessionStorage.removeItem(SESSION_KEY_STORAGE);
        if (showErrOnLogin) showLoginStatus((res && res.error) || "Xác thực thất bại.", true);
      }
    } catch (err) {
      if (showErrOnLogin) showLoginStatus("Không thể tải dữ liệu từ GAS.", true);
    }
  }

  // ===== TABS ARIA =====
  function initTabs() {
    const tabDocs = document.getElementById("tabDocsBtn");
    const tabWishes = document.getElementById("tabWishesBtn");
    const panelDocs = document.getElementById("panelDocs");
    const panelWishes = document.getElementById("panelWishes");

    function selectTab(isDocs) {
      tabDocs.setAttribute("aria-selected", String(isDocs));
      tabWishes.setAttribute("aria-selected", String(!isDocs));
      panelDocs.classList.toggle("hidden", !isDocs);
      panelWishes.classList.toggle("hidden", isDocs);
    }

    tabDocs.addEventListener("click", function () { selectTab(true); });
    tabWishes.addEventListener("click", function () { selectTab(false); });
  }

  function initFilters() {
    ["adminDocSearch", "adminDocSubject", "adminDocType", "adminDocStatus"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", renderDocsTable);
      document.getElementById(id).addEventListener("change", renderDocsTable);
    });
    ["adminWishSearch", "adminWishStatus"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", renderWishesTable);
      document.getElementById(id).addEventListener("change", renderWishesTable);
    });
  }

  function refreshUI() {
    document.getElementById("statTotalDocs").textContent = allDocs.length;
    document.getElementById("statPublicDocs").textContent = allDocs.filter(function (d) { return Boolean(d.cong_khai); }).length;
    document.getElementById("statTotalWishes").textContent = allWishes.length;
    document.getElementById("statVisibleWishes").textContent = allWishes.filter(function (w) { return Boolean(w.hien_thi); }).length;

    const subjects = Array.from(new Set(allDocs.map(function (d) { return d.mon_hoc; }).filter(Boolean))).sort();
    const types = Array.from(new Set(allDocs.map(function (d) { return d.loai_file; }).filter(Boolean))).sort();
    const sEl = document.getElementById("adminDocSubject");
    const tEl = document.getElementById("adminDocType");
    const prevS = sEl.value, prevT = tEl.value;
    sEl.innerHTML = '<option value="">Tất cả môn học</option>' + subjects.map(function (s) { return '<option value="' + escapeHTML(s) + '">' + escapeHTML(s) + '</option>'; }).join("");
    tEl.innerHTML = '<option value="">Tất cả loại file</option>' + types.map(function (t) { return '<option value="' + escapeHTML(t) + '">' + escapeHTML(t) + '</option>'; }).join("");
    sEl.value = prevS;
    tEl.value = prevT;

    renderDocsTable();
    renderWishesTable();
  }

  function renderDocsTable() {
    const q = document.getElementById("adminDocSearch").value.trim().toLowerCase();
    const sub = document.getElementById("adminDocSubject").value;
    const typ = document.getElementById("adminDocType").value;
    const st = document.getElementById("adminDocStatus").value;

    const filtered = allDocs.filter(function (d) {
      const mQ = !q || (d.tieu_de || "").toLowerCase().includes(q) || (d.ma || "").toLowerCase().includes(q);
      const mS = !sub || d.mon_hoc === sub;
      const mT = !typ || d.loai_file === typ;
      const mSt = !st || String(Boolean(d.cong_khai)) === st;
      return mQ && mS && mT && mSt;
    });

    const body = document.getElementById("adminDocsBody");
    if (!filtered.length) {
      body.innerHTML = '<tr><td colspan="6" class="empty-state">Không có tài liệu nào.</td></tr>';
      return;
    }

    body.innerHTML = filtered.map(function (d) {
      const pub = Boolean(d.cong_khai);
      return (
        '<tr>' +
          '<td><strong>' + escapeHTML(d.ma) + '</strong></td>' +
          '<td>' + escapeHTML(d.tieu_de) + '</td>' +
          '<td>' + escapeHTML(d.mon_hoc) + '</td>' +
          '<td>' + escapeHTML(d.loai_file) + '</td>' +
          '<td><span class="badge ' + (pub ? "badge-public" : "badge-draft") + '">' + (pub ? "Công khai" : "Nháp") + '</span></td>' +
          '<td><div class="actions-cell">' +
            '<button class="btn btn-secondary btn-sm" data-action="toggle-doc" data-id="' + escapeHTML(d.ma) + '">' + (pub ? "Ẩn/Nháp" : "Công khai") + '</button>' +
            '<button class="btn btn-secondary btn-sm" data-action="edit-doc" data-id="' + escapeHTML(d.ma) + '">Sửa</button>' +
            '<button class="btn btn-danger btn-sm" data-action="del-doc" data-id="' + escapeHTML(d.ma) + '">Xóa</button>' +
          '</div></td>' +
        '</tr>'
      );
    }).join("");

    body.querySelectorAll("button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const act = btn.getAttribute("data-action");
        const id = btn.getAttribute("data-id");
        if (act === "toggle-doc") toggleDocPublic(id);
        if (act === "edit-doc") openEditDoc(id);
        if (act === "del-doc") askDelete("doc", id, "tài liệu " + id);
      });
    });
  }

  function renderWishesTable() {
    const q = document.getElementById("adminWishSearch").value.trim().toLowerCase();
    const st = document.getElementById("adminWishStatus").value;

    const filtered = allWishes.filter(function (w) {
      const text = ((w.ho_ten || "") + " " + (w.mssv || "") + " " + (w.noi_dung || "") + " " + (w.id || "")).toLowerCase();
      const mQ = !q || text.includes(q);
      const mSt = !st || String(Boolean(w.hien_thi)) === st;
      return mQ && mSt;
    });

    const body = document.getElementById("adminWishesBody");
    if (!filtered.length) {
      body.innerHTML = '<tr><td colspan="8" class="empty-state">Không có lời chúc nào.</td></tr>';
      return;
    }

    body.innerHTML = filtered.map(function (w) {
      const vis = Boolean(w.hien_thi);
      return (
        '<tr>' +
          '<td><strong>' + escapeHTML(w.id) + '</strong></td>' +
          '<td>' + escapeHTML(w.thoi_gian) + '</td>' +
          '<td>' + escapeHTML(w.mssv) + '</td>' +
          '<td>' + escapeHTML(w.ho_ten) + (w.email ? '<div class="wish-meta">' + escapeHTML(w.email) + '</div>' : "") + '</td>' +
          '<td>' + escapeHTML(w.nguoi_nhan) + '</td>' +
          '<td>' + escapeHTML(w.noi_dung) + '</td>' +
          '<td><span class="badge ' + (vis ? "badge-public" : "badge-draft") + '">' + (vis ? "Đang hiện" : "Đang ẩn") + '</span></td>' +
          '<td><div class="actions-cell">' +
            '<button class="btn btn-secondary btn-sm" data-action="toggle-wish" data-id="' + escapeHTML(w.id) + '">' + (vis ? "Ẩn" : "Hiện") + '</button>' +
            '<button class="btn btn-secondary btn-sm" data-action="edit-wish" data-id="' + escapeHTML(w.id) + '">Sửa</button>' +
            '<button class="btn btn-danger btn-sm" data-action="del-wish" data-id="' + escapeHTML(w.id) + '">Xóa</button>' +
          '</div></td>' +
        '</tr>'
      );
    }).join("");

    body.querySelectorAll("button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const act = btn.getAttribute("data-action");
        const id = btn.getAttribute("data-id");
        if (act === "toggle-wish") toggleWishVisible(id);
        if (act === "edit-wish") openEditWish(id);
        if (act === "del-wish") askDelete("wish", id, "lời chúc " + id);
      });
    });
  }

  // ===== MODALS CRUD =====
  function initModals() {
    const docModal = document.getElementById("docFormModal");
    const wishModal = document.getElementById("wishFormModal");
    const delModal = document.getElementById("confirmDeleteModal");

    document.getElementById("addDocBtn").addEventListener("click", function () {
      document.getElementById("docFormModalTitle").textContent = "Thêm Tài liệu mới";
      document.getElementById("docForm").reset();
      document.getElementById("docFormMa").value = "";
      document.getElementById("docFormPublic").checked = true;
      docModal.showModal();
    });

    ["closeDocFormModal", "cancelDocFormModal"].forEach(function (id) {
      document.getElementById(id).addEventListener("click", function () { docModal.close(); });
    });
    ["closeWishFormModal", "cancelWishFormModal"].forEach(function (id) {
      document.getElementById(id).addEventListener("click", function () { wishModal.close(); });
    });
    ["closeConfirmModal", "cancelConfirmModal"].forEach(function (id) {
      document.getElementById(id).addEventListener("click", function () { delModal.close(); });
    });

    document.getElementById("docForm").addEventListener("submit", handleSaveDoc);
    document.getElementById("wishEditForm").addEventListener("submit", handleSaveWish);
    document.getElementById("confirmDeleteBtn").addEventListener("click", handleConfirmDelete);
  }

  function nextDocCode() {
    let max = 0;
    allDocs.forEach(function (d) {
      const m = /^TL(\d+)$/i.exec(d.ma || "");
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    return "TL" + String(max + 1).padStart(2, "0");
  }

  function openEditDoc(ma) {
    const d = allDocs.find(function (x) { return x.ma === ma; });
    if (!d) return;
    document.getElementById("docFormModalTitle").textContent = "Sửa Tài liệu " + d.ma;
    document.getElementById("docFormMa").value = d.ma;
    document.getElementById("docFormTitle").value = d.tieu_de || "";
    document.getElementById("docFormSubject").value = d.mon_hoc || "";
    document.getElementById("docFormType").value = d.loai_file || "";
    document.getElementById("docFormLink").value = d.link || "";
    document.getElementById("docFormDesc").value = d.mo_ta || "";
    document.getElementById("docFormPublic").checked = Boolean(d.cong_khai);
    document.getElementById("docFormModal").showModal();
  }

  async function handleSaveDoc(e) {
    e.preventDefault();
    const ma = document.getElementById("docFormMa").value.trim();
    const safeLink = getSafeUrl(document.getElementById("docFormLink").value.trim());
    if (!safeLink) {
      alert("Link phải bắt đầu bằng http:// hoặc https://");
      return;
    }
    const data = {
      tieu_de: document.getElementById("docFormTitle").value.trim(),
      mon_hoc: document.getElementById("docFormSubject").value.trim(),
      loai_file: document.getElementById("docFormType").value.trim(),
      link: safeLink,
      mo_ta: document.getElementById("docFormDesc").value.trim(),
      cong_khai: document.getElementById("docFormPublic").checked
    };

    if (isDemoMode) {
      if (ma) {
        const idx = allDocs.findIndex(function (d) { return d.ma === ma; });
        if (idx !== -1) allDocs[idx] = Object.assign({ ma: ma }, data);
      } else {
        allDocs.push(Object.assign({ ma: nextDocCode() }, data));
      }
      saveDemoData();
      refreshUI();
      document.getElementById("docFormModal").close();
      return;
    }

    const res = await gasPost(Object.assign({
      action: ma ? "update_doc" : "create_doc",
      admin_key: adminKey,
      ma: ma
    }, data));
    if (res && res.ok) {
      document.getElementById("docFormModal").close();
      await loadAdminData(false);
    } else {
      alert((res && res.error) || "Lưu thất bại.");
    }
  }

  async function toggleDocPublic(ma) {
    if (isDemoMode) {
      const d = allDocs.find(function (x) { return x.ma === ma; });
      if (d) d.cong_khai = !d.cong_khai;
      saveDemoData();
      refreshUI();
      return;
    }
    const res = await gasPost({ action: "toggle_doc_public", admin_key: adminKey, ma: ma });
    if (res && res.ok) await loadAdminData(false);
    else alert((res && res.error) || "Không thể cập nhật trạng thái.");
  }

  function openEditWish(id) {
    const w = allWishes.find(function (x) { return x.id === id; });
    if (!w) return;
    document.getElementById("wishEditId").value = w.id;
    document.getElementById("wishEditMssv").value = w.mssv || "";
    document.getElementById("wishEditName").value = w.ho_ten || "";
    document.getElementById("wishEditEmail").value = w.email || "";
    document.getElementById("wishEditRecipient").value = w.nguoi_nhan || "CaLop";
    document.getElementById("wishEditContent").value = w.noi_dung || "";
    document.getElementById("wishEditVisible").checked = Boolean(w.hien_thi);
    document.getElementById("wishFormModal").showModal();
  }

  async function handleSaveWish(e) {
    e.preventDefault();
    const id = document.getElementById("wishEditId").value.trim();
    const data = {
      id: id,
      mssv: document.getElementById("wishEditMssv").value.trim(),
      ho_ten: document.getElementById("wishEditName").value.trim(),
      email: document.getElementById("wishEditEmail").value.trim(),
      nguoi_nhan: document.getElementById("wishEditRecipient").value.trim() || "CaLop",
      noi_dung: document.getElementById("wishEditContent").value.trim(),
      hien_thi: document.getElementById("wishEditVisible").checked
    };

    if (isDemoMode) {
      const idx = allWishes.findIndex(function (w) { return w.id === id; });
      if (idx !== -1) allWishes[idx] = Object.assign({}, allWishes[idx], data);
      saveDemoData();
      refreshUI();
      document.getElementById("wishFormModal").close();
      return;
    }

    const res = await gasPost(Object.assign({ action: "update_wish", admin_key: adminKey }, data));
    if (res && res.ok) {
      document.getElementById("wishFormModal").close();
      await loadAdminData(false);
    } else {
      alert((res && res.error) || "Lưu lời chúc thất bại.");
    }
  }

  async function toggleWishVisible(id) {
    if (isDemoMode) {
      const w = allWishes.find(function (x) { return x.id === id; });
      if (w) w.hien_thi = !w.hien_thi;
      saveDemoData();
      refreshUI();
      return;
    }
    const res = await gasPost({ action: "toggle_wish_visible", admin_key: adminKey, id: id });
    if (res && res.ok) await loadAdminData(false);
    else alert((res && res.error) || "Không thể đổi trạng thái lời chúc.");
  }

  function askDelete(type, id, label) {
    pendingDelete = { type: type, id: id };
    document.getElementById("confirmDeleteText").textContent = "Bạn có chắc chắn muốn xóa " + label + "? Hành động này sẽ xóa thật và không thể hoàn tác.";
    document.getElementById("confirmDeleteModal").showModal();
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    const { type, id } = pendingDelete;
    pendingDelete = null;
    document.getElementById("confirmDeleteModal").close();

    if (isDemoMode) {
      if (type === "doc") allDocs = allDocs.filter(function (d) { return d.ma !== id; });
      else allWishes = allWishes.filter(function (w) { return w.id !== id; });
      saveDemoData();
      refreshUI();
      return;
    }

    const payload = type === "doc"
      ? { action: "delete_doc", admin_key: adminKey, ma: id }
      : { action: "delete_wish", admin_key: adminKey, id: id };

    const res = await gasPost(payload);
    if (res && res.ok) await loadAdminData(false);
    else alert((res && res.error) || "Xóa thất bại.");
  }
})();
