/* views-member-actions.js — หน้าจอ Member ที่เป็น "ฟอร์ม/การกระทำ": M05 ขอสลับเวร, M06 กล่องคำขอสลับเวร, M07 Check-in + รูปภาพ
   ทุกปุ่มยืนยันจบที่ App.demoResult(...) — ไม่มีการเปลี่ยนข้อมูล/สถานะ เพราะยังไม่มี Backend */
(function () {
  'use strict';
  var App = window.App, esc = App.esc, V = App.V;

  function dutyLine(d) {
    var z = App.zone(d.zone);
    return App.fmtDate(d.date) + ' · ' + App.timeRange(d) + ' · ' + z.name;
  }

  /* ---------- M06 กล่องคำขอสลับเวร ---------- */
  var swapTab = 'received';
  function swapCard(s) {
    var recv = s.to === App.data.me;
    var other = App.member(recv ? s.from : s.to);
    var mine = App.duty(recv ? s.toDuty : s.fromDuty), theirs = App.duty(recv ? s.fromDuty : s.toDuty);
    return '<div class="card"><div class="row between"><strong>' + (recv ? esc(other.name) + ' ขอให้คุณสลับเวร' : 'คุณขอสลับกับ ' + esc(other.name)) + '</strong>' + App.badge(s.status) + '</div>' +
      '<dl class="kv" style="margin-top:8px"><dt>เวรเดิมของคุณ</dt><dd>' + esc(dutyLine(mine)) + '</dd><dt>เวรใหม่ที่จะได้</dt><dd>' + esc(dutyLine(theirs)) + '</dd><dt>ส่งเมื่อ</dt><dd>' + App.fmtDate(s.sent) + '</dd></dl>' +
      '<a class="btn secondary small" style="margin-top:8px" href="#/m/swaps/' + s.id + '">ดูรายละเอียด</a></div>';
  }
  function swapList() {
    var l = App.data.swaps.filter(function (s) { return swapTab === 'received' ? s.to === App.data.me : s.from === App.data.me; });
    return l.length ? '<div class="stack">' + l.map(swapCard).join('') + '</div>' : App.empty('📭', 'ยังไม่มีคำขอ');
  }
  App.route('/m/swaps', 'member', function () {
    swapTab = 'received';
    var swappable = App.myDuties().filter(App.canSwap).sort(App.byDateTime);
    return {
      title: 'สลับเวร', nav: 'swaps',
      html: '<div class="stack-lg"><section aria-labelledby="inbox-h"><h2 id="inbox-h">คำขอสลับเวร</h2>' +
        App.seg('swap-tab', [['received', 'ที่ฉันได้รับ'], ['sent', 'ที่ฉันส่ง']], 'received') + '<div id="swap-list">' + swapList() + '</div></section>' +
        '<section aria-labelledby="new-h"><h2 id="new-h">ขอสลับเวรใหม่</h2><p class="muted small">เลือกเวรของคุณที่ต้องการสลับ</p>' +
        (swappable.length ? '<div class="stack">' + swappable.map(function (d) {
          return '<a class="card card-link row between" href="#/m/swap/new/' + d.id + '"><span>' + esc(dutyLine(d)) + '</span><span aria-hidden="true">›</span></a>';
        }).join('') + '</div>' : App.empty('📭', 'ไม่มีเวรที่สลับได้')) + '</section></div>'
    };
  });
  App.segHandlers['swap-tab'] = function (v) { swapTab = v; document.getElementById('swap-list').innerHTML = swapList(); };

  /* รายละเอียดคำขอ + ยืนยัน/ปฏิเสธ */
  App.route('/m/swaps/:id', 'member', function (p) {
    var s = App.byId(App.data.swaps, p.id);
    if (!s || (s.to !== App.data.me && s.from !== App.data.me)) return null;
    var recv = s.to === App.data.me, other = App.member(recv ? s.from : s.to);
    var mine = App.duty(recv ? s.toDuty : s.fromDuty), theirs = App.duty(recv ? s.fromDuty : s.toDuty);
    var canAnswer = recv && s.status === 'รอการตอบรับ';
    return {
      title: 'รายละเอียดคำขอ', nav: 'swaps', back: '#/m/swaps',
      html: '<div class="stack"><div class="card"><div class="row between"><strong>' + (recv ? esc(other.name) + ' ขอให้คุณสลับเวร' : 'คุณขอสลับกับ ' + esc(other.name)) + '</strong>' + App.badge(s.status) + '</div>' +
        '<dl class="kv" style="margin-top:8px"><dt>เวรเดิมของคุณ</dt><dd>' + esc(dutyLine(mine)) + '</dd><dt>เวรใหม่ที่จะได้</dt><dd>' + esc(dutyLine(theirs)) + '</dd>' +
        '<dt>ส่งเมื่อ</dt><dd>' + App.fmtDate(s.sent) + '</dd><dt>หมายเหตุ</dt><dd>' + (s.note ? esc(s.note) : '–') + '</dd></dl></div>' +
        (canAnswer
          ? '<div class="btn-group inline"><button class="btn" type="button" data-action="swap-accept" data-id="' + s.id + '">ยืนยันสลับเวร</button>' +
            '<button class="btn danger secondary" type="button" data-action="swap-reject" data-id="' + s.id + '">ปฏิเสธ</button></div>'
          : '<p class="hint">' + (recv ? 'คำขอนี้ตอบแล้วหรือสิ้นสุดแล้ว' : 'รอผู้รับตอบคำขอ — การยกเลิกคำขอยังไม่ได้กำหนดกติกา') + '</p>') + '</div>'
    };
  });
  App.actions['swap-accept'] = function (el) {
    var s = App.byId(App.data.swaps, el.getAttribute('data-id')), other = App.member(s.from);
    App.confirm({
      title: 'ยืนยันสลับเวร', confirmLabel: 'ยืนยันสลับเวร',
      body: '<p>คุณจะสลับเวรกับ ' + esc(other.name) + '</p><dl class="kv"><dt>เวรเดิม</dt><dd>' + esc(dutyLine(App.duty(s.toDuty))) + '</dd><dt>เวรใหม่</dt><dd>' + esc(dutyLine(App.duty(s.fromDuty))) + '</dd></dl>',
      onConfirm: function () { App.sendToServer({ endpoint: 'swap-response', fields: { id: s.id, decision: 'accept' }, what: 'ยืนยันการสลับเวร', rows: [['สลับกับ', other.name], ['สิ่งที่จะเกิดเมื่อมี Backend', 'ตารางของทั้งสองฝ่ายถูกปรับและแจ้งผล']] }); }
    });
  };
  App.actions['swap-reject'] = function (el) {
    var s = App.byId(App.data.swaps, el.getAttribute('data-id')), other = App.member(s.from);
    App.modal({
      title: 'ปฏิเสธคำขอสลับเวร',
      body: '<form id="reject-form" novalidate>' + App.field({ name: 'reason', label: 'เหตุผลที่ปฏิเสธ', type: 'textarea', required: true, hint: '3–200 ตัวอักษร' }) + '</form>',
      actions: [{ label: 'ยกเลิก', cls: 'secondary' }, {
        label: 'ยืนยันปฏิเสธ', cls: 'danger',
        onClick: function (close) {
          var r = App.validate(document.getElementById('reject-form'), { reason: [V.required('กรุณาระบุเหตุผล'), V.minLen(3, 'เหตุผลสั้นเกินไป (อย่างน้อย 3 ตัวอักษร)'), V.maxLen(200, 'เหตุผลยาวเกิน 200 ตัวอักษร')] });
          if (!r.ok) return;
          close();
          App.sendToServer({ endpoint: 'swap-response', fields: { id: s.id, decision: 'reject', reason: r.values.reason }, what: 'ปฏิเสธคำขอ', rows: [['คำขอจาก', other.name], ['เหตุผล', r.values.reason.trim()]] });
        }
      }]
    });
  };

  /* ---------- M05 ส่งคำขอสลับเวร ---------- */
  App.route('/m/swap/new/:id', 'member', function (p) {
    var d = App.duty(p.id);
    if (!d || d.member !== App.data.me) return null;
    if (!App.canSwap(d)) return { title: 'ขอสลับเวร', nav: 'swaps', back: '#/m/duty/' + d.id, html: '<div class="card">' + App.empty('🔒', 'เวรนี้ไม่สามารถขอสลับได้ (สถานะ: ' + d.status + ')') + '</div>' };
    var cands = App.data.duties.filter(function (x) {
      var m = App.member(x.member);
      return x.member !== App.data.me && x.status === 'กำลังจะถึง' && m.status === 'ใช้งาน' && m.role === 'Member';
    }).sort(App.byDateTime);
    var form = '<form id="swap-form" novalidate class="stack">' +
      '<div class="card"><h2>เวรของฉัน</h2><dl class="kv"><dt>วันที่</dt><dd>' + App.fmtDate(d.date) + '</dd><dt>เวลา</dt><dd>' + App.timeRange(d) + '</dd><dt>พื้นที่</dt><dd>' + esc(App.zone(d.zone).name) + '</dd></dl></div>' +
      '<div class="field"><label for="swap-q">ค้นหาสมาชิก</label><input id="swap-q" type="search" placeholder="พิมพ์ชื่อสมาชิก..."></div>' +
      (cands.length ? App.choiceGroup({
        name: 'target', label: 'เลือกสมาชิกและเวรที่ต้องการสลับ', type: 'radio', required: true,
        hint: 'แสดงเฉพาะเวรที่ยังไม่ถึงกำหนด — เกณฑ์ที่แน่นอนยังต้องยืนยันกับเจ้าของระบบ',
        items: cands.map(function (x) { return { value: x.id, html: '<strong class="cand-name">' + esc(App.member(x.member).name) + '</strong><br><span class="small">' + esc(dutyLine(x)) + '</span>' }; })
      }) : App.empty('📭', 'ยังไม่มีเวรที่สลับได้')) +
      App.field({ name: 'note', label: 'หมายเหตุ (ไม่บังคับ)', type: 'textarea', hint: 'ไม่เกิน 200 ตัวอักษร' }) +
      '<button class="btn block" type="submit"' + (cands.length ? '' : ' disabled') + '>ส่งคำขอสลับเวร</button></form>';
    return {
      title: 'ขอเปลี่ยนเวร', nav: 'swaps', back: '#/m/duty/' + d.id, html: form,
      mount: function (root) {
        root.querySelector('#swap-q').addEventListener('input', function (e) {
          var q = e.target.value.trim();
          root.querySelectorAll('label.choice').forEach(function (l) { l.style.display = l.textContent.indexOf(q) >= 0 ? '' : 'none'; });
        });
        root.querySelector('#swap-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var form = e.target;
          var r = App.validate(e.target, {
            target: [V.required('กรุณาเลือกสมาชิกและเวรที่ต้องการสลับ')],
            note: [V.maxLen(200, 'หมายเหตุยาวเกิน 200 ตัวอักษร')]
          });
          if (!r.ok) return;
          var t = App.duty(r.values.target), tm = App.member(t.member);
          App.confirm({
            title: 'ยืนยันส่งคำขอสลับเวร', confirmLabel: 'ส่งคำขอ',
            body: '<dl class="kv"><dt>เวรของคุณ</dt><dd>' + esc(dutyLine(d)) + '</dd><dt>สลับกับ</dt><dd>' + esc(tm.name) + '<br>' + esc(dutyLine(t)) + '</dd></dl>',
            onConfirm: function () {
              App.sendToServer({ endpoint: 'swap-request', form: form, fields: { duty: d.id, target: r.values.target, note: r.values.note },
                what: 'ส่งคำขอสลับเวร', rows: [['สลับกับ', tm.name], ['เวรที่จะได้รับ', dutyLine(t)], ['หมายเหตุ', r.values.note.trim() || '–'], ['สถานะที่จะเห็นเมื่อมี Backend', 'รอการตอบรับ']] });
            }
          });
        });
      }
    };
  });

  /* ---------- M07 Check-in และส่งรูปภาพหลักฐาน ---------- */
  var ci = null, seq = 0;
  var GROUPS = [['before', 'รูปภาพก่อนทำ (ไม่บังคับ)'], ['after', 'รูปภาพหลังทำ/ขณะทำ (ต้องมีอย่างน้อย 1 รูป)']];

  function drawPhotos(root) {
    GROUPS.forEach(function (g) {
      var box = root.querySelector('#photos-' + g[0]);
      box.innerHTML = ci.items[g[0]].map(function (it) {
        if (it.state === 'busy') return '<div class="photo"><div class="placeholder-img">กำลังบีบอัด...</div></div>';
        if (it.state === 'err') return '<div class="photo err" role="alert"><div class="small">' + esc(it.name) + '</div><strong class="small">อัปโหลดไม่สำเร็จ: ' + esc(it.msg) + '</strong><button type="button" class="rm" data-action="rm-photo" data-group="' + g[0] + '" data-id="' + it.id + '">ลบ / เลือกใหม่</button></div>';
        return '<div class="photo"><img src="' + it.res.url + '" alt="ตัวอย่างภาพ ' + esc(it.name) + '"><div>' + App.fmtBytes(it.res.originalBytes) + ' → ' + App.fmtBytes(it.res.bytes) + '</div><button type="button" class="rm" data-action="rm-photo" data-group="' + g[0] + '" data-id="' + it.id + '">ลบภาพ</button></div>';
      }).join('');
      root.querySelector('#count-' + g[0]).textContent = ci.items[g[0]].length + '/' + App.IMAGE_POLICY.maxPerGroup;
    });
  }

  function addFiles(root, group, files) {
    var P = App.IMAGE_POLICY;
    Array.prototype.forEach.call(files, function (file) {
      if (ci.items[group].length >= P.maxPerGroup) { App.toast('เพิ่มรูปได้สูงสุด ' + P.maxPerGroup + ' รูปต่อหมวด'); return; }
      var it = { id: ++seq, name: file.name || 'ภาพจากกล้อง', state: 'busy' };
      ci.items[group].push(it);
      drawPhotos(root);
      App.compressImage(file).then(function (res) { it.state = 'ok'; it.res = res; }, function (err) { it.state = 'err'; it.msg = err.message; })
        .then(function () { if (ci) drawPhotos(root); });
    });
  }

  App.route('/m/checkin/:id', 'member', function (p) {
    var d = App.duty(p.id);
    if (!d || d.member !== App.data.me) return null;
    var z = App.zone(d.zone);
    var head = '<div class="card"><dl class="kv"><dt>พื้นที่</dt><dd>' + esc(z.name) + '</dd><dt>วันที่</dt><dd>' + App.fmtDate(d.date) + '</dd><dt>สถานะ</dt><dd>' + App.badge(d.status) + '</dd></dl></div>';
    if (!App.canCheckin(d)) {
      return { title: 'บันทึกงาน', nav: 'schedule', back: '#/m/duty/' + d.id, html: '<div class="stack">' + head + '<div class="card">' + App.empty('🔒', 'เวรนี้ยังไม่อยู่ในช่วงที่บันทึกงานได้ (สถานะ: ' + d.status + ')') + '</div></div>' };
    }
    ci = { time: null, items: { before: [], after: [] } };
    var P = App.IMAGE_POLICY;
    var groupsHtml = GROUPS.map(function (g) {
      return '<section class="card" aria-labelledby="g-' + g[0] + '"><div class="row between"><h2 id="g-' + g[0] + '">' + g[1] + '</h2><span class="small muted" id="count-' + g[0] + '">0/' + P.maxPerGroup + '</span></div>' +
        // ใช้ <label> ครอบ <input type=file> โดยตรง (ไม่ใช้ปุ่ม + .click() ผ่านโค้ด) เพื่อให้เปิดกล้อง/แกลเลอรีได้เสถียรบนเบราว์เซอร์มือถือ
        '<div class="btn-group inline">' +
        '<label class="btn secondary">📷 ถ่ายภาพ<input type="file" class="visually-hidden" id="file-' + g[0] + '-1" accept="image/*" capture="environment"></label>' +
        '<label class="btn secondary">🖼️ เลือกจากเครื่อง<input type="file" class="visually-hidden" id="file-' + g[0] + '-0" accept="image/*" multiple></label></div>' +
        '<div class="photo-grid" id="photos-' + g[0] + '" aria-live="polite"></div></section>';
    }).join('');
    var html = '<div class="stack">' + head +
      '<div class="notice info">ภาพจะถูกบีบอัดในเบราว์เซอร์เพื่อให้ไฟล์เล็กลง แต่<strong>ยังไม่ถูกอัปโหลดไปที่ใด</strong> (ยังไม่มี Backend) รองรับ JPG/PNG/WebP ไม่เกิน ' + App.fmtBytes(P.maxOriginalBytes) + ' ต่อไฟล์</div>' +
      '<div class="card"><button type="button" class="btn block" id="btn-checkin" data-action="do-checkin">Check-in / เริ่มทำงาน</button>' +
      '<p class="small" id="checkin-time" style="margin:8px 0 0">เวลา Check-in: --:--</p></div>' + groupsHtml +
      '<div id="ci-error" class="form-alert" role="alert" hidden></div>' +
      '<button type="button" class="btn block" data-action="submit-evidence">ส่งหลักฐาน</button></div>';
    return {
      title: 'บันทึกงาน', nav: 'schedule', back: '#/m/duty/' + d.id, html: html,
      mount: function (root) {
        ci.root = root; ci.duty = d;
        GROUPS.forEach(function (g) {
          [1, 0].forEach(function (cam) {
            var inp = root.querySelector('#file-' + g[0] + '-' + cam);
            inp.addEventListener('change', function () { addFiles(root, g[0], inp.files); inp.value = ''; });
          });
        });
        drawPhotos(root);
      }
    };
  });

  App.actions['do-checkin'] = function (el) {
    var n = new Date();
    ci.time = App.pad(n.getHours()) + ':' + App.pad(n.getMinutes());
    document.getElementById('checkin-time').textContent = 'เวลา Check-in: ' + ci.time + ' (เวลาจากเครื่องของคุณ — ยังไม่ได้บันทึกเข้าระบบ)';
    el.textContent = '✓ Check-in แล้ว'; el.disabled = true;
    document.getElementById('ci-error').hidden = true;
  };
  App.actions['rm-photo'] = function (el) {
    var g = el.getAttribute('data-group'), id = +el.getAttribute('data-id');
    ci.items[g] = ci.items[g].filter(function (it) { if (it.id === id && it.res) URL.revokeObjectURL(it.res.url); return it.id !== id; });
    drawPhotos(ci.root);
  };
  App.actions['submit-evidence'] = function () {
    var err = document.getElementById('ci-error'), all = ci.items.before.concat(ci.items.after), msg = null;
    var okAfter = ci.items.after.filter(function (i) { return i.state === 'ok'; });
    if (!ci.time) msg = 'กรุณากด Check-in ก่อนส่งหลักฐาน';
    else if (all.some(function (i) { return i.state === 'busy'; })) msg = 'กำลังบีบอัดภาพ กรุณารอสักครู่';
    else if (all.some(function (i) { return i.state === 'err'; })) msg = 'มีภาพที่ใช้ไม่ได้ กรุณาลบหรือเลือกภาพใหม่';
    else if (!okAfter.length) msg = 'กรุณาแนบรูปภาพหลังทำ/ขณะทำอย่างน้อย 1 รูป';
    err.hidden = !msg; err.textContent = msg || '';
    if (msg) { App.toast(msg); return; }
    var okBefore = ci.items.before.length, bytes = all.reduce(function (s, i) { return s + i.res.bytes; }, 0);
    App.confirm({
      title: 'ยืนยันส่งหลักฐาน', confirmLabel: 'ส่งหลักฐาน',
      body: '<p>ส่งหลักฐานเวร ' + esc(App.zone(ci.duty.zone).name) + ' วันที่ ' + App.fmtDate(ci.duty.date) + ' หรือไม่?</p>',
      onConfirm: function () {
        /* แนบไฟล์ภาพที่บีบอัดแล้ว (Blob) ไปกับฟอร์ม — PHP จะตรวจชนิดไฟล์จากเนื้อไฟล์จริง */
        var toFiles = function (g) { return ci.items[g].filter(function (i) { return i.state === 'ok'; }).map(function (i, n) { return { blob: i.res.blob, name: g + '-' + (n + 1) + '.jpg' }; }); };
        App.sendToServer({ endpoint: 'evidence', fields: { duty: ci.duty.id, checkin_time: ci.time }, files: { before: toFiles('before'), after: toFiles('after') },
          what: 'ส่งหลักฐาน', rows: [['เวลา Check-in', ci.time], ['ภาพก่อนทำ', okBefore + ' รูป'], ['ภาพหลังทำ/ขณะทำ', okAfter.length + ' รูป'], ['ขนาดรวมหลังบีบอัด', App.fmtBytes(bytes)], ['สถานะที่จะเห็นเมื่อมี Backend', 'ส่งหลักฐานแล้ว / รอตรวจ']] });
      }
    });
  };
})();
