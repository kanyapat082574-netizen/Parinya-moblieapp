/* ui.js — Toast, Modal, ตัวสร้างช่องฟอร์ม และระบบ Form Validation (ฝั่ง Client) */
(function () {
  'use strict';
  var App = window.App;
  var esc = App.esc;

  /* ---------- Toast (ใช้แจ้งเตือนข้อผิดพลาด/ข้อมูลทั่วไป ไม่ใช้แจ้ง "บันทึกสำเร็จ") ---------- */
  App.toast = function (msg) {
    var region = document.getElementById('toast-region');
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    region.appendChild(t);
    setTimeout(function () { t.remove(); }, 3500);
  };

  /* ---------- Modal ----------
     opts: { title, body(html), actions:[{label, cls, once, onClick(close)}], onOpen(root, close) }
     - role="dialog" + aria-modal, ดักโฟกัสในกล่อง, กด Esc ปิด, คืนโฟกัสให้ปุ่มเดิมเมื่อปิด */
  App.modal = function (opts) {
    var prev = document.activeElement;
    var back = document.createElement('div');
    back.className = 'modal-backdrop';
    var actions = opts.actions || [{ label: 'ปิด', cls: 'secondary' }];
    back.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<h2 id="modal-title">' + esc(opts.title) + '</h2>' +
      '<div class="modal-body">' + (opts.body || '') + '</div>' +
      '<div class="actions">' + actions.map(function (a, i) {
        return '<button type="button" class="btn ' + (a.cls || '') + '" data-i="' + i + '">' + esc(a.label) + '</button>';
      }).join('') + '</div></div>';
    document.body.appendChild(back);
    var box = back.querySelector('.modal');

    function close() {
      back.remove();
      document.removeEventListener('keydown', onKey, true);
      if (prev && prev.focus && document.contains(prev)) prev.focus();
    }
    function focusables() {
      return Array.prototype.slice.call(box.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
        .filter(function (el) { return !el.disabled; });
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = focusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey, true);

    back.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-i]');
      if (!btn) return;
      var a = actions[+btn.getAttribute('data-i')];
      if (a.once) btn.disabled = true;           // กันกดซ้ำ (Design ข้อ 7.4)
      if (a.onClick) { a.onClick(close, btn); } else { close(); }
    });

    if (opts.onOpen) opts.onOpen(box, close);
    var f = focusables();
    (box.querySelector('input, select, textarea') || f[f.length - 1] || box).focus();
    return close;
  };

  /* กล่องยืนยันก่อนกระทำ (ใช้กับ: ส่งคำขอสลับเวร, ยืนยันสลับ, หักเครดิต, อนุมัติรางวัล, เผยแพร่ตาราง) */
  App.confirm = function (o) {
    return App.modal({
      title: o.title, body: o.body,
      actions: [
        { label: 'ยกเลิก', cls: 'secondary' },
        { label: o.confirmLabel || 'ยืนยัน', cls: o.danger ? 'danger' : '', once: true, onClick: function (close) { close(); if (o.onConfirm) o.onConfirm(); } }
      ]
    });
  };

  /* ผลลัพธ์ "โหมดสาธิต": ข้อมูลผ่านการตรวจแล้ว แต่ยังไม่ได้บันทึก/ส่งที่ใด
     ตั้งใจใช้คำว่า "ตรวจข้อมูลผ่าน" ไม่ใช้คำว่า "สำเร็จ/บันทึกแล้ว" เพราะยังไม่มี Backend */
  App.demoResult = function (what, rows) {
    var list = (rows || []).map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('');
    return App.modal({
      title: 'ตรวจข้อมูลผ่านแล้ว (โหมดสาธิต)',
      body: '<div class="notice warn"><strong>ยังไม่ได้' + esc(what) + 'จริง</strong> — ต้นแบบนี้ยังไม่มี Backend ข้อมูลไม่ได้ถูกส่งหรือเก็บไว้ที่ใด และสถานะต่าง ๆ ในระบบไม่เปลี่ยน</div>' +
        (list ? '<p class="small muted">ข้อมูลที่ตรวจแล้ว:</p><dl class="kv">' + list + '</dl>' : ''),
      actions: [{ label: 'เข้าใจแล้ว' }]
    });
  };

  /* ---------- ตัวสร้างช่องฟอร์ม ---------- */
  App.field = function (o) {
    var id = 'f-' + o.name;
    var req = o.required ? ' <span class="req" aria-hidden="true">*</span><span class="visually-hidden">(จำเป็น)</span>' : '';
    var attrs = (o.attrs || '') + (o.required ? ' required' : '');
    var control;
    if (o.type === 'textarea') {
      control = '<textarea id="' + id + '" name="' + o.name + '" rows="' + (o.rows || 3) + '" ' + attrs + '>' + esc(o.value || '') + '</textarea>';
    } else if (o.type === 'select') {
      control = '<select id="' + id + '" name="' + o.name + '" ' + attrs + '>' + o.options.map(function (op) {
        return '<option value="' + esc(op[0]) + '"' + (String(op[0]) === String(o.value || '') ? ' selected' : '') + '>' + esc(op[1]) + '</option>';
      }).join('') + '</select>';
    } else {
      control = '<input id="' + id + '" name="' + o.name + '" type="' + (o.type || 'text') + '" value="' + esc(o.value || '') + '" ' +
        (o.placeholder ? 'placeholder="' + esc(o.placeholder) + '" ' : '') + attrs + '>';
    }
    return '<div class="field" data-field="' + o.name + '"><label for="' + id + '">' + esc(o.label) + req + '</label>' + control +
      (o.hint ? '<p class="hint">' + esc(o.hint) + '</p>' : '') + '<div class="field-error" data-err hidden></div></div>';
  };

  /* กลุ่ม radio / checkbox (ใช้ fieldset+legend เพื่อ accessibility) */
  App.choiceGroup = function (o) {
    var req = o.required ? ' <span class="req" aria-hidden="true">*</span><span class="visually-hidden">(จำเป็น)</span>' : '';
    return '<div class="field" data-field="' + o.name + '"><fieldset><legend>' + esc(o.label) + req + '</legend>' +
      o.items.map(function (it) {
        return '<label class="choice' + (o.inline ? ' inline' : '') + '"><input type="' + o.type + '" name="' + o.name + '" value="' + esc(it.value) + '"' +
          (it.checked ? ' checked' : '') + '><span>' + it.html + '</span></label>';
      }).join('') + '</fieldset>' + (o.hint ? '<p class="hint">' + esc(o.hint) + '</p>' : '') + '<div class="field-error" data-err hidden></div></div>';
  };

  /* ---------- Validation ----------
     App.validate(form, rules) → { ok, values }
     rules = { fieldName: [ function(value, allValues) → ข้อความผิดพลาด | null, ... ] }
     - แสดงข้อความใต้ช่อง + aria-invalid + โฟกัสช่องแรกที่ผิด */
  var uid = 0;
  App.validate = function (form, rules) {
    var values = {};
    Object.keys(rules).forEach(function (name) {
      var els = form.querySelectorAll('[name="' + name + '"]');
      if (!els.length) { values[name] = ''; return; }
      var t = els[0].type;
      if (t === 'checkbox') {
        values[name] = Array.prototype.filter.call(els, function (e) { return e.checked; }).map(function (e) { return e.value; });
      } else if (t === 'radio') {
        var c = Array.prototype.filter.call(els, function (e) { return e.checked; })[0];
        values[name] = c ? c.value : '';
      } else { values[name] = els[0].value; }
    });

    var firstBad = null;
    Object.keys(rules).forEach(function (name) {
      var wrap = form.querySelector('[data-field="' + name + '"]');
      var err = wrap && wrap.querySelector('[data-err]');
      var msg = null;
      for (var i = 0; i < rules[name].length && !msg; i++) msg = rules[name][i](values[name], values);
      var inputs = form.querySelectorAll('[name="' + name + '"]');
      if (err) {
        if (!err.id) err.id = 'err-' + name + '-' + (++uid);
        err.hidden = !msg;
        err.textContent = msg || '';
      }
      Array.prototype.forEach.call(inputs, function (el) {
        if (msg) { el.setAttribute('aria-invalid', 'true'); if (err) el.setAttribute('aria-describedby', err.id); }
        else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
      });
      if (msg && !firstBad) firstBad = inputs[0];
    });
    if (firstBad) { firstBad.focus(); App.toast('กรุณาตรวจสอบข้อมูลที่ระบุข้อผิดพลาด'); }
    return { ok: !firstBad, values: values };
  };

  /* ล้างข้อผิดพลาดของช่องเมื่อผู้ใช้เริ่มแก้ไข */
  document.addEventListener('input', function (e) {
    var wrap = e.target.closest && e.target.closest('[data-field]');
    if (!wrap) return;
    var err = wrap.querySelector('[data-err]');
    if (err && !err.hidden) { err.hidden = true; }
    wrap.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
  });

  /* กฎตรวจสอบสำเร็จรูป */
  App.V = {
    required: function (msg) { return function (v) { return (Array.isArray(v) ? v.length === 0 : !String(v == null ? '' : v).trim()) ? msg : null; }; },
    minLen: function (n, msg) { return function (v) { return String(v || '').trim().length < n ? msg : null; }; },
    maxLen: function (n, msg) { return function (v) { return String(v || '').length > n ? msg : null; }; },
    pattern: function (re, msg) { return function (v) { return v && !re.test(String(v).trim()) ? msg : null; }; },
    intRange: function (min, max, msg) {
      return function (v) { var n = Number(v); return (v === '' || !/^-?\d+$/.test(String(v).trim()) || n < min || n > max) ? msg : null; };
    },
    custom: function (fn) { return fn; }
  };
})();
