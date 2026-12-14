# ระบบจัดวางตารางเวรทำความสะอาด (Cleaning Duty Prototype)

โปรเจกต์ต้นแบบระบบจัดวางตารางเวรทำความสะอาด ประกอบด้วยหน้าเว็บแบบ Single Page Application (SPA) ด้วย HTML5 / CSS3 / Vanilla JavaScript และส่วนรับ-ตรวจสอบข้อมูลฟอร์มฝั่งเซิร์ฟเวอร์ด้วย Vanilla PHP 8 (ยังไม่เชื่อมต่อฐานข้อมูล)

## โครงสร้างโฟลเดอร์

```text
Parinya_moblieaaaapp/
├── README.md                                  # เอกสารภาพรวมโปรเจกต์
├── ai-backend-ปริญญา.md                        # คู่มืออธิบายโครงสร้าง Backend PHP และขั้นตอนทดสอบ
├── ปริญญา-mobileapp-backend.zip               # ไฟล์บีบอัดสำหรับส่งงาน
└── ปริญญา-mobileapp-backend/
    ├── ai-backend-ปริญญา.md                    # คู่มือ Backend PHP (ชุดเดียวกับด้านบน)
    └── cleaning-duty-frontend/
        ├── index.html                         # หน้าหลัก SPA (โหมดเชื่อมต่อ PHP / สาธิต)
        ├── index-standalone.html              # ไฟล์เดี่ยวที่รวม CSS + JS สำหรับเปิดแบบออฟไลน์
        ├── README.md                          # เอกสารรายละเอียด Frontend และ Backend
        ├── css/                               # สไตล์ชีต 5 ไฟล์ (tokens, base, layout, components, screens)
        ├── js/                                # โค้ด JavaScript (router, validation, views, api bridge)
        └── api/                               # ตัวรับและตรวจสอบฟอร์มฝั่ง PHP (12 endpoints)
            ├── lib/
            │   ├── .htaccess                  # ป้องกันการเข้าถึงโฟลเดอร์ lib ผ่านเว็บ
            │   ├── bootstrap.php              # ตัวช่วยกลาง (ตรวจฟิลด์, XSS escape, JSON response)
            │   └── mockdata.php               # ข้อมูลจำลองฝั่ง Server (แทนฐานข้อมูล)
            └── *.php                          # ตัวรับฟอร์ม 12 ไฟล์
```

## เทคโนโลยีที่ใช้

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ไม่ใช้ Framework และไม่ใช้ ES Modules เพื่อให้เปิดผ่าน `file://` ได้)
- **Backend:** Vanilla PHP 8 (ไม่ใช้ Framework, ยังไม่มี MySQL/Database)
- **การรับส่งข้อมูล:** `FormData` + `fetch()` (JSON Response พร้อม Fallback ไปยังโหมดสาธิตอัตโนมัติเมื่อไม่มี PHP)

## ความสามารถและหน้าจอหลัก (20 หน้าจอ)

- **สมาชิก (Member M01–M12):** เข้าสู่ระบบ, หน้าหลัก, ตารางเวร (รายการ/ปฏิทิน), รายละเอียดเวร, ขอสลับเวร, กล่องคำขอสลับเวร, Check-in พร้อมแนบ/บีบอัดรูปภาพ, เครดิตของฉัน, ร้านแลกรางวัล, แจ้งเตือน และโปรไฟล์
- **ผู้ดูแลระบบ (Admin A01–A08):** ภาพรวมผู้ดูแล, จัดการสมาชิก, จัดการพื้นที่, สร้าง/เผยแพร่ตารางเวรอัตโนมัติ, ตรวจหลักฐานการทำความสะอาด, ปรับเครดิต, อนุมัติการแลกรางวัล และรายงาน
- **PHP Form Handlers (`api/` 12 ไฟล์):** `login.php`, `swap-request.php`, `swap-response.php`, `evidence.php`, `redeem.php`, `member.php`, `zone.php`, `schedule-publish.php`, `review.php`, `credit-adjust.php`, `redeem-decision.php`, `report-filter.php`

## วิธีเปิดใช้งานและทดสอบ

### 1. โหมดเชื่อมต่อ PHP ผ่าน XAMPP (แนะนำ)
1. วางโฟลเดอร์โปรเจกต์ไว้ใต้ `C:\xampp\htdocs\`
2. เปิด **XAMPP Control Panel** และกด **Start** ที่ **Apache** (ยังไม่จำเป็นต้องเปิด MySQL)
3. เปิดเบราว์เซอร์ไปที่:
   `http://localhost/Parinya_moblieaaaapp/ปริญญา-mobileapp-backend/cleaning-duty-frontend/`

### 2. โหมด Frontend ล้วน (โหมดสาธิต)
- ดับเบิลคลิกเปิดไฟล์ `ปริญญา-mobileapp-backend/cleaning-duty-frontend/index.html` หรือ `index-standalone.html` ได้ทันที
- เมื่อไม่มี PHP ทำงาน ระบบจะแสดงผลในโหมดสาธิตโดยอัตโนมัติ

### ข้อมูลตัวอย่างสำหรับเข้าสู่ระบบ (โหมดต้นแบบ)
- **สมาชิก:** ชื่อผู้ใช้ `somchai` · รหัสผ่าน `password1` (อย่างน้อย 8 ตัวอักษร) · เลือกบทบาท **สมาชิก**
- **ผู้ดูแลระบบ:** ชื่อผู้ใช้ `admin` · รหัสผ่าน `password1` · เลือกบทบาท **ผู้ดูแลระบบ**

## ข้อจำกัดของเวอร์ชันต้นแบบ

- **ไม่มีการบันทึกข้อมูลจริง:** ทุกคำตอบจาก PHP คืนค่า `"saved": false` เมื่อรีเฟรชหน้า ข้อมูลจะกลับเป็นค่าเริ่มต้นจากข้อมูลจำลอง (`js/data.js` และ `api/lib/mockdata.php`)
- **ไม่มี Session และระบบยืนยันตัวตนจริง:** การล็อกอินตรวจเฉพาะรูปแบบข้อมูล และยังไม่มีการเก็บไฟล์ภาพลงเซิร์ฟเวอร์ถาวร
- ใช้เพื่อการทดสอบและสาธิตในเครื่องเท่านั้น ยังไม่เหมาะสำหรับนำไปใช้งานจริงบนอินเทอร์เน็ตสาธารณะ

## เอกสารเพิ่มเติม

- คู่มือ Backend PHP และขั้นตอนการทดสอบด้วย `curl`: [ai-backend-ปริญญา.md](ai-backend-ปริญญา.md)
- รายละเอียดโครงสร้าง Frontend และแผนที่หน้าจอ: [ปริญญา-mobileapp-backend/cleaning-duty-frontend/README.md](ปริญญา-mobileapp-backend/cleaning-duty-frontend/README.md)
