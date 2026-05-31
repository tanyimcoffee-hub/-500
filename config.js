/* ============================================================
   Joan500 – ไฟล์ตั้งค่ากลาง (Configuration)
   แก้ไขค่าด้านล่างให้ตรงกับร้านของคุณ
   ดูวิธีหาค่า SUPABASE ได้ใน SETUP.md
   ============================================================ */

window.JOAN500_CONFIG = {
  /* ---- Supabase (ฐานข้อมูลสินค้า + รูปภาพ + ระบบล็อกอินแอดมิน) ----
     นำมาจาก Supabase > Project Settings > API
     - SUPABASE_URL  = Project URL
     - SUPABASE_ANON_KEY = anon public key (เปิดเผยได้ ปลอดภัยด้วยระบบ RLS)
     ถ้ายังไม่ได้ตั้งค่า เว็บหน้าร้านจะแสดงสินค้าตัวอย่างสำรองไปก่อน */
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",

  /* ชื่อ bucket ใน Supabase Storage สำหรับเก็บรูปสินค้า (ตั้งตาม SETUP.md) */
  STORAGE_BUCKET: "product-images",

  /* ---- ช่องทางติดต่อ ---- */
  // ลิงก์เพจ LINE (เช่น https://line.me/R/ti/p/@xxxxxxx) — ใส่ "#" ถ้ายังไม่มี
  LINE_PAGE_URL: "https://line.me/R/ti/p/@684hwuou",
  // LINE Official Account ID (ถ้ามี เช่น "@684hwuou") เพื่อส่งข้อความพร้อมรหัสสินค้าอัตโนมัติ
  LINE_OA_ID: "",
  // ลิงก์ Instagram (เช่น https://instagram.com/yourshop) — ใส่ "#" ถ้ายังไม่มี
  INSTAGRAM_URL: "#",

  // โลโก้สำรอง (ใช้เมื่อยังไม่ได้อัปโหลดโลโก้ในฐานข้อมูล)
  STATIC_LOGO: "logo/joan500-logo.jpg",

  /* ---- หมวดสินค้า / สี / อักษรนำหน้ารหัส ----
     หมวดเหล่านี้ใช้ทั้งหน้าร้านและหน้าแอดมิน
     prefix ใช้สร้างรหัสสินค้าอัตโนมัติ เช่น รองเท้า -> J500-SO01 */
  CATEGORIES: [
    { id: "เสื้อ", label: "เสื้อ", prefix: "SH", color: "#6f3039" },
    { id: "รองเท้า", label: "รองเท้า", prefix: "SO", color: "#315c74" },
    { id: "หมวก", label: "หมวก", prefix: "HA", color: "#515f3c" },
    { id: "กางเกง", label: "กางเกง", prefix: "PA", color: "#40566d" },
    { id: "กระเป๋า", label: "กระเป๋า", prefix: "BA", color: "#8d573a" },
    { id: "เข็มขัด", label: "เข็มขัด", prefix: "BE", color: "#6d4628" },
    { id: "แว่น", label: "แว่น", prefix: "GL", color: "#273d43" },
    { id: "Other", label: "Other", prefix: "OT", color: "#9e5137" }
  ],

  // อักษรนำหน้ารหัสร้าน (ผลลัพธ์เช่น J500-SO01)
  CODE_BRAND: "J500"
};
