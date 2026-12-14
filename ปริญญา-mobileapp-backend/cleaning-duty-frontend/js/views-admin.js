/* views-admin.js — Admin: A01 ภาพรวม, A04 สร้างตารางเวรอัตโนมัติ, A05 ตรวจหลักฐาน, A08 รายงาน */
(function () {
  'use strict';
  var App = window.App, esc = App.esc, V = App.V;

  function pendingEvidence() { return App.data.evidence.filter(function (e) { return e.status === 'รอตรวจ'; }); }
  function pendingRedeems() { return App.data.redeems.filter(function (r) { return r.status === 'รออนุมัติ'; }); }

  /* ---------- A01 Dashboard ---------- */
  App.route('/a/home', 'admin', function () {
    var st = App.data.adminStats, pe = pendingEvidence().length, pr = pendingRedeems().length;
    function tile(label, n, href) { return '<a class="card card-link stat" href="' + href + '"><span class="small muted">' + label + '</span><span class="num">' + n + '</span></a>'; }
    return {
      title: 'ภาพรวมผู้ดูแล', nav: 'home',
      html: '<div class="stack-lg"><div class="grid cols-4">' + tile('เวรวันนี้', st.todayDuties, '#/a/generate') + tile('รอตรวจหลักฐาน', pe, '#/a/review') +
        tile('ขาด/ค้าง', st.overdue, '#/a/reports') + tile('รอแลกรางวัล', pr, '#/a/rewards') + '</div>' +
        '<p class="hint">ตัวเลข “เวรวันนี้” และ “ขาด/ค้าง” เป็นข้อมูลตัวอย่าง ส่วนรอตรวจ/รอแลกรางวัลนับจากรายการจำลอง</p>' +
        '<section class="card"><h2>งานที่ต้องจัดการ</h2><ul class="todo-list">' +
        '<li><a href="#/a/review"><span>ตรวจหลักฐาน ' + pe + ' รายการ</span><span aria-hidden="true">›</span></a></li>' +
        '<li><a href="#/a/rewards"><span>อนุมัติแลกรางวัล ' + pr + ' รายการ</span><span aria-hidden="true">›</span></a></li></ul></section>' +
        '<section class="card"><h2>ทางลัด</h2><div class="btn-group inline">' +
        '<a class="btn secondary" href="#/a/members">สมาชิก</a><a class="btn secondary" href="#/a/zones">พื้นที่</a><a class="btn secondary" href="#/a/generate">สร้างตารางเวร</a>' +
        '<a class="btn secondary" href="#/a/credits">เครดิต</a><a class="btn secondary" href="#/a/reports">รายงาน</a></div></section></div>'
    };
  });

  /* ---------- A04 ตั้งค่าและสร้างตารางเวรอัตโนมัติ ---------- */
  var WEEKDAYS = [['1', 'จ.'], ['2', 'อ.'], ['3', 'พ.'], ['4', 'พฤ.'], ['5', 'ศ.'], ['6', 'ส.'], ['0', 'อา.']];

  /* สร้างตารางหมุนเวียน (ทำงานใน Browser เป็นตัวอย่าง ไม่เขียนข้อมูลที่ไหน)
     daily  : ตัวชี้สมาชิกเดินต่อเนื่องทุกช่องของทุกวัน
     weekly : สมาชิกชุดเดียวกันตลอดสัปดาห์ แล้วหมุนเมื่อขึ้นสัปดาห์ใหม่ */
  App.generateSchedule = function (o) {
    var rows = [], ptr = 0, slots = o.zones.length * o.perZone, n = o.members.length;
    var startMon = App.addDays(o.start, -((o.start.getDay() + 6) % 7));
    for (var dt = o.start; dt <= o.end; dt = App.addDays(dt, 1)) {
      if (o.days.indexOf(String(dt.getDay())) < 0) continue;
      var week = Math.floor(App.daysBetween(startMon, dt) / 7), slot = 0;
      o.zones.forEach(function (z) {
        for (var k = 0; k < o.perZone; k++) {
          var idx = o.mode === 'weekly' ? (week * slots + slot) % n : ptr % n;
          rows.push({ date: App.ymd(dt), zone: z, member: o.members[idx] });
          ptr++; slot++;
        }
      });
    }
    return rows;
  };

  App.route('/a/generate', 'admin', function () {
    var members = App.data.members.filter(function (m) { return m.role === 'Member' && m.status === 'ใช้งาน'; });
    var zones = App.data.zones.filter(function (z) { return z.status === 'ใช้งาน'; });
    var T = App.today();
    var html = '<div class="stack-lg"><form id="gen-form" class="card" novalidate><h2>เงื่อนไขการสร้างตาราง</h2>' +
      '<div class="grid cols-2">' + App.field({ name: 'start', label: 'วันที่เริ่ม', type: 'date', required: true, value: App.ymd(App.addDays(T, 1)) }) +
      App.field({ name: 'end', label: 'วันที่สิ้นสุด', type: 'date', required: true, value: App.ymd(App.addDays(T, 14)) }) + '</div>' +
      App.choiceGroup({ name: 'members', label: 'สมาชิกที่เข้าร่วม', type: 'checkbox', required: true,
        items: members.map(function (m) { return { value: m.id, html: esc(m.name), checked: true }; }) }) +
      App.choiceGroup({ name: 'zones', label: 'พื้นที่', type: 'checkbox', required: true,
        items: zones.map(function (z, i) { return { value: z.id, html: esc(z.name) + ' · ' + esc(z.desc), checked: i < 2 }; }) }) +
      App.field({ name: 'perZone', label: 'จำนวนคนต่อพื้นที่ต่อวัน', type: 'number', required: true, value: '1', attrs: 'min="1" max="10" inputmode="numeric"' }) +
      App.field({ name: 'mode', label: 'รูปแบบหมุนเวียน', type: 'select', required: true, value: 'daily', options: [['daily', 'หมุนทุกวัน'], ['weekly', 'หมุนทุกสัปดาห์']] }) +
      App.choiceGroup({ name: 'days', label: 'วันที่ทำเวร', type: 'checkbox', required: true, inline: true, hint: 'วันหยุดนักขัตฤกษ์ยังไม่รองรับ — ต้องกำหนดกติกากับเจ้าของระบบ',
        items: WEEKDAYS.map(function (d) { return { value: d[0], html: d[1], checked: d[0] >= '1' && d[0] <= '5' }; }) }) +
      '<button class="btn block" type="submit">สร้างตัวอย่างตาราง</button></form>' +
      '<section id="gen-preview" aria-live="polite"></section></div>';

    return {
      title: 'สร้างตารางเวร', nav: 'generate', html: html,
      mount: function (root) {
        var form = root.querySelector('#gen-form'), prev = root.querySelector('#gen-preview'), last = null, lastValues = null;
        form.addEventListener('input', function () { if (last) { last = null; prev.innerHTML = '<div class="notice warn">เงื่อนไขเปลี่ยนแล้ว กรุณากด “สร้างตัวอย่างตาราง” ใหม่ก่อนเผยแพร่</div>'; } });
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var r = App.validate(form, {
            start: [V.required('กรุณาเลือกวันที่เริ่ม'), function (v) { return v && App.parseYmd(v) < T ? 'วันที่เริ่มต้องไม่เป็นวันที่ผ่านมาแล้ว' : null; }],
            end: [V.required('กรุณาเลือกวันที่สิ้นสุด'), function (v, a) {
              if (!v || !a.start) return null;
              var diff = App.daysBetween(App.parseYmd(a.start), App.parseYmd(v));
              return diff < 0 ? 'วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม' : diff > 61 ? 'ช่วงวันที่ยาวเกิน 62 วัน' : null;
            }],
            members: [V.required('กรุณาเลือกสมาชิกอย่างน้อย 1 คน')],
            zones: [V.required('กรุณาเลือกพื้นที่อย่างน้อย 1 แห่ง')],
            perZone: [V.intRange(1, 10, 'จำนวนคนต่อพื้นที่ต้องเป็นเลข 1–10'), function (v, a) {
              var need = Number(v) * a.zones.length;
              return a.members.length && need > a.members.length ? 'ต้องใช้ ' + need + ' คนต่อวัน แต่เลือกสมาชิกไว้ ' + a.members.length + ' คน' : null;
            }],
            mode: [V.required('กรุณาเลือกรูปแบบหมุนเวียน')],
            days: [V.required('กรุณาเลือกวันทำเวรอย่างน้อย 1 วัน')]
          });
          if (!r.ok) { prev.innerHTML = ''; last = null; return; }
          var v = r.values; lastValues = v;
          var rows = App.generateSchedule({ start: App.parseYmd(v.start), end: App.parseYmd(v.end), members: v.members, zones: v.zones, perZone: Number(v.perZone), mode: v.mode, days: v.days });
          if (!rows.length) {
            prev.innerHTML = '<div class="form-alert" role="alert">ไม่มีวันทำเวรในช่วงที่เลือก — ลองเปลี่ยนช่วงวันที่หรือวันทำเวร</div>'; last = null; return;
          }
          last = rows;
          var count = {}; rows.forEach(function (x) { count[x.member] = (count[x.member] || 0) + 1; });
          prev.innerHTML = '<div class="card"><h2>ตัวอย่างผลลัพธ์ (' + rows.length + ' เวร)</h2>' +
            '<div class="notice warn">นี่คือตัวอย่างเท่านั้น <strong>ยังไม่ได้เผยแพร่</strong>และไม่ได้บันทึกที่ใด</div>' +
            '<p class="small"><strong>จำนวนเวรต่อคน:</strong> ' + v.members.map(function (id) { return esc(App.member(id).name) + ' ' + (count[id] || 0); }).join(' · ') + '</p>' +
            '<table class="rtable"><thead><tr><th scope="col">วันที่</th><th scope="col">พื้นที่</th><th scope="col">สมาชิก</th></tr></thead><tbody>' +
            rows.slice(0, 200).map(function (x) {
              return '<tr><td data-label="วันที่">' + App.fmtDow(x.date) + ' ' + App.fmtDate(x.date) + '</td><td data-label="พื้นที่">' + esc(App.zone(x.zone).name) + '</td><td data-label="สมาชิก">' + esc(App.member(x.member).name) + '</td></tr>';
            }).join('') + '</tbody></table>' + (rows.length > 200 ? '<p class="hint">แสดง 200 แถวแรก</p>' : '') +
            '<div class="btn-group inline" style="margin-top:12px"><button type="button" class="btn secondary" data-action="gen-edit">แก้ไขเงื่อนไข</button>' +
            '<button type="button" class="btn" data-action="gen-publish">ยืนยันเผยแพร่</button></div></div>';
          prev.scrollIntoView({ behavior: 'smooth', block: 'start' });
          prev._rows = rows;
        });
        App.actions['gen-edit'] = function () { form.scrollIntoView({ behavior: 'smooth' }); form.querySelector('input').focus(); };
        App.actions['gen-publish'] = function () {
          if (!last) return;
          App.confirm({
            title: 'ยืนยันเผยแพร่ตาราง', confirmLabel: 'เผยแพร่',
            body: '<p>เผยแพร่ตารางเวร ' + last.length + ' เวร ให้สมาชิกเห็นหรือไม่?</p>',
            onConfirm: function () {
              App.sendToServer({ endpoint: 'schedule-publish', what: 'เผยแพร่ตาราง',
                fields: { start: lastValues.start, end: lastValues.end, members: lastValues.members, zones: lastValues.zones, perZone: lastValues.perZone, mode: lastValues.mode, days: lastValues.days },
                rows: [['จำนวนเวร', last.length + ' เวร'], ['ช่วงวันที่', App.fmtDate(last[0].date) + ' – ' + App.fmtDate(last[last.length - 1].date)]] });
            }
          });
        };
      }
    };
  });

  /* ---------- A05 ตรวจสอบหลักฐาน ---------- */
  var rv = { tab: 'รอตรวจ', sel: null }, rvRoot = null;
  function reviewList() {
    var l = App.data.evidence.filter(function (e) { return e.status === rv.tab; });
    if (!l.length) return App.empty('📭', 'ไม่มีรายการ');
    return l.map(function (e) {
      return '<button type="button" class="list-item" data-action="rv-pick" data-id="' + e.id + '" aria-current="' + (rv.sel === e.id) + '"><strong>' + esc(App.member(e.member).name) + '</strong> · ' + esc(App.zone(e.zone).name) +
        '<br><span class="small muted">' + App.fmtDate(e.date) + ' · ส่งเมื่อ ' + e.sent + '</span></button>';
    }).join('');
  }
  function reviewDetail() {
    var e = App.byId(App.data.evidence, rv.sel);
    if (!e) return '<div class="card">' + App.empty('👈', 'เลือกรายการเพื่อตรวจหลักฐาน') + '</div>';
    var done = e.status !== 'รอตรวจ';
    return '<div class="card"><h2>' + esc(App.member(e.member).name) + ' · ' + esc(App.zone(e.zone).name) + '</h2>' +
      '<p>วันที่: ' + App.fmtDate(e.date) + ' · ส่งเมื่อ ' + e.sent + ' · ' + App.badge(e.status) + '</p>' +
      '<div class="grid cols-2"><div class="placeholder-img">ภาพก่อน (ตัวอย่าง)</div><div class="placeholder-img">ภาพหลัง (ตัวอย่าง)</div></div>' +
      '<p><button type="button" class="btn secondary small" data-action="rv-full">ดูภาพเต็ม</button></p>' +
      (done ? '<p><strong>ผลการตรวจ:</strong> ' + esc(e.status) + (e.reason ? ' — ' + esc(e.reason) : '') + '</p>'
        : '<form id="rv-form" novalidate>' +
          App.choiceGroup({ name: 'result', label: 'ผลการตรวจ', type: 'radio', required: true, inline: true, items: [{ value: 'ผ่าน', html: 'ผ่าน' }, { value: 'ไม่ผ่าน', html: 'ไม่ผ่าน' }] }) +
          App.field({ name: 'reason', label: 'เหตุผล/ข้อเสนอแนะ', type: 'textarea', hint: 'จำเป็นเมื่อเลือก “ไม่ผ่าน” (อย่างน้อย 5 ตัวอักษร)' }) +
          '<button class="btn block" type="submit">บันทึกผลตรวจ</button><p class="hint">ผลตรวจจะเชื่อมกับการให้เครดิตตามกติกาที่ยังไม่กำหนด</p></form>') + '</div>';
  }
  function drawReview() {
    rvRoot.querySelector('#rv-list').innerHTML = reviewList();
    var det = rvRoot.querySelector('#rv-detail'); det.innerHTML = reviewDetail();
    var f = det.querySelector('#rv-form');
    if (f) f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var r = App.validate(f, {
        result: [V.required('กรุณาเลือกผลการตรวจ')],
        reason: [function (v, a) { return a.result === 'ไม่ผ่าน' && String(v).trim().length < 5 ? 'กรุณาระบุเหตุผลที่ไม่ผ่าน (อย่างน้อย 5 ตัวอักษร)' : null; }, V.maxLen(300, 'เหตุผลยาวเกิน 300 ตัวอักษร')]
      });
      if (!r.ok) return;
      var e = App.byId(App.data.evidence, rv.sel);
      App.confirm({
        title: 'ยืนยันผลตรวจ', confirmLabel: 'บันทึกผลตรวจ', body: '<p>ตัดสินว่า <strong>' + esc(r.values.result) + '</strong> สำหรับหลักฐานของ ' + esc(App.member(e.member).name) + ' ?</p>',
        onConfirm: function () {
          App.sendToServer({ endpoint: 'review', form: f, fields: { id: e.id, result: r.values.result, reason: r.values.reason }, what: 'บันทึกผลตรวจ',
            rows: [['สมาชิก', App.member(e.member).name], ['ผลตรวจ', r.values.result], ['เหตุผล', r.values.reason.trim() || '–']] });
        }
      });
    });
  }
  App.route('/a/review', 'admin', function () {
    rv = { tab: 'รอตรวจ', sel: null };
    return {
      title: 'ตรวจหลักฐาน', nav: 'review',
      html: '<div class="review-layout"><div>' + App.seg('rv-tab', [['รอตรวจ', 'รอตรวจ'], ['ผ่าน', 'ผ่าน'], ['ไม่ผ่าน', 'ไม่ผ่าน']], 'รอตรวจ') + '<div id="rv-list"></div></div><div id="rv-detail"></div></div>',
      mount: function (root) { rvRoot = root; drawReview(); }
    };
  });
  App.segHandlers['rv-tab'] = function (v) { rv.tab = v; rv.sel = null; drawReview(); };
  App.actions['rv-pick'] = function (el) { rv.sel = el.getAttribute('data-id'); drawReview(); rvRoot.querySelector('#rv-detail').scrollIntoView({ block: 'nearest' }); };
  App.actions['rv-full'] = function () {
    App.modal({ title: 'ภาพเต็ม (ตัวอย่าง)', body: '<div class="placeholder-img" style="min-height:260px">พื้นที่แสดงภาพขนาดเต็ม<br>(ต้นแบบยังไม่มีภาพจริงจาก Backend)</div>' });
  };

  /* ---------- A08 รายงานภาพรวม ---------- */
  App.route('/a/reports', 'admin', function () {
    var zoneOpts = [['all', 'ทั้งหมด']].concat(App.data.report.byZone.map(function (z) { return [z.id, z.name]; }));
    return {
      title: 'รายงานภาพรวม', nav: 'reports',
      html: '<div class="stack"><div class="notice info">ข้อมูลในหน้านี้เป็นตัวอย่าง — ตัวกรองพื้นที่ใช้งานได้ ส่วนช่วงวันที่ตรวจความถูกต้องของข้อมูลแต่ยังไม่เปลี่ยนตัวเลข (ยังไม่มี Backend)</div>' +
        '<form id="rp-form" class="card" novalidate><div class="grid cols-2">' + App.field({ name: 'from', label: 'ตั้งแต่วันที่', type: 'date' }) + App.field({ name: 'to', label: 'ถึงวันที่', type: 'date' }) + '</div>' +
        App.field({ name: 'zone', label: 'พื้นที่', type: 'select', options: zoneOpts, value: 'all' }) + '<button class="btn" type="submit">ดูรายงาน</button></form>' +
        '<div id="rp-out"></div></div>',
      mount: function (root) {
        var form = root.querySelector('#rp-form'), out = root.querySelector('#rp-out');
        function draw(zone) {
          var zs = App.data.report.byZone.filter(function (z) { return zone === 'all' || z.id === zone; });
          var done = 0, pending = 0, missed = 0;
          zs.forEach(function (z) { done += z.done; pending += z.pending; missed += z.missed; });
          var max = Math.max.apply(null, zs.map(function (z) { return z.done + z.pending + z.missed; }));
          out.innerHTML = '<div class="grid cols-4"><div class="card stat"><span class="small muted">เวรทั้งหมด</span><span class="num">' + (done + pending + missed) + '</span></div>' +
            '<div class="card stat"><span class="small muted">ทำสำเร็จ</span><span class="num">' + done + '</span></div><div class="card stat"><span class="small muted">รอตรวจ</span><span class="num">' + pending + '</span></div>' +
            '<div class="card stat"><span class="small muted">ขาด/ไม่สำเร็จ</span><span class="num">' + missed + '</span></div></div>' +
            '<div class="card" style="margin-top:12px"><h2>สรุปตามพื้นที่</h2>' + zs.map(function (z) {
              return '<div class="bar-row"><span>' + esc(z.name) + '</span><div class="bar" role="img" aria-label="' + esc(z.name) + ' ทั้งหมด ' + (z.done + z.pending + z.missed) + ' เวร"><span style="width:' + Math.round((z.done + z.pending + z.missed) / max * 100) + '%"></span></div><span>' + (z.done + z.pending + z.missed) + '</span></div>' +
                '<p class="small muted" style="margin:0 0 6px">สำเร็จ ' + z.done + ' · รอตรวจ ' + z.pending + ' · ขาด ' + z.missed + '</p>';
            }).join('') + '</div>' +
            '<div class="card" style="margin-top:12px"><h2>สรุปตามสมาชิก</h2><table class="rtable"><thead><tr><th scope="col">สมาชิก</th><th scope="col">ทำสำเร็จ</th><th scope="col">ขาดเวร</th></tr></thead><tbody>' +
            App.data.report.byMember.map(function (m) { return '<tr><td data-label="สมาชิก">' + esc(m.name) + '</td><td data-label="ทำสำเร็จ">' + m.done + '</td><td data-label="ขาดเวร">' + m.missed + '</td></tr>'; }).join('') +
            '</tbody></table><p class="hint">ตารางตามสมาชิกไม่เปลี่ยนตามตัวกรองพื้นที่ (ข้อมูลตัวอย่าง)</p></div>' +
            '<p style="margin-top:12px"><button class="btn secondary" type="button" disabled>ส่งออกข้อมูล (ข้อเสนอเพิ่มเติม — ยังไม่เปิดใช้)</button></p>';
        }
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var r = App.validate(form, { to: [function (v, a) { return a.from && v && v < a.from ? 'วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม' : null; }], from: [], zone: [] });
          if (!r.ok) return;
          /* ให้ PHP ตรวจตัวกรองก่อน ผ่านแล้วจึงวาดรายงาน (ถ้าไม่มี PHP ก็วาดเหมือนเดิม) */
          var go = function () { draw(r.values.zone); };
          App.sendToServer({ endpoint: 'report-filter', form: form, silent: true, what: 'กรองรายงาน', onOk: go, offline: go,
            fields: { from: r.values.from, to: r.values.to, zone: r.values.zone } });
        });
        draw('all');
      }
    };
  });
})();
