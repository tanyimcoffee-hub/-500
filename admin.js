/* ============================================================
   Joan500 – หน้าแอดมิน (จัดการสินค้า)
   ล็อกอินด้วย Supabase Auth + เพิ่ม/แก้/ลบสินค้า + อัปโหลดรูป
   ============================================================ */

const CONFIG = window.JOAN500_CONFIG || {};
const CATEGORIES = CONFIG.CATEGORIES || [];
const CODE_BRAND = CONFIG.CODE_BRAND || "J500";
const BUCKET = CONFIG.STORAGE_BUCKET || "product-images";

/* ---- DOM ---- */
const els = {
  configNotice: document.querySelector("#configNotice"),
  loginCard: document.querySelector("#loginCard"),
  loginForm: document.querySelector("#loginForm"),
  loginEmail: document.querySelector("#loginEmail"),
  loginPassword: document.querySelector("#loginPassword"),
  loginError: document.querySelector("#loginError"),
  logoutBtn: document.querySelector("#logoutBtn"),
  dashboard: document.querySelector("#dashboard"),
  userLine: document.querySelector("#userLine"),
  newProductBtn: document.querySelector("#newProductBtn"),
  productFormCard: document.querySelector("#productFormCard"),
  productForm: document.querySelector("#productForm"),
  formTitle: document.querySelector("#formTitle"),
  productId: document.querySelector("#productId"),
  fName: document.querySelector("#fName"),
  fCategory: document.querySelector("#fCategory"),
  fPrice: document.querySelector("#fPrice"),
  fCode: document.querySelector("#fCode"),
  fDescription: document.querySelector("#fDescription"),
  fImage: document.querySelector("#fImage"),
  fFeatured: document.querySelector("#fFeatured"),
  formPreview: document.querySelector("#formPreview"),
  formPreviewImg: document.querySelector("#formPreviewImg"),
  saveBtn: document.querySelector("#saveBtn"),
  cancelBtn: document.querySelector("#cancelBtn"),
  formError: document.querySelector("#formError"),
  adminProducts: document.querySelector("#adminProducts"),
  adminEmpty: document.querySelector("#adminEmpty"),
  productCount: document.querySelector("#productCount"),
  brandLogo: document.querySelector("#brandLogo"),
  toast: document.querySelector("#toast")
};

let supa = null;
let products = [];
let editingImageUrl = ""; // เก็บ url รูปเดิมตอนแก้ไข (ถ้าไม่เปลี่ยนรูป)

/* ============================================================
   เริ่มต้น
   ============================================================ */
function init() {
  setLogo(CONFIG.STATIC_LOGO || "logo/joan500-logo.jpg");
  fillCategorySelect();
  wireEvents();

  if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY || typeof window.supabase === "undefined") {
    show(els.configNotice);
    return;
  }

  supa = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  checkSession();
}

async function checkSession() {
  const { data } = await supa.auth.getSession();
  if (data.session) {
    enterDashboard(data.session.user);
  } else {
    show(els.loginCard);
  }
}

/* ============================================================
   ล็อกอิน / ออกจากระบบ
   ============================================================ */
function wireEvents() {
  els.loginForm.addEventListener("submit", handleLogin);
  els.logoutBtn.addEventListener("click", handleLogout);
  els.newProductBtn.addEventListener("click", () => openForm());
  els.cancelBtn.addEventListener("click", closeForm);
  els.productForm.addEventListener("submit", handleSave);
  els.fImage.addEventListener("change", previewImage);
  els.adminProducts.addEventListener("click", handleListClick);
}

async function handleLogin(event) {
  event.preventDefault();
  hide(els.loginError);
  els.loginError.textContent = "";
  setBusy(els.loginForm.querySelector("#loginBtn"), true, "กำลังเข้าสู่ระบบ...");

  const { data, error } = await supa.auth.signInWithPassword({
    email: els.loginEmail.value.trim(),
    password: els.loginPassword.value
  });

  setBusy(els.loginForm.querySelector("#loginBtn"), false, "เข้าสู่ระบบ");

  if (error) {
    els.loginError.textContent = "เข้าสู่ระบบไม่สำเร็จ: " + translateError(error.message);
    show(els.loginError);
    return;
  }
  enterDashboard(data.user);
}

async function handleLogout() {
  await supa.auth.signOut();
  hide(els.dashboard);
  hide(els.logoutBtn);
  els.loginPassword.value = "";
  show(els.loginCard);
}

function enterDashboard(user) {
  hide(els.loginCard);
  hide(els.configNotice);
  show(els.dashboard);
  show(els.logoutBtn);
  els.userLine.textContent = "เข้าสู่ระบบในชื่อ " + (user && user.email ? user.email : "");
  loadProducts();
}

