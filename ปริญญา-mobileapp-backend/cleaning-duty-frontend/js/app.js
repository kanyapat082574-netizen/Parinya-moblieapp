/* app.js — จุดเริ่มต้น: ตัวกรองแบบ segmented control (data-seg) ใช้ร่วมกันทุกหน้า แล้วเริ่ม router */
(function () {
  'use strict';
  var App = window.App;

  /* ตัวฟังคลิกของ segmented control (handler ลงทะเบียนไว้ใน App.segHandlers ที่ utils.js) */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-seg]');
    if (!b) return;
    var name = b.getAttribute('data-seg');
    // อัปเดตสถานะปุ่มที่ถูกเลือก (aria-pressed) แล้วค่อยเรียก handler ของหน้านั้น
    document.querySelectorAll('[data-seg="' + name + '"]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    var h = App.segHandlers[name];
    if (h) h(b.getAttribute('data-value'));
  });

  document.addEventListener('DOMContentLoaded', function () {
    if (!location.hash) location.hash = App.session.role ? (App.session.role === 'admin' ? '#/a/home' : '#/m/home') : '#/login';
    App.render();
  });
})();
