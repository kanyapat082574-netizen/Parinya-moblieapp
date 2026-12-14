/* api.js — สะพานเชื่อมหน้าเว็บ (JavaScript) กับตัวรับฟอร์มฝั่ง PHP (โฟลเดอร์ api/)
   หน้าที่:
   1) App.sendToServer(...)  ส่งข้อมูลฟอร์มไปให้ PHP ตรวจ แล้วแสดงสิ่งที่ Server ตอบกลับ
   2) App.showErrors(...)    นำข้อผิดพลาดที่ Server ตรวจพบ ไปแสดงใต้ช่องเดิมของฟอร์ม
   3) โหมดสำรอง: ถ้าไม่มี PHP ให้ทำงาน (เปิดไฟล์ตรง ๆ / ใช้เซิร์ฟเวอร์ที่ไม่รองรับ PHP)
      จะกลับไปใช้ App.demoResult เหมือนเดิม — หน้าเว็บจึงไม่พังและไม่อ้างว่าบันทึกจริง
   หมายเหตุ: ไม่ว่า Server จะตอบอะไร หน้าเว็บจะไม่เปลี่ยนข้อมูล/สถานะในระบบ เพราะยังไม่มีฐานข้อมูล */
(function () {
  'use strict';
  var esc = App.esc;
  var TIMEOUT_MS = 10000;

  /* ---------- แสดงข้อผิดพลาดจาก Server ใต้ช่องที่ตรงชื่อ ---------- */
  /* คืนค่า: ข้อความของ "ช่องที่หาไม่เจอในฟอร์ม" (เช่น id ที่ซ่อนอยู่) เพื่อแสดงรวมกันเป็นรายการ */
  App.showErrors = function (form, errors) {
    var unmatched = [], firstInput = null;
    Object.keys(errors || {}).forEach(function (name) {
      var wrap = form && form.querySelector('[data-field="' + name + '"]');
      var err = wrap && wrap.querySelector('[data-err]');
      if (!err) { unmatched.push(errors[name]); return; }
      if (!err.id) err.id = 'err-srv-' + name;
      err.hidden = false;
      err.textContent = errors[name];                     // textContent: ปลอดภัย ไม่ตีความเป็น HTML
      var inputs = form.querySelectorAll('[name="' + name + '"]');
      Array.prototype.forEach.call(inputs, function (el) {
        el.setAttribute('aria-invalid', 'true');
        el.setAttribute('aria-describedby', err.id);
      });
      if (!firstInput) firstInput = inputs[0];
    });
    if (firstInput) firstInput.focus();
    return unmatched;
  };

  function failModal(title, lines) {
    var items = lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('');
    App.modal({
      title: title,
      body: '<div class="notice warn"><strong>เซิร์ฟเวอร์ไม่รับข้อมูลนี้</strong></div><ul>' + items + '</ul>',
      actions: [{ label: 'ปิด' }]
    });
  }

  /* ---------- ส่งข้อมูลไปที่ PHP ----------
     o.endpoint  ชื่อไฟล์ใน api/ เช่น 'login'
     o.fields    { ชื่อช่อง: ข้อความ | [ข้อความ,...] }   (array จะส่งเป็น ชื่อ[])
     o.files     { ชื่อช่อง: [{blob, name}, ...] }         (ใช้กับหน้าส่งหลักฐาน)
     o.what      ข้อความสั้น ๆ ว่าทำอะไร (ใช้ในโหมดสำรอง)
     o.rows      รายการ [ป้ายชื่อ, ค่า] สำหรับโหมดสำรอง
     o.form      ฟอร์มที่จะแสดงข้อผิดพลาดใต้ช่อง (ถ้ามี)
     o.onOk      ฟังก์ชันที่เรียกเมื่อ Server ตอบว่าผ่าน (ได้รับ data จาก Server)
     o.silent    true = เมื่อผ่านให้แสดงแค่ข้อความสั้น ๆ (ไม่เปิดหน้าต่างสรุป) ใช้กับหน้า login และตัวกรองรายงาน
     o.offline   ฟังก์ชันที่เรียกแทน demoResult เมื่อไม่มี PHP (ไม่ระบุ = ใช้ demoResult) */
  App.sendToServer = function (o) {
    var fallback = function () {
      if (o.offline) o.offline(); else App.demoResult(o.what, o.rows);
    };
    if (location.protocol === 'file:' || typeof fetch !== 'function' || typeof FormData !== 'function') { fallback(); return; }

    var fd = new FormData();
    Object.keys(o.fields || {}).forEach(function (k) {
      var v = o.fields[k];
      if (Array.isArray(v)) v.forEach(function (x) { fd.append(k + '[]', x); });
      else fd.append(k, v);
    });
    Object.keys(o.files || {}).forEach(function (k) {
      o.files[k].forEach(function (f) { fd.append(k + '[]', f.blob, f.name); });
    });

    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS) : null;
    App.toast('กำลังส่งให้เซิร์ฟเวอร์ตรวจ...');

    fetch('api/' + o.endpoint + '.php', { method: 'POST', body: fd, signal: ctrl ? ctrl.signal : undefined, credentials: 'same-origin' })
      .then(function (res) {
        var isJson = (res.headers.get('content-type') || '').indexOf('application/json') >= 0;
        if (!isJson) throw new Error('not-json');          // ไม่มี PHP ทำงานอยู่ (ได้ HTML/ซอร์สโค้ดกลับมา)
        return res.json().then(function (body) { return { status: res.status, body: body }; });
      })
      .then(function (r) {
        if (timer) clearTimeout(timer);
        var b = r.body || {};
        if (r.status === 200 && b.ok === true && o.silent) {
          App.toast('เซิร์ฟเวอร์ตรวจข้อมูลแล้ว (ยังไม่ได้' + (b.what || 'ดำเนินการ') + 'จริง)');
          if (o.onOk) o.onOk(b.data || {});
        } else if (r.status === 200 && b.ok === true) {
          App.modal({
            title: 'เซิร์ฟเวอร์ตรวจข้อมูลผ่านแล้ว',
            body: '<div class="notice warn"><strong>ยังไม่ได้' + esc(b.what || 'ดำเนินการ') + 'จริง</strong> — ' +
              'ต้นแบบนี้ยังไม่มีฐานข้อมูล ข้อมูลไม่ได้ถูกบันทึกไว้ที่ใด และสถานะต่าง ๆ ในระบบไม่เปลี่ยน</div>' +
              (b.html || '') +                              // HTML นี้ถูก escape ที่ฝั่ง PHP ด้วย htmlspecialchars แล้ว
              '<p class="small muted">เวลาที่เซิร์ฟเวอร์ตรวจ: ' + esc(b.server_time || '–') + '</p>',
            actions: [{ label: 'เข้าใจแล้ว' }]
          });
          if (o.onOk) o.onOk(b.data || {});
        } else if (r.status === 422 && b.errors) {
          var rest = App.showErrors(o.form, b.errors);
          if (o.form && rest.length === 0) App.toast('เซิร์ฟเวอร์ตรวจพบข้อมูลที่ไม่ถูกต้อง');
          else failModal('ข้อมูลไม่ผ่านการตรวจสอบ', rest.length ? rest : Object.keys(b.errors).map(function (k) { return b.errors[k]; }));
        } else {
          failModal('ส่งข้อมูลไม่สำเร็จ', [b.message || ('เซิร์ฟเวอร์ตอบกลับรหัส ' + r.status)]);
        }
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        console.warn('[api] ใช้โหมดสำรอง (ไม่พบ PHP Server):', err && err.message);
        fallback();
      });
  };
})();