/* ============================================================
   โหลด + แสดงรายการสินค้า
   ============================================================ */
async function loadProducts() {
  const { data, error } = await supa
    .from("products")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    showToast("โหลดสินค้าไม่สำเร็จ: " + error.message);
    return;
  }
  products = data || [];
  renderProducts();
}

function renderProducts() {
  els.productCount.textContent = String(products.length);
  els.adminEmpty.hidden = products.length > 0;
  els.adminProducts.innerHTML = products.map(adminCard).join("");
}

function adminCard(p) {
  const color = colorFor(p.category);
  const img = p.image_url
    ? `<img src="${escapeAttr(p.image_url)}" alt="${escapeAttr(p.name)}" loading="lazy">`
    : `<div class="admin-thumb-fallback">${escapeHtml(p.code || "—")}</div>`;
  return `
    <article class="admin-product" style="--tile-color:${color}">
      <div class="admin-thumb">${img}</div>
      <div class="admin-product-info">
        <div class="admin-product-top">
          <span class="code-pill-sm">${escapeHtml(p.code || "")}</span>
          ${p.featured ? '<span class="badge-featured">หน้าหลัก</span>' : ""}
        </div>
        <h4>${escapeHtml(p.name)}</h4>
        <div class="admin-product-meta">
          <span>${escapeHtml(p.category)}</span>
          <span class="price-sm">${escapeHtml(p.price || "สอบถามราคา")}</span>
        </div>
      </div>
      <div class="admin-product-actions">
        <button class="ghost-btn dark sm" type="button" data-edit="${escapeAttr(p.id)}">แก้ไข</button>
        <button class="danger-btn sm" type="button" data-delete="${escapeAttr(p.id)}">ลบ</button>
      </div>
    </article>
  `;
}

function handleListClick(event) {
  const editBtn = event.target.closest("[data-edit]");
  if (editBtn) {
    const product = products.find((p) => String(p.id) === editBtn.dataset.edit);
    if (product) openForm(product);
    return;
  }
  const delBtn = event.target.closest("[data-delete]");
  if (delBtn) {
    const product = products.find((p) => String(p.id) === delBtn.dataset.delete);
    if (product) handleDelete(product);
  }
}

/* ============================================================
   ฟอร์มเพิ่ม / แก้ไข
   ============================================================ */
function openForm(product) {
  hide(els.formError);
  els.productForm.reset();
  editingImageUrl = "";
  hide(els.formPreview);

  if (product) {
    els.formTitle.textContent = "แก้ไขสินค้า";
    els.productId.value = product.id;
    els.fName.value = product.name || "";
    els.fCategory.value = product.category || (CATEGORIES[0] && CATEGORIES[0].id) || "";
    els.fPrice.value = product.price || "";
    els.fCode.value = product.code || "";
    els.fDescription.value = product.description || "";
    els.fFeatured.checked = Boolean(product.featured);
    editingImageUrl = product.image_url || "";
    if (editingImageUrl) {
      els.formPreviewImg.src = editingImageUrl;
      show(els.formPreview);
    }
  } else {
    els.formTitle.textContent = "เพิ่มสินค้าใหม่";
    els.productId.value = "";
    els.fFeatured.checked = true;
  }

  show(els.productFormCard);
  els.productFormCard.scrollIntoView({ behavior: "smooth", block: "start" });
  els.fName.focus();
}

function closeForm() {
  hide(els.productFormCard);
  els.productForm.reset();
  editingImageUrl = "";
}

function previewImage() {
  const file = els.fImage.files[0];
  if (!file) {
    if (editingImageUrl) {
      els.formPreviewImg.src = editingImageUrl;
      show(els.formPreview);
    } else {
      hide(els.formPreview);
    }
    return;
  }
  els.formPreviewImg.src = URL.createObjectURL(file);
  show(els.formPreview);
}

