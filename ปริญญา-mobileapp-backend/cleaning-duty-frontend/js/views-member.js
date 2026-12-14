/* views-member.js — หน้าจอ Member ที่เป็นการ "แสดงข้อมูล": M02 หน้าหลัก, M03 ตารางเวร, M04 รายละเอียดเวร,
   M08 เครดิต, M09 ร้านรางวัล, M10 รายละเอียดรางวัล, M11 แจ้งเตือน, M12 โปรไฟล์ */
(function () {
  'use strict';
  var App = window.App, esc = App.esc;

  function timeRange(d) { return d.start + '–' + d.end; }
  function byDateTime(a, b) { return (a.date + a.start).localeCompare(b.date + b.start); }

  App.dutyCard = function (d, showOwner) {
    var z = App.zone(d.zone), m = App.member(d.member);
    return '<a class="card card-link duty-card" href="#/m/duty/' + d.id + '">' +
      '<div class="row between"><span class="time">' + timeRange(d) + '</span>' + App.badge(d.status) + '</div>' +
      '<div>' + esc(z.name) + ' · ' + esc(z.desc) + '</div>' +
      (showOwner ? '<div class="small muted">ผู้รับผิดชอบ: ' + (d.member === App.data.me ? 'คุณ' : esc(m.name)) + '</div>' : '') +
      '<div class="small" style="color:var(--c-primary-dark);font-weight:600">ดูรายละเอียด ›</div></a>';
  };
  App.timeRange = timeRange;
  App.byDateTime = byDateTime;

  /* ---------- M02 หน้าหลัก ---------- */
  App.route('/m/home', 'member', function () {
    var me = App.member(App.data.me), T = App.today();
    var mine = App.myDuties();
    var upcoming = mine.filter(function (d) {
      return App.parseYmd(d.date) >= T && ['รอทำเวร', 'กำลังทำ', 'กำลังจะถึง'].indexOf(d.status) >= 0;
    }).sort(byDateTime);
    var next = upcoming[0];
    var needEvidence = mine.filter(App.canCheckin);
    var swapIn = App.data.swaps.filter(function (s) { return s.to === me.id && s.status === 'รอการตอบรับ'; }).length;

    var hero = next
      ? '<section class="card highlight hero-duty" aria-labelledby="next-h"><h2 id="next-h">เวรถัดไปของคุณ</h2>' +
        '<p><strong>' + App.fmtDateLong(next.date) + '</strong><br>เวลา ' + timeRange(next) + '<br>พื้นที่: ' + esc(App.zone(next.zone).name) + ' · ' + esc(App.zone(next.zone).desc) + '</p>' +
        '<p>' + App.badge(next.status) + '</p>' +
        '<div class="btn-group inline"><a class="btn secondary" href="#/m/duty/' + next.id + '">ดูรายละเอียด</a>' +
        (App.canCheckin(next)
          ? '<a class="btn" href="#/m/checkin/' + next.id + '">บันทึกงาน</a>'
          : '<button class="btn" type="button" disabled>บันทึกงาน</button>') + '</div>' +
        (App.canCheckin(next) ? '' : '<p class="hint">เริ่มบันทึกงานได้เมื่อถึงวันทำเวร</p>') + '</section>'
      : '<section class="card">' + App.empty('📭', 'ยังไม่มีเวรที่กำหนดให้คุณ') + '</section>';

    var todos = [];
    if (needEvidence.length) todos.push('<li><a href="#/m/checkin/' + needEvidence[0].id + '"><span>ส่งหลักฐาน ' + needEvidence.length + ' รายการ</span><span aria-hidden="true">›</span></a></li>');
    if (swapIn) todos.push('<li><a href="#/m/swaps"><span>คำขอสลับเวรรอคำตอบ ' + swapIn + ' รายการ</span><span aria-hidden="true">›</span></a></li>');

    var html = '<div class="stack-lg">' +
      '<div><h1>สวัสดี, ' + esc(me.name) + '</h1><p class="muted">วันนี้: ' + App.fmtDate(T) + '</p></div>' + hero +
      '<section class="card" aria-labelledby="todo-h"><h2 id="todo-h">งานที่ต้องดำเนินการ</h2>' +
      (todos.length ? '<ul class="todo-list">' + todos.join('') + '</ul>' : '<p class="muted">ไม่มีงานค้าง</p>') + '</section>' +
      '<div class="grid cols-2">' +
      '<a class="card card-link stat" href="#/m/credits"><span class="small muted">เครดิตของฉัน</span><span class="num">' + App.balance() + '</span><span class="small">แต้ม</span></a>' +
      '<a class="card card-link stat" href="#/m/rewards"><span class="small muted">รางวัล</span><span class="num" aria-hidden="true">🎁</span><span class="small">ดูรายการ</span></a>' +
      '</div></div>';
    return { title: 'หน้าหลัก', nav: 'home', html: html };
  });

  /* ---------- M03 ตารางเวร (รายการ/ปฏิทิน) ---------- */
  var S = null;       // state ของหน้าตารางเวร
  var schedRoot = null;
  var STATUS_OPTS = ['ทั้งหมด', 'กำลังจะถึง', 'รอทำเวร', 'รอตรวจ', 'ผ่าน', 'ไม่ผ่าน', 'ขาดเวร'];

  function filtered() {
    var y = S.month.getFullYear(), mo = S.month.getMonth();
    return App.myDuties().filter(function (d) {
      var dt = App.parseYmd(d.date);
      return dt.getFullYear() === y && dt.getMonth() === mo &&
        (S.status === 'ทั้งหมด' || d.status === S.status) && (S.zone === 'all' || d.zone === S.zone);
    }).sort(byDateTime);
  }

  function scheduleBody() {
    var list = filtered();
    var head = '<div class="row between" style="margin-bottom:8px"><button class="btn secondary small" data-action="sched-month" data-delta="-1" aria-label="เดือนก่อนหน้า">‹</button>' +
      '<strong aria-live="polite">' + App.MONTHS_FULL[S.month.getMonth()] + ' ' + S.month.getFullYear() + '</strong>' +
      '<button class="btn secondary small" data-action="sched-month" data-delta="1" aria-label="เดือนถัดไป">›</button></div>';
    if (S.view === 'cal') {
      var y = S.month.getFullYear(), mo = S.month.getMonth();
      var first = new Date(y, mo, 1).getDay(), days = new Date(y, mo + 1, 0).getDate(), todayKey = App.ymd(App.today());
      var cells = [], i;
      for (i = 0; i < first; i++) cells.push('<td><span class="empty-cell"></span></td>');
      for (i = 1; i <= days; i++) {
        var key = y + '-' + App.pad(mo + 1) + '-' + App.pad(i);
        var n = list.filter(function (d) { return d.date === key; }).length;
        cells.push('<td><button type="button" data-action="pick-day" data-day="' + key + '"' + (key === todayKey ? ' class="today"' : '') +
          ' aria-pressed="' + (S.day === key) + '" aria-label="' + i + ' ' + App.MONTHS_FULL[mo] + (n ? ' มี ' + n + ' เวร' : ' ไม่มีเวร') + '">' + i +
          (n ? '<span class="dot" aria-hidden="true">● ' + n + '</span>' : '') + '</button></td>');
      }
      while (cells.length % 7) cells.push('<td></td>');
      var rows = '';
      for (i = 0; i < cells.length; i += 7) rows += '<tr>' + cells.slice(i, i + 7).join('') + '</tr>';
      head += '<table class="cal"><thead><tr>' + App.DAYS.map(function (d) { return '<th scope="col">' + d + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table>';
      if (S.day) {
        list = list.filter(function (d) { return d.date === S.day; });
        head += '<h2 class="date-head">' + App.fmtDate(S.day) + '</h2>';
      } else {
        return head + '<p class="hint" style="margin-top:12px">แตะวันที่เพื่อดูรายละเอียดเวรของวันนั้น</p>';
      }
    }
    if (!list.length) return head + '<div class="card">' + App.empty('📭', 'ไม่พบเวรตามเงื่อนไขที่เลือก') + '</div>';
    var out = head, last = '';
    list.forEach(function (d) {
      if (S.view === 'list' && d.date !== last) { out += '<h2 class="date-head">' + App.fmtDateLong(d.date) + '</h2>'; last = d.date; }
      out += '<div style="margin-bottom:8px">' + App.dutyCard(d, true) + '</div>';
    });
    return out;
  }
  function redrawSchedule() { if (schedRoot) { schedRoot.querySelector('#sched-body').innerHTML = scheduleBody(); } }

  App.route('/m/schedule', 'member', function () {
    var t = App.today();
    S = { view: 'list', status: 'ทั้งหมด', zone: 'all', month: new Date(t.getFullYear(), t.getMonth(), 1), day: null };
    var html = '<h1>ตารางเวรของฉัน</h1>' +
      App.seg('sched-view', [['list', 'รายการ'], ['cal', 'ปฏิทิน']], 'list') +
      '<div class="grid cols-2" style="margin-bottom:12px">' +
      '<div><label class="visually-hidden" for="flt-status">กรองตามสถานะ</label><select id="flt-status">' +
      STATUS_OPTS.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select></div>' +
      '<div><label class="visually-hidden" for="flt-zone">กรองตามพื้นที่</label><select id="flt-zone"><option value="all">ทุกพื้นที่</option>' +
      App.data.zones.filter(function (z) { return z.status === 'ใช้งาน'; }).map(function (z) { return '<option value="' + z.id + '">' + esc(z.name) + '</option>'; }).join('') + '</select></div></div>' +
      '<div id="sched-body">' + scheduleBody() + '</div>';
    return {
      title: 'ตารางเวร', nav: 'schedule', html: html,
      mount: function (root) {
        schedRoot = root;
        root.querySelector('#flt-status').addEventListener('change', function (e) { S.status = e.target.value; redrawSchedule(); });
        root.querySelector('#flt-zone').addEventListener('change', function (e) { S.zone = e.target.value; redrawSchedule(); });
      }
    };
  });
  App.segHandlers['sched-view'] = function (v) { S.view = v; S.day = null; redrawSchedule(); };
  App.actions['sched-month'] = function (el) { S.month = new Date(S.month.getFullYear(), S.month.getMonth() + (+el.getAttribute('data-delta')), 1); S.day = null; redrawSchedule(); };
  App.actions['pick-day'] = function (el) { var k = el.getAttribute('data-day'); S.day = S.day === k ? null : k; redrawSchedule(); };

  /* ---------- M04 รายละเอียดเวร ---------- */
  function checkinReason(d) {
    if (d.status === 'กำลังจะถึง') return 'เริ่มบันทึกงานได้เมื่อถึงวันทำเวร';
    if (d.status === 'ขาดเวร') return 'เวรนี้เลยกำหนดแล้ว';
    return 'เวรนี้ส่งหลักฐานแล้วหรือสิ้นสุดแล้ว';
  }
  App.route('/m/duty/:id', 'member', function (p) {
    var d = App.duty(p.id);
    if (!d || d.member !== App.data.me) return null;
    var z = App.zone(d.zone);
    var html = '<div class="stack"><div class="card"><dl class="kv">' +
      '<dt>วันที่</dt><dd>' + App.fmtDateLong(d.date) + '</dd><dt>เวลา</dt><dd>' + timeRange(d) + '</dd>' +
      '<dt>พื้นที่</dt><dd>' + esc(z.name) + ' · ' + esc(z.desc) + '</dd><dt>ผู้รับผิดชอบ</dt><dd>คุณ</dd>' +
      '<dt>สถานะ</dt><dd>' + App.badge(d.status) + '</dd></dl></div>' +
      '<div class="card"><h2>รายละเอียดงาน</h2><ul>' + (App.data.tasks[d.zone] || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      '<p class="hint">รายการงานเป็นตัวอย่างเพื่อแสดงรูปแบบ — Requirements ยังไม่กำหนด Checklist ต่อพื้นที่</p></div>' +
      '<div class="btn-group">' +
      (App.canCheckin(d) ? '<a class="btn block" href="#/m/checkin/' + d.id + '">บันทึกการทำเวร</a>' : '<button class="btn block" disabled>บันทึกการทำเวร</button>') +
      (App.canCheckin(d) ? '' : '<p class="hint">' + checkinReason(d) + '</p>') +
      (App.canSwap(d) ? '<a class="btn secondary block" href="#/m/swap/new/' + d.id + '">ขอสลับเวร</a>' : '<button class="btn secondary block" disabled>ขอสลับเวร</button>') +
      (App.canSwap(d) ? '' : '<p class="hint">ขอสลับได้เฉพาะเวรที่ยังไม่สิ้นสุด</p>') + '</div></div>';
    return { title: 'รายละเอียดเวร', nav: 'schedule', back: '#/m/schedule', html: html };
  });

  /* ---------- M08 เครดิตของฉัน ---------- */
  var creditFilter = 'all';
  function creditList() {
    var l = App.data.credits.filter(function (c) { return creditFilter === 'all' || (creditFilter === 'plus' ? c.amount > 0 : c.amount < 0); })
      .sort(function (a, b) { return b.date.localeCompare(a.date); });
    if (!l.length) return App.empty('📭', 'ยังไม่มีรายการ');
    return l.map(function (c) {
      return '<div class="tx"><span class="amt ' + (c.amount > 0 ? 'plus' : 'minus') + '">' + (c.amount > 0 ? '+' : '') + c.amount + '</span>' +
        '<div><div>' + esc(c.reason) + '</div><div class="small muted">' + App.fmtDate(c.date) + ' · ' + (c.amount > 0 ? 'ได้รับ' : 'ถูกหัก') + '</div></div></div>';
    }).join('');
  }
  App.route('/m/credits', 'member', function () {
    creditFilter = 'all';
    return {
      title: 'เครดิตของฉัน', nav: 'rewards', back: '#/m/home',
      html: '<div class="stack"><div class="balance"><span>เครดิตคงเหลือ</span><span class="num">' + App.balance() + '</span><span>แต้ม</span></div>' +
        '<p class="hint">ตัวเลขและเหตุผลเป็นข้อมูลตัวอย่าง ไม่ใช่กติกาคะแนนที่กำหนดแล้ว</p>' +
        App.seg('credit-f', [['all', 'ทั้งหมด'], ['plus', 'ได้รับ'], ['minus', 'ถูกหัก']], 'all') +
        '<div class="card" id="credit-list">' + creditList() + '</div>' +
        '<a class="btn block" href="#/m/rewards">ไปยังร้านค้ารางวัล</a></div>'
    };
  });
  App.segHandlers['credit-f'] = function (v) { creditFilter = v; document.getElementById('credit-list').innerHTML = creditList(); };

  /* ---------- M09 ร้านค้ารางวัล ---------- */
  var rw = { q: '', cat: 'all' };
  function rewardList() {
    var bal = App.balance();
    var l = App.data.rewards.filter(function (r) {
      return (rw.cat === 'all' || r.cat === rw.cat) && r.name.indexOf(rw.q.trim()) >= 0;
    });
    if (!l.length) return App.empty('🔍', 'ไม่พบของรางวัลที่ค้นหา');
    return '<div class="grid auto">' + l.map(function (r) {
      var short = r.cost - bal;
      return '<div class="card reward"><div class="thumb" aria-hidden="true">' + r.icon + '</div><div class="grow"><strong>' + esc(r.name) + '</strong>' +
        '<div>ใช้ ' + r.cost + ' เครดิต</div>' +
        (r.stock === 0 ? '<div class="small" style="color:var(--c-bad)">หมดสต็อก</div>' : short > 0 ? '<div class="small" style="color:var(--c-warn)">เครดิตไม่พอ ขาดอีก ' + short + '</div>' : '<div class="small" style="color:var(--c-ok)">แลกได้</div>') +
        '<a class="btn secondary small" style="margin-top:6px" href="#/m/rewards/' + r.id + '">ดูรายละเอียด</a></div></div>';
    }).join('') + '</div>';
  }
  App.route('/m/rewards', 'member', function () {
    rw = { q: '', cat: 'all' };
    return {
      title: 'ร้านค้ารางวัล', nav: 'rewards', back: null,
      html: '<div class="stack"><div class="card row between"><span>เครดิตของฉัน: <strong>' + App.balance() + ' แต้ม</strong></span><a href="#/m/credits">ดูประวัติ</a></div>' +
        '<div><label class="visually-hidden" for="rw-q">ค้นหารางวัล</label><input id="rw-q" type="search" placeholder="ค้นหารางวัล..."></div>' +
        App.seg('rw-cat', [['all', 'ทั้งหมด'], ['อุปกรณ์', 'อุปกรณ์'], ['สิทธิพิเศษ', 'สิทธิพิเศษ']], 'all') +
        '<div id="rw-list">' + rewardList() + '</div></div>',
      mount: function (root) {
        root.querySelector('#rw-q').addEventListener('input', function (e) { rw.q = e.target.value; root.querySelector('#rw-list').innerHTML = rewardList(); });
      }
    };
  });
  App.segHandlers['rw-cat'] = function (v) { rw.cat = v; document.getElementById('rw-list').innerHTML = rewardList(); };

  /* ---------- M10 รายละเอียดและยืนยันแลกรางวัล ---------- */
  App.route('/m/rewards/:id', 'member', function (p) {
    var r = App.reward(p.id);
    if (!r) return null;
    var bal = App.balance(), short = r.cost - bal;
    var blocked = r.stock === 0 ? 'ของรางวัลนี้หมดสต็อก' : short > 0 ? 'เครดิตไม่พอ ขาดอีก ' + short + ' เครดิต' : '';
    return {
      title: 'รายละเอียดรางวัล', nav: 'rewards', back: '#/m/rewards',
      html: '<div class="stack"><div class="card"><div class="reward"><div class="thumb big" aria-hidden="true">' + r.icon + '</div></div>' +
        '<h1 style="margin-top:12px">' + esc(r.name) + '</h1><p>' + esc(r.desc) + '</p>' +
        '<dl class="kv"><dt>ใช้เครดิต</dt><dd>' + r.cost + ' แต้ม</dd><dt>เครดิตของคุณ</dt><dd>' + bal + ' แต้ม</dd><dt>คงเหลือ</dt><dd>' + (r.stock ? r.stock + ' ชิ้น (ตัวอย่าง)' : 'หมด') + '</dd></dl></div>' +
        '<button class="btn block" type="button" data-action="redeem" data-id="' + r.id + '"' + (blocked ? ' disabled' : '') + '>แลกรางวัล</button>' +
        (blocked ? '<p class="field-error">' + blocked + '</p>' : '') +
        '<p class="hint">กติกาว่าจะกันเครดิตทันทีเมื่อส่งคำขอ หรือหักเมื่ออนุมัติ ยังไม่ได้กำหนด (Design ข้อ 5.11)</p></div>'
    };
  });
  App.actions.redeem = function (el) {
    var r = App.reward(el.getAttribute('data-id'));
    App.confirm({
      title: 'ยืนยันแลกรางวัล', confirmLabel: 'ยืนยันแลก',
      body: '<p>ยืนยันใช้ <strong>' + r.cost + ' เครดิต</strong> แลก “' + esc(r.name) + '” หรือไม่?</p>',
      onConfirm: function () {
        App.sendToServer({ endpoint: 'redeem', fields: { reward: r.id }, what: 'ส่งคำขอแลกรางวัล',
          rows: [['ของรางวัล', r.name], ['เครดิตที่ใช้', r.cost + ' แต้ม'], ['สถานะที่จะเห็นเมื่อมี Backend', 'รอ Admin อนุมัติ']] });
      }
    });
  };

  /* ---------- M11 การแจ้งเตือน (ใช้ร่วมกับ Admin) ---------- */
  var notifFilter = 'all', notifSource = 'member';
  function notifList() {
    var src = notifSource === 'admin' ? App.data.adminNotifications : App.data.notifications;
    var l = src.filter(function (n) { return notifFilter === 'all' || n.unread; });
    if (!l.length) return App.empty('🔔', 'ไม่มีการแจ้งเตือน');
    return '<div class="card" style="padding:0">' + l.map(function (n) {
      return '<a class="notif' + (n.unread ? ' unread' : '') + '" href="' + n.link + '"><span class="dot" aria-hidden="true">' + (n.unread ? '●' : '○') + '</span>' +
        '<span><span class="visually-hidden">' + (n.unread ? 'ยังไม่อ่าน: ' : 'อ่านแล้ว: ') + '</span>' + esc(n.text) +
        (n.sub ? '<br><span class="small muted">' + esc(n.sub) + '</span>' : '') + '<br><span class="small muted">' + App.fmtDate(n.date) + '</span></span></a>';
    }).join('') + '</div>';
  }
  function notifPage(source, nav, back) {
    notifFilter = 'all'; notifSource = source;
    return { title: 'การแจ้งเตือน', nav: nav, back: back,
      html: '<div class="stack">' + App.seg('notif-f', [['all', 'ทั้งหมด'], ['unread', 'ยังไม่อ่าน']], 'all') + '<div id="notif-list">' + notifList() + '</div>' +
        '<p class="hint">แจ้งเตือนภายในเว็บเท่านั้น ช่องทางอื่นและเวลาแจ้งล่วงหน้ายังต้องกำหนด</p></div>' };
  }
  App.route('/m/notifications', 'member', function () { return notifPage('member', 'home', '#/m/home'); });
  App.route('/a/notifications', 'admin', function () { return notifPage('admin', 'notifications', null); });
  App.segHandlers['notif-f'] = function (v) { notifFilter = v; document.getElementById('notif-list').innerHTML = notifList(); };

  /* ---------- M12 โปรไฟล์ ---------- */
  App.route('/m/profile', 'member', function () {
    var me = App.member(App.data.me);
    return {
      title: 'โปรไฟล์ของฉัน', nav: 'profile',
      html: '<div class="stack"><div class="card center"><div class="logo" aria-hidden="true">👤</div><h1>' + esc(me.name) + '</h1><p>บทบาท: Member</p></div>' +
        '<div class="card"><h2>ข้อมูลบัญชี</h2><dl class="kv"><dt>ชื่อผู้ใช้</dt><dd>' + esc(me.username) + '</dd><dt>อีเมล</dt><dd>' + esc(me.email) + '</dd></dl>' +
        '<p class="hint">การแก้ไขข้อมูลส่วนบุคคลและการตั้งค่าการแจ้งเตือนยังไม่เปิดให้ใช้ — ต้องตกลงขอบเขตก่อน</p></div>' +
        '<button type="button" class="btn secondary block" data-action="logout">ออกจากระบบ</button></div>'
    };
  });
})();
