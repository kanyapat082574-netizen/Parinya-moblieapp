/* utils.js — ฟังก์ชันช่วยทั่วไป (ไม่ผูกกับหน้าจอใด) ทุกอย่างอยู่ใน namespace เดียว: window.App */
(function () {
  'use strict';
  var App = window.App = window.App || {};

  /* ป้องกัน XSS: ทุกข้อความที่มาจากผู้ใช้/ข้อมูลต้องผ่าน esc() ก่อนใส่ใน innerHTML */
  App.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* ---------- วันที่ ---------- */
  var MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var MONTHS_FULL = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  var DAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  App.MONTHS_FULL = MONTHS_FULL;
  App.DAYS = DAYS;

  App.pad = function (n) { return n < 10 ? '0' + n : '' + n; };
  App.ymd = function (d) { return d.getFullYear() + '-' + App.pad(d.getMonth() + 1) + '-' + App.pad(d.getDate()); };
  App.parseYmd = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  App.today = function () { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  App.addDays = function (d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
  App.daysBetween = function (a, b) { return Math.round((b - a) / 86400000); };
  App.fmtDate = function (s) {
    var d = typeof s === 'string' ? App.parseYmd(s) : s;
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  };
  App.fmtDateLong = function (s) {
    var d = typeof s === 'string' ? App.parseYmd(s) : s;
    return 'วัน' + ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'][d.getDay()] + 'ที่ ' + d.getDate() + ' ' + MONTHS_FULL[d.getMonth()] + ' ' + d.getFullYear();
  };
  App.fmtDow = function (s) { return DAYS[App.parseYmd(s).getDay()]; };
  App.fmtBytes = function (b) { return b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; };

  /* ---------- Status badge ----------
     ทุกสถานะมี "ข้อความ + สัญลักษณ์" เสมอ ไม่ใช้สีเพียงอย่างเดียว (เอกสาร Design ข้อ 5.1 / 7.5) */
  var STATUS = {
    // ตารางเวร
    'กำลังจะถึง': ['info', '🗓'], 'รอทำเวร': ['warn', '⏳'], 'กำลังทำ': ['info', '🧹'],
    'ส่งหลักฐานแล้ว': ['info', '📤'], 'รอตรวจ': ['warn', '🔎'], 'ผ่าน': ['ok', '✓'],
    'ไม่ผ่าน': ['bad', '✕'], 'ขาดเวร': ['bad', '✕'],
    // คำขอสลับเวร
    'รอการตอบรับ': ['warn', '⏳'], 'ยืนยันแล้ว': ['ok', '✓'], 'ปฏิเสธ': ['bad', '✕'],
    'ยกเลิก': ['neutral', '–'], 'หมดอายุ': ['neutral', '⌛'],
    // แลกรางวัล
    'รออนุมัติ': ['warn', '⏳'], 'อนุมัติ': ['ok', '✓'], 'ไม่อนุมัติ': ['bad', '✕'], 'รับรางวัลแล้ว': ['ok', '🎁'],
    // สมาชิก / พื้นที่
    'ใช้งาน': ['ok', '●'], 'ปิดใช้งาน': ['neutral', '○']
  };
  App.badge = function (status) {
    var s = STATUS[status] || ['neutral', '•'];
    return '<span class="badge ' + s[0] + '"><span aria-hidden="true">' + s[1] + '</span> ' + App.esc(status) + '</span>';
  };

  /* ---------- Event delegation: ปุ่มที่มี data-action จะเรียก App.actions[ชื่อ] ---------- */
  App.actions = {};
  App.segHandlers = {};   // ตัวกรองแบบ segmented control: App.segHandlers[ชื่อ] = function (value) {...} (ตัวฟังคลิกอยู่ใน app.js)
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    var fn = App.actions[el.getAttribute('data-action')];
    if (fn) { fn(el, e); }
  });

  /* ---------- Session (เฉพาะสาธิต ไม่ใช่การยืนยันตัวตนจริง) ---------- */
  App.session = { role: null };
  try {
    var saved = sessionStorage.getItem('demo-role');
    if (saved === 'member' || saved === 'admin') App.session.role = saved;
  } catch (e) { /* บางสภาพแวดล้อมไม่อนุญาต storage — ใช้ในหน่วยความจำแทน */ }
  App.setRole = function (role) {
    App.session.role = role;
    try { role ? sessionStorage.setItem('demo-role', role) : sessionStorage.removeItem('demo-role'); } catch (e) { /* ignore */ }
  };

  /* helper: แสดงข้อความ empty state */
  App.empty = function (icon, text) {
    return '<div class="empty"><span class="ico" aria-hidden="true">' + icon + '</span>' + App.esc(text) + '</div>';
  };

  /* helper: segmented control (ตัวกรองแบบแท็บ) */
  App.seg = function (name, items, current) {
    return '<div class="seg" role="group" aria-label="ตัวกรอง">' + items.map(function (it) {
      return '<button type="button" data-seg="' + name + '" data-value="' + App.esc(it[0]) + '" aria-pressed="' + (it[0] === current) + '">' + App.esc(it[1]) + '</button>';
    }).join('') + '</div>';
  };
})();