async function handleSave(event) {
  event.preventDefault();
  hide(els.formError);
  setBusy(els.saveBtn, true, "กำลังบันทึก...");

  try {
    const id = els.productId.value || null;
    const category = els.fCategory.value;
    let code = els.fCode.value.trim();
    if (!code) code = await generateCode(category, id);

    // อัปโหลดรูปถ้ามีไฟล์ใหม่
    let imageUrl = editingImageUrl;
    const file = els.fImage.files[0];
    if (file) {
      imageUrl = await uploadImage(file, code);
    }

    const payload = {
      code,
      name: els.fName.value.trim(),
      category,
      price: els.fPrice.value.trim() || "สอบถามราคา",
      description: els.fDescription.value.trim(),
      image_url: imageUrl || null,
      featured: els.fFeatured.checked
    };

    if (id) {
      const { error } = await supa.from("products").update(payload).eq("id", id);
      if (error) throw error;
      showToast("แก้ไขสินค้าเรียบร้อย");
    } else {
      const { error } = await supa.from("products").insert(payload);
      if (error) throw error;
      showToast("เพิ่มสินค้าเรียบร้อย");
    }

    closeForm();
    await loadProducts();
  } catch (error) {
    els.formError.textContent = "บันทึกไม่สำเร็จ: " + (error.message || error);
    show(els.formError);
  } finally {
    setBusy(els.saveBtn, false, "บันทึกสินค้า");
  }
}

async function handleDelete(product) {
  const ok = window.confirm(`ลบสินค้า "${product.name}" (${product.code}) ใช่ไหม?\nการลบไม่สามารถย้อนกลับได้`);
  if (!ok) return;

  const { error } = await supa.from("products").delete().eq("id", product.id);
  if (error) {
    showToast("ลบไม่สำเร็จ: " + error.message);
    return;
  }

  // ลบรูปใน Storage ด้วย (ถ้าเป็นรูปที่อัปโหลดไว้ใน bucket นี้)
  const storagePath = pathFromPublicUrl(product.image_url);
  if (storagePath) {
    await supa.storage.from(BUCKET).remove([storagePath]).catch(() => {});
  }

  showToast("ลบสินค้าเรียบร้อย");
  await loadProducts();
}

/* ============================================================
   อัปโหลดรูป + สร้างรหัสอัตโนมัติ
   ============================================================ */
async function uploadImage(file, code) {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const safeCode = (code || "item").replace(/[^a-zA-Z0-9_-]/g, "");
  const rand = (window.crypto && window.crypto.randomUUID)
    ? window.crypto.randomUUID().slice(0, 8)
    : String(Math.floor(Math.random() * 1e8));
  const path = `${safeCode}-${rand}.${ext}`;

  const { error } = await supa.storage
    .from(BUCKET)
    .upload(path, file, { cacheControl: "3600", upsert: false });
  if (error) throw new Error("อัปโหลดรูปไม่สำเร็จ: " + error.message);

  const { data } = supa.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/* สร้างรหัสอัตโนมัติ เช่น J500-PA01 จากหมวดที่เลือก */
async function generateCode(categoryId, excludeId) {
  const cat = CATEGORIES.find((c) => c.id === categoryId);
  const prefix = cat ? cat.prefix : "OT";
  const head = `${CODE_BRAND}-${prefix}`;

  // หาเลขลำดับถัดไปจากรหัสที่มีอยู่ในหมวดนี้
  let max = 0;
  products.forEach((p) => {
    if (excludeId && String(p.id) === String(excludeId)) return;
    if (!p.code || !p.code.startsWith(head)) return;
    const num = parseInt(p.code.slice(head.length), 10);
    if (!Number.isNaN(num) && num > max) max = num;
  });

  return `${head}${String(max + 1).padStart(2, "0")}`;
}

/* ============================================================
   Utilities
   ============================================================ */
function fillCategorySelect() {
  els.fCategory.innerHTML = CATEGORIES
    .map((c) => `<option value="${escapeAttr(c.id)}">${escapeHtml(c.label)}</option>`)
    .join("");
}

function colorFor(categoryId) {
  const cat = CATEGORIES.find((c) => c.id === categoryId);
  return cat ? cat.color : "#9e5137";
}

/* แยก path ในบัคเก็ตจาก public url เพื่อใช้ลบรูป */
function pathFromPublicUrl(url) {
  if (!url) return "";
  const marker = `/object/public/${BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return "";
  return decodeURIComponent(url.slice(idx + marker.length));
}

function setLogo(src) {
  if (!els.brandLogo) return;
  els.brandLogo.src = src || "";
  els.brandLogo.onerror = () => els.brandLogo.classList.add("is-hidden");
}

function setBusy(button, busy, label) {
  if (!button) return;
  button.disabled = busy;
  if (label) button.textContent = label;
}

function translateError(message) {
  if (/invalid login credentials/i.test(message)) return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
  if (/email not confirmed/i.test(message)) return "อีเมลยังไม่ได้ยืนยัน";
  return message;
}

function show(el) { if (el) el.hidden = false; }
function hide(el) { if (el) el.hidden = true; }

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    els.toast.classList.remove("is-visible");
  }, 2800);
}

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}

init();
