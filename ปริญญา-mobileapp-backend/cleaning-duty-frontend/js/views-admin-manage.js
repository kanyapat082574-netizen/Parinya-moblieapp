/* views-admin-manage.js — Admin: A02 สมาชิก, A03 พื้นที่, A06 เครดิตและบทลงโทษ, A07 อนุมัติแลกรางวัล
   ปุ่มยืนยันทุกจุดจบที่ App.demoResult — ไม่มีการเปลี่ยนข้อมูลจำลอง */
(function () {
  'use strict';
  var App = window.App, esc = App.esc, V = App.V;
  var fid = 0;

  /* modal ที่มีฟอร์ม + validation ในตัว: กด Enter หรือกดปุ่มก็ตรวจชุดเดียวกัน */
  function formModal(o) {
    var id = 'fm-' + (++fid);
    function submit(form, close) {
      var r = App.validate(form, o.rules);
      if (!r.ok) return;
      close();
      o.onValid(r.values);
    }
    return App.modal({
      title: o.title, body: '<form id="' + id + '" novalidate>' + o.body + '</form>',
      actions: [{ label: 'ยกเลิก', cls: 'secondary' }, { label: o.submitLabel || 'ตรวจสอบข้อมูล', onClick: function (close) { submit(document.getElementById(id), close); } }],
      onOpen: function (box, close) { box.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); submit(e.target, close); }); }
    });
  }

  /* ---------- A02 จัดการสมาชิก ---------- */
  var mf = { q: '', status: 'all' };
  function memberList() {
    var l = App.data.members.filter(function (m) {
      return (mf.status === 'all' || m.status === mf.status) && (m.name.indexOf(mf.q.trim()) >= 0 || m.username.indexOf(mf.q.trim().toLowerCase()) >= 0);
    });
    if (!l.length) return App.empty('🔍', 'ไม่พบสมาชิก');
    return '<div class="grid auto">' + l.map(function (m) {
      return '<div class="card"><div class="row between"><strong>' + esc(m.name) + '</strong>' + App.badge(m.status) + '</div><div class="small muted">' + esc(m.role) + ' · ' + esc(m.username) + '</div>' +
        '<div class="btn-group inline" style="margin-top:8px"><button class="btn secondary small" type="button" data-action="mem-edit" data-id="' + m.id + '">แก้ไข</button>' +
        '<button class="btn secondary small" type="button" data-action="mem-view" data-id="' + m.id + '">ดูข้อมูล</button></div></div>';
    }).join('') + '</div>';
  }
  App.route('/a/members', 'admin', function () {
    mf = { q: '', status: 'all' };
    return {
      title: 'จัดการสมาชิก', nav: 'members',
      html: '<div class="stack"><div class="row"><div class="grow"><label class="visually-hidden" for="mem-q">ค้นหาชื่อสมาชิก</label><input id="mem-q" type="search" placeholder="ค้นหาชื่อสมาชิก..."></div>' +
        '<button class="btn" type="button" data-action="mem-add">＋ เพิ่มสมาชิก</button></div>' +
        App.seg('mem-st', [['all', 'ทั้งหมด'], ['ใช้งาน', 'ใช้งาน'], ['ปิดใช้งาน', 'ปิดใช้งาน']], 'all') + '<div id="mem-list">' + memberList() + '</div></div>',
      mount: function (root) { root.querySelector('#mem-q').addEventListener('input', function (e) { mf.q = e.target.value; root.querySelector('#mem-list').innerHTML = memberList(); }); }
    };
  });
  App.segHandlers['mem-st'] = function (v) { mf.status = v; document.getElementById('mem-list').innerHTML = memberList(); };
  App.actions['mem-view'] = function (el) {
    var m = App.member(el.getAttribute('data-id'));
    App.modal({ title: 'ข้อมูลสมาชิก', body: '<dl class="kv"><dt>ชื่อ</dt><dd>' + esc(m.name) + '</dd><dt>ชื่อผู้ใช้</dt><dd>' + esc(m.username) + '</dd><dt>อีเมล</dt><dd>' + (esc(m.email) || '–') + '</dd><dt>บทบาท</dt><dd>' + esc(m.role) + '</dd><dt>สถานะ</dt><dd>' + App.badge(m.status) + '</dd></dl>' });
  };
  function memberForm(m) {
    var isEdit = !!m; m = m || { name: '', username: '', email: '', role: 'Member', status: 'ใช้งาน' };
    formModal({
      title: isEdit ? 'แก้ไขสมาชิก' : 'เพิ่มสมาชิก',
      body: App.field({ name: 'name', label: 'ชื่อ-นามสกุล', required: true, value: m.name }) +
        App.field({ name: 'username', label: 'ชื่อผู้ใช้', required: true, value: m.username, hint: '4–20 ตัว ใช้ a-z, 0-9, . _ -', attrs: 'autocapitalize="none"' }) +
        App.field({ name: 'email', label: 'อีเมล (ไม่บังคับ)', type: 'email', value: m.email }) +
        App.field({ name: 'role', label: 'บทบาท', type: 'select', required: true, value: m.role, options: [['Member', 'Member'], ['Admin', 'Admin']] }) +
        App.field({ name: 'status', label: 'สถานะ', type: 'select', required: true, value: m.status, options: [['ใช้งาน', 'ใช้งาน'], ['ปิดใช้งาน', 'ปิดใช้งาน']] }),
      rules: {
        name: [V.required('กรุณากรอกชื่อ-นามสกุล'), V.minLen(2, 'ชื่อสั้นเกินไป'), V.maxLen(60, 'ชื่อยาวเกิน 60 ตัวอักษร')],
        username: [V.required('กรุณากรอกชื่อผู้ใช้'), V.pattern(/^[A-Za-z0-9._-]{4,20}$/, 'ชื่อผู้ใช้ต้องมี 4–20 ตัว (a-z, 0-9, . _ -)'),
          function (v) { return App.data.members.some(function (x) { return x.username === String(v).trim().toLowerCase() && (!isEdit || x.id !== m.id); }) ? 'ชื่อผู้ใช้นี้มีอยู่แล้ว' : null; }],
        email: [V.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'รูปแบบอีเมลไม่ถูกต้อง')],
        role: [V.required('กรุณาเลือกบทบาท')], status: [V.required('กรุณาเลือกสถานะ')]
      },
      onValid: function (v) {
        var rows = [['ชื่อ', v.name.trim()], ['ชื่อผู้ใช้', v.username.trim()], ['บทบาท', v.role], ['สถานะ', v.status]];
        var what = isEdit ? 'แก้ไขข้อมูลสมาชิก' : 'เพิ่มสมาชิก';
        var send = function () {
          App.sendToServer({ endpoint: 'member', what: what, rows: rows,
            fields: { mode: isEdit ? 'edit' : 'add', id: isEdit ? m.id : '', name: v.name, username: v.username, email: v.email, role: v.role, status: v.status } });
        };
        if (isEdit && m.status === 'ใช้งาน' && v.status === 'ปิดใช้งาน') {
          App.confirm({ title: 'ยืนยันปิดใช้งานบัญชี', confirmLabel: 'ปิดใช้งาน', danger: true,
            body: '<p>ปิดใช้งานบัญชี ' + esc(m.name) + '</p><p class="small muted">ประวัติการทำเวรและเครดิตย้อนหลังต้องไม่ถูกลบ (Design ข้อ 6.2)</p>',
            onConfirm: send });
        } else { send(); }
      }
    });
  }
  App.actions['mem-add'] = function () { memberForm(null); };
  App.actions['mem-edit'] = function (el) { memberForm(App.member(el.getAttribute('data-id'))); };

  /* ---------- A03 จัดการพื้นที่ ---------- */
  var zq = '';
  function zoneList() {
    var l = App.data.zones.filter(function (z) { return z.name.indexOf(zq.trim()) >= 0 || z.desc.indexOf(zq.trim()) >= 0; });
    if (!l.length) return App.empty('🔍', 'ไม่พบพื้นที่');
    return '<div class="grid auto">' + l.map(function (z) {
      return '<div class="card"><div class="row between"><strong>' + esc(z.name) + '</strong>' + App.badge(z.status) + '</div><div>รายละเอียด: ' + esc(z.desc) + '</div>' +
        '<button class="btn secondary small" style="margin-top:8px" type="button" data-action="zone-edit" data-id="' + z.id + '">แก้ไข</button></div>';
    }).join('') + '</div>';
  }
  App.route('/a/zones', 'admin', function () {
    zq = '';
    return {
      title: 'จัดการพื้นที่', nav: 'zones',
      html: '<div class="stack"><div class="row"><div class="grow"><label class="visually-hidden" for="zq">ค้นหาพื้นที่</label><input id="zq" type="search" placeholder="ค้นหาพื้นที่..."></div>' +
        '<button class="btn" type="button" data-action="zone-add">＋ เพิ่มพื้นที่</button></div><div id="zone-list">' + zoneList() + '</div></div>',
      mount: function (root) { root.querySelector('#zq').addEventListener('input', function (e) { zq = e.target.value; root.querySelector('#zone-list').innerHTML = zoneList(); }); }
    };
  });
  function zoneForm(z) {
    var isEdit = !!z; z = z || { name: '', desc: '', status: 'ใช้งาน', inSchedule: false };
    formModal({
      title: isEdit ? 'แก้ไขพื้นที่' : 'เพิ่มพื้นที่',
      body: App.field({ name: 'name', label: 'ชื่อพื้นที่', required: true, value: z.name }) +
        App.field({ name: 'desc', label: 'รายละเอียด', type: 'textarea', value: z.desc, hint: 'ไม่เกิน 100 ตัวอักษร' }) +
        App.field({ name: 'status', label: 'สถานะ', type: 'select', required: true, value: z.status, options: [['ใช้งาน', 'ใช้งาน'], ['ปิดใช้งาน', 'ปิดใช้งาน']] }),
      rules: {
        name: [V.required('กรุณากรอกชื่อพื้นที่'), V.maxLen(30, 'ชื่อพื้นที่ยาวเกิน 30 ตัวอักษร'),
          function (v) { return App.data.zones.some(function (x) { return x.name === String(v).trim() && (!isEdit || x.id !== z.id); }) ? 'มีพื้นที่ชื่อนี้อยู่แล้ว' : null; }],
        desc: [V.maxLen(100, 'รายละเอียดยาวเกิน 100 ตัวอักษร')], status: [V.required('กรุณาเลือกสถานะ')]
      },
      onValid: function (v) {
        var rows = [['ชื่อพื้นที่', v.name.trim()], ['รายละเอียด', v.desc.trim() || '–'], ['สถานะ', v.status]], what = isEdit ? 'แก้ไขพื้นที่' : 'เพิ่มพื้นที่';
        var send = function () {
          App.sendToServer({ endpoint: 'zone', what: what, rows: rows, fields: { mode: isEdit ? 'edit' : 'add', id: isEdit ? z.id : '', name: v.name, desc: v.desc, status: v.status } });
        };
        if (isEdit && z.status === 'ใช้งาน' && v.status === 'ปิดใช้งาน' && z.inSchedule) {
          App.confirm({ title: 'พื้นที่นี้ถูกใช้ในตารางเวร', confirmLabel: 'ยืนยันปิดใช้งาน', danger: true,
            body: '<p>พื้นที่ ' + esc(z.name) + ' ยังถูกใช้อยู่ในตารางเวร การปิดใช้งานอาจกระทบเวรที่กำหนดไว้ ต้องการดำเนินการต่อหรือไม่?</p>',
            onConfirm: send });
        } else { send(); }
      }
    });
  }
  App.actions['zone-add'] = function () { zoneForm(null); };
  App.actions['zone-edit'] = function (el) { zoneForm(App.zone(el.getAttribute('data-id'))); };

  /* ---------- A06 จัดการเครดิตและบทลงโทษ ---------- */
  var BAL = { m1: null, m2: 120, m3: 95, m4: 140, m5: 10 };           // ยอดตัวอย่างของแต่ละคน (m1 คำนวณจากประวัติ)
  function balOf(id) { return id === 'm1' ? App.balance() : BAL[id]; }
  App.route('/a/credits', 'admin', function () {
    var mem = App.data.members.filter(function (m) { return m.role === 'Member'; });
    return {
      title: 'เครดิตและบทลงโทษ', nav: 'credits',
      html: '<div class="stack-lg"><section class="card"><h2>เครดิตรายสมาชิก</h2><table class="rtable"><thead><tr><th scope="col">สมาชิก</th><th scope="col">เครดิต</th><th scope="col"><span class="visually-hidden">การกระทำ</span></th></tr></thead><tbody>' +
        mem.map(function (m) { return '<tr><td data-label="สมาชิก">' + esc(m.name) + '</td><td data-label="เครดิต">' + balOf(m.id) + '</td><td><button class="btn secondary small" type="button" data-action="cr-hist" data-id="' + m.id + '">ดูประวัติ</button></td></tr>'; }).join('') + '</tbody></table></section>' +
        '<form id="cr-form" class="card" novalidate><h2>ปรับเครดิต</h2>' +
        App.field({ name: 'member', label: 'สมาชิก', type: 'select', required: true, value: '', options: [['', '— เลือกสมาชิก —']].concat(mem.map(function (m) { return [m.id, m.name + ' (' + balOf(m.id) + ' แต้ม)']; })) }) +
        App.choiceGroup({ name: 'type', label: 'ประเภท', type: 'radio', required: true, inline: true, items: [{ value: 'add', html: 'เพิ่ม' }, { value: 'sub', html: 'หัก' }] }) +
        App.field({ name: 'amount', label: 'จำนวน (แต้ม)', type: 'number', required: true, attrs: 'min="1" max="500" inputmode="numeric"', hint: '1–500' }) +
        App.field({ name: 'reason', label: 'เหตุผล', type: 'textarea', required: true, hint: 'อย่างน้อย 5 ตัวอักษร — การหักคะแนนต้องมีเหตุผลและอ้างอิงได้' }) +
        App.field({ name: 'duty', label: 'อ้างอิงเวร (ถ้ามี)', type: 'select', value: '', options: [['', 'ไม่ระบุ']] }) +
        '<button class="btn block" type="submit">ตรวจสอบและยืนยัน</button><p class="hint">นโยบายการหักคะแนนและการอุทธรณ์ยังไม่ได้กำหนด — ไม่ควรหักอัตโนมัติโดยไม่มีเกณฑ์ประกาศ</p></form></div>',
      mount: function (root) {
        var form = root.querySelector('#cr-form'), dutySel = form.querySelector('[name="duty"]');
        form.querySelector('[name="member"]').addEventListener('change', function (e) {
          var ds = App.data.duties.filter(function (d) { return d.member === e.target.value; });
          dutySel.innerHTML = '<option value="">ไม่ระบุ</option>' + ds.map(function (d) { return '<option value="' + d.id + '">' + esc(App.fmtDate(d.date) + ' · ' + App.zone(d.zone).name + ' (' + d.status + ')') + '</option>'; }).join('');
        });
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var r = App.validate(form, {
            member: [V.required('กรุณาเลือกสมาชิก')], type: [V.required('กรุณาเลือกประเภท')],
            amount: [V.intRange(1, 500, 'จำนวนต้องเป็นเลขจำนวนเต็ม 1–500'), function (v, a) { return a.type === 'sub' && a.member && Number(v) > balOf(a.member) ? 'หักได้ไม่เกินเครดิตคงเหลือ (' + balOf(a.member) + ' แต้ม)' : null; }],
            reason: [V.required('กรุณาระบุเหตุผล'), V.minLen(5, 'เหตุผลสั้นเกินไป (อย่างน้อย 5 ตัวอักษร)'), V.maxLen(300, 'เหตุผลยาวเกิน 300 ตัวอักษร')], duty: []
          });
          if (!r.ok) return;
          var v = r.values, m = App.member(v.member), amt = Number(v.amount), after = balOf(v.member) + (v.type === 'add' ? amt : -amt);
          App.confirm({
            title: 'ยืนยันการปรับเครดิต', confirmLabel: 'ยืนยัน', danger: v.type === 'sub',
            body: '<dl class="kv"><dt>สมาชิก</dt><dd>' + esc(m.name) + '</dd><dt>รายการ</dt><dd>' + (v.type === 'add' ? 'เพิ่ม ' : 'หัก ') + amt + ' แต้ม</dd><dt>ยอดก่อน → หลัง</dt><dd>' + balOf(v.member) + ' → ' + after + '</dd><dt>เหตุผล</dt><dd>' + esc(v.reason.trim()) + '</dd></dl>',
            onConfirm: function () {
              App.sendToServer({ endpoint: 'credit-adjust', form: form, what: 'ปรับเครดิต',
                fields: { member: v.member, type: v.type, amount: v.amount, reason: v.reason, duty: v.duty },
                rows: [['สมาชิก', m.name], ['รายการ', (v.type === 'add' ? '+' : '-') + amt + ' แต้ม'], ['เหตุผล', v.reason.trim()], ['ผู้ดำเนินการ (ที่จะบันทึกเมื่อมี Backend)', 'ผู้ดูแลระบบ']] });
            }
          });
        });
      }
    };
  });
  App.actions['cr-hist'] = function (el) {
    var id = el.getAttribute('data-id'), m = App.member(id);
    var body = id === 'm1'
      ? App.data.credits.map(function (c) { return '<div class="tx"><span class="amt ' + (c.amount > 0 ? 'plus' : 'minus') + '">' + (c.amount > 0 ? '+' : '') + c.amount + '</span><div>' + esc(c.reason) + '<div class="small muted">' + App.fmtDate(c.date) + '</div></div></div>'; }).join('')
      : App.empty('📭', 'ข้อมูลตัวอย่างไม่มีประวัติของสมาชิกคนนี้');
    App.modal({ title: 'ประวัติเครดิต: ' + m.name, body: body });
  };

  /* ---------- A07 อนุมัติคำขอแลกรางวัล / รายการของรางวัล ---------- */
  var ar = { view: 'req', st: 'รออนุมัติ' };
  function redeemBody() {
    if (ar.view === 'items') {
      return '<div class="grid auto">' + App.data.rewards.map(function (r) {
        return '<div class="card reward"><div class="thumb" aria-hidden="true">' + r.icon + '</div><div><strong>' + esc(r.name) + '</strong><div>' + r.cost + ' เครดิต · ' + esc(r.cat) + '</div><div class="small ' + (r.stock ? 'muted' : '') + '">' + (r.stock ? 'คงเหลือ ' + r.stock + ' ชิ้น (ตัวอย่าง)' : 'หมดสต็อก') + '</div></div></div>';
      }).join('') + '</div><p class="hint">การเพิ่ม/แก้ไขของรางวัลและการควบคุมสต็อกยังไม่อยู่ใน Requirements — ต้องตกลงก่อน</p>';
    }
    var l = App.data.redeems.filter(function (r) { return r.status === ar.st; });
    var seg = App.seg('ar-st', [['รออนุมัติ', 'รออนุมัติ'], ['อนุมัติ', 'อนุมัติ'], ['ไม่อนุมัติ', 'ไม่อนุมัติ']], ar.st);
    if (!l.length) return seg + App.empty('📭', 'ไม่มีรายการ');
    return seg + '<div class="grid auto">' + l.map(function (x) {
      var m = App.member(x.member), r = App.reward(x.reward);
      return '<div class="card"><div class="row between"><strong>' + esc(m.name) + '</strong>' + App.badge(x.status) + '</div>' +
        '<dl class="kv" style="margin-top:6px"><dt>รางวัล</dt><dd>' + esc(r.name) + '</dd><dt>เครดิตที่ใช้</dt><dd>' + x.cost + '</dd><dt>คงเหลือก่อน</dt><dd>' + x.balance + '</dd><dt>วันที่ขอ</dt><dd>' + App.fmtDate(x.date) + '</dd></dl>' +
        (x.status === 'รออนุมัติ' ? '<div class="btn-group inline" style="margin-top:8px"><button class="btn" type="button" data-action="rd-ok" data-id="' + x.id + '">อนุมัติ</button><button class="btn danger secondary" type="button" data-action="rd-no" data-id="' + x.id + '">ไม่อนุมัติ</button></div>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function drawRedeem() { document.getElementById('ar-body').innerHTML = redeemBody(); }
  App.route('/a/rewards', 'admin', function () {
    ar = { view: 'req', st: 'รออนุมัติ' };
    return { title: 'จัดการของรางวัล', nav: 'rewards',
      html: '<div class="stack">' + App.seg('ar-view', [['req', 'คำขอแลกรางวัล'], ['items', 'รายการของรางวัล']], 'req') + '<div id="ar-body">' + redeemBody() + '</div></div>' };
  });
  App.segHandlers['ar-view'] = function (v) { ar.view = v; drawRedeem(); };
  App.segHandlers['ar-st'] = function (v) { ar.st = v; drawRedeem(); };
  App.actions['rd-ok'] = function (el) {
    var x = App.byId(App.data.redeems, el.getAttribute('data-id')), m = App.member(x.member), r = App.reward(x.reward);
    App.confirm({ title: 'ยืนยันอนุมัติ', confirmLabel: 'อนุมัติ', body: '<p>อนุมัติให้ ' + esc(m.name) + ' แลก “' + esc(r.name) + '” (' + x.cost + ' เครดิต) หรือไม่?</p>',
      onConfirm: function () { App.sendToServer({ endpoint: 'redeem-decision', fields: { id: x.id, decision: 'approve' }, what: 'อนุมัติคำขอ', rows: [['สมาชิก', m.name], ['รางวัล', r.name], ['เครดิตที่ใช้', x.cost + ' แต้ม']] }); } });
  };
  App.actions['rd-no'] = function (el) {
    var x = App.byId(App.data.redeems, el.getAttribute('data-id')), m = App.member(x.member), r = App.reward(x.reward);
    formModal({
      title: 'ไม่อนุมัติคำขอแลกรางวัล', submitLabel: 'ยืนยันไม่อนุมัติ',
      body: '<p>คำขอของ ' + esc(m.name) + ': ' + esc(r.name) + '</p>' + App.field({ name: 'reason', label: 'เหตุผลที่ไม่อนุมัติ', type: 'textarea', required: true, hint: '3–200 ตัวอักษร — จะแจ้งให้สมาชิกทราบ' }),
      rules: { reason: [V.required('กรุณาระบุเหตุผล'), V.minLen(3, 'เหตุผลสั้นเกินไป (อย่างน้อย 3 ตัวอักษร)'), V.maxLen(200, 'เหตุผลยาวเกิน 200 ตัวอักษร')] },
      onValid: function (v) { App.sendToServer({ endpoint: 'redeem-decision', fields: { id: x.id, decision: 'reject', reason: v.reason }, what: 'ปฏิเสธคำขอ', rows: [['สมาชิก', m.name], ['รางวัล', r.name], ['เหตุผล', v.reason.trim()]] }); }
    });
  };
})();
