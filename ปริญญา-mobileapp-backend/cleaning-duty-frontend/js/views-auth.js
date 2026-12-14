/* views-auth.js — M01 หน้าเข้าสู่ระบบ
   หมายเหตุสำคัญ: ไม่มี Backend จึง "ไม่ตรวจรหัสผ่านจริง" — ตรวจเฉพาะรูปแบบข้อมูล แล้วให้เลือกบทบาทเพื่อดูหน้าจอตัวอย่าง */
(function () {
  'use strict';
  var App = window.App, esc = App.esc, V = App.V;

  App.route('/login', null, function () {
    var flash = App.flash; App.flash = null;
    var html =
      '<div class="auth-wrap"><div class="card auth-card">' +
      '<div class="logo" aria-hidden="true">🧹</div>' +
      '<h1 class="center">ระบบจัดวางตารางเวรทำความสะอาด</h1>' +
      (flash ? '<div class="notice warn" role="alert">' + esc(flash) + '</div>' : '') +
      '<div class="notice info"><strong>หน้านี้เป็นตัวอย่าง</strong> ระบบยังไม่ตรวจรหัสผ่านจริง ให้กรอกข้อมูลให้ผ่านเงื่อนไข แล้วเลือกบทบาทที่ต้องการดูตัวอย่าง</div>' +
      '<form id="login-form" novalidate>' +
      App.field({ name: 'username', label: 'อีเมล / ชื่อผู้ใช้', required: true, attrs: 'autocomplete="username" autocapitalize="none"', hint: 'เช่น somchai หรือ somchai@example.com' }) +
      App.field({ name: 'password', label: 'รหัสผ่าน', type: 'password', required: true, attrs: 'autocomplete="current-password"', hint: 'อย่างน้อย 8 ตัวอักษร' }) +
      App.choiceGroup({
        name: 'role', label: 'ดูตัวอย่างในบทบาท', type: 'radio', required: true, inline: true,
        items: [{ value: 'member', html: 'สมาชิก (Member)', checked: true }, { value: 'admin', html: 'ผู้ดูแลระบบ (Admin)' }]
      }) +
      '<button class="btn block" type="submit">เข้าสู่ระบบ</button>' +
      '<p class="center" style="margin-top:12px"><a href="#/login" data-action="forgot">ลืมรหัสผ่าน?</a></p>' +
      '</form></div></div>';

    return {
      title: 'เข้าสู่ระบบ', html: html,
      mount: function (root) {
        root.querySelector('#login-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var r = App.validate(e.target, {
            username: [
              V.required('กรุณากรอกอีเมลหรือชื่อผู้ใช้'),
              V.pattern(/^([A-Za-z0-9._-]{4,30}|[^\s@]+@[^\s@]+\.[^\s@]+)$/, 'ชื่อผู้ใช้ต้องมี 4–30 ตัว (a-z, 0-9, . _ -) หรือเป็นอีเมลที่ถูกต้อง')
            ],
            password: [V.required('กรุณากรอกรหัสผ่าน'), V.minLen(8, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร')],
            role: [V.required('กรุณาเลือกบทบาท')]
          });
          if (!r.ok) return;
          function enter() { App.setRole(r.values.role); App.go(r.values.role === 'admin' ? '#/a/home' : '#/m/home'); }
          /* ส่งให้ PHP ตรวจก่อน: ผ่านแล้วจึงเข้าหน้าหลัก (ถ้าไม่มี PHP ก็เข้าแบบสาธิตเหมือนเดิม) */
          App.sendToServer({ endpoint: 'login', form: e.target, what: 'เข้าสู่ระบบ', silent: true, onOk: enter, offline: enter,
            fields: { username: r.values.username, password: r.values.password, role: r.values.role } });
        });
      }
    };
  });

  App.actions.forgot = function (el, e) {
    e.preventDefault();
    App.modal({
      title: 'ลืมรหัสผ่าน',
      body: '<p>ฟังก์ชันนี้ยังใช้งานไม่ได้ในต้นแบบ เพราะต้องมี Backend สำหรับยืนยันตัวตนและส่งลิงก์รีเซ็ต</p><p class="small muted">นโยบายการกู้รหัสผ่านยังต้องตกลงกับเจ้าของระบบ (Design ตาราง 8.1 FR-01)</p>'
    });
  };
})();
