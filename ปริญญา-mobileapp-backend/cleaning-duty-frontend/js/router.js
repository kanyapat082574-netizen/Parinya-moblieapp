/* router.js — Hash router + Route guard (RBAC ระดับ UI) + Shell ของ Member/Admin
   วิธีเพิ่มหน้าใหม่: App.route('/m/xxx/:id', 'member', function (params) { return { title, nav, back, html, mount } }) */
(function () {
  'use strict';
  var App = window.App;
  var esc = App.esc;
  var routes = [];

  App.route = function (path, role, handler) {
    var keys = [];
    var re = new RegExp('^' + path.replace(/:([a-z]+)/g, function (_, k) { keys.push(k); return '([^/]+)'; }) + '$');
    routes.push({ re: re, keys: keys, role: role, handler: handler });
  };

  App.go = function (hash) { if (location.hash === hash) { App.render(); } else { location.hash = hash; } };

  var MEMBER_NAV = [
    ['home', '#/m/home', '🏠', 'หน้าหลัก'], ['schedule', '#/m/schedule', '📅', 'ตารางเวร'],
    ['swaps', '#/m/swaps', '🔁', 'สลับเวร'], ['rewards', '#/m/rewards', '🎁', 'รางวัล'], ['profile', '#/m/profile', '👤', 'โปรไฟล์']
  ];
  var ADMIN_NAV = [
    ['home', '#/a/home', '📊', 'ภาพรวม'], ['members', '#/a/members', '👥', 'สมาชิก'], ['zones', '#/a/zones', '📍', 'พื้นที่'],
    ['generate', '#/a/generate', '🗓️', 'ตารางเวร'], ['review', '#/a/review', '🔎', 'ตรวจงาน'], ['credits', '#/a/credits', '⭐', 'เครดิต'],
    ['rewards', '#/a/rewards', '🎁', 'รางวัล'], ['reports', '#/a/reports', '📈', 'รายงาน'], ['notifications', '#/a/notifications', '🔔', 'การแจ้งเตือน']
  ];
  var BANNER = '<div class="demo-banner" role="note"><strong>โหมดสาธิต</strong> · ข้อมูลจำลอง ไม่มีการบันทึกจริง</div>';

  function unread(list) { return list.filter(function (n) { return n.unread; }).length; }

  function bell(href, n) {
    return '<a class="icon-btn" href="' + href + '" aria-label="การแจ้งเตือน' + (n ? ' ยังไม่อ่าน ' + n + ' รายการ' : '') + '"><span aria-hidden="true">🔔</span>' +
      (n ? '<span class="badge-count" aria-hidden="true">' + n + '</span>' : '') + '</a>';
  }

  function memberShell(page) {
    var back = page.back ? '<a class="icon-btn" href="' + page.back + '" aria-label="ย้อนกลับ"><span aria-hidden="true">‹</span></a>' : '';
    var nav = MEMBER_NAV.map(function (n) {
      return '<a href="' + n[1] + '"' + (page.nav === n[0] ? ' aria-current="page"' : '') + '><span class="ico" aria-hidden="true">' + n[2] + '</span><span>' + n[3] + '</span></a>';
    }).join('');
    return BANNER + '<div class="shell-member">' +
      '<header class="topbar">' + back + '<h1>' + esc(page.title) + '</h1>' + bell('#/m/notifications', unread(App.data.notifications)) + '</header>' +
      '<nav class="bottomnav" aria-label="เมนูหลัก">' + nav + '</nav>' +
      '<main id="main" class="main"><div class="page" tabindex="-1">' + page.html + '</div></main></div>';
  }

  function adminShell(page) {
    var nav = ADMIN_NAV.map(function (n) {
      return '<a href="' + n[1] + '"' + (page.nav === n[0] ? ' aria-current="page"' : '') + '><span aria-hidden="true">' + n[2] + '</span> ' + n[3] + '</a>';
    }).join('') + '<button type="button" data-action="logout"><span aria-hidden="true">🚪</span> ออกจากระบบ</button>';
    return BANNER + '<div class="shell-admin">' +
      '<header class="topbar"><button type="button" class="icon-btn hide-desktop" data-action="toggle-drawer" aria-label="เปิดเมนู" aria-expanded="false" aria-controls="drawer"><span aria-hidden="true">☰</span></button>' +
      '<h1>' + esc(page.title) + '</h1>' + bell('#/a/notifications', unread(App.data.adminNotifications)) + '</header>' +
      '<div class="drawer-overlay" data-action="toggle-drawer"></div>' +
      '<aside class="drawer" id="drawer"><div class="drawer-head"><strong>ผู้ดูแลระบบ</strong><br><span class="small">เมนูจัดการ</span></div><nav aria-label="เมนูผู้ดูแล">' + nav + '</nav></aside>' +
      '<main id="main" class="main"><div class="page" tabindex="-1">' + page.html + '</div></main></div>';
  }

  function errorPage(title, icon, text, linkHref, linkLabel) {
    return { title: title, html: '<div class="card">' + App.empty(icon, text) + '<div class="center"><a class="btn" href="' + linkHref + '">' + esc(linkLabel) + '</a></div></div>' };
  }
  function homeFor(role) { return role === 'admin' ? '#/a/home' : '#/m/home'; }

  App.render = function () {
    var hash = location.hash.replace(/^#/, '') || '/';
    var path = hash.split('?')[0];
    var role = App.session.role;
    var app = document.getElementById('app');

    if (path === '/' || path === '') { App.go(role ? homeFor(role) : '#/login'); return; }

    var match = null, params = {};
    for (var i = 0; i < routes.length && !match; i++) {
      var m = routes[i].re.exec(path);
      if (m) { match = routes[i]; routes[i].keys.forEach(function (k, j) { params[k] = decodeURIComponent(m[j + 1]); }); }
    }

    var page, shellRole = role;
    if (!match) {
      page = errorPage('ไม่พบหน้านี้', '🔍', 'ไม่พบหน้าที่คุณต้องการ', role ? homeFor(role) : '#/login', role ? 'กลับหน้าหลัก' : 'ไปหน้าเข้าสู่ระบบ');
    } else if (match.role && !role) {
      App.flash = 'กรุณาเข้าสู่ระบบก่อนใช้งาน';
      App.go('#/login'); return;
    } else if (match.role && match.role !== role) {
      // RBAC: ผู้ใช้พยายามเข้าหน้าของอีกบทบาท (เช่น พิมพ์ URL เอง)
      page = errorPage('ไม่มีสิทธิ์เข้าถึง', '🔒', 'บัญชีของคุณไม่มีสิทธิ์เข้าหน้านี้ (ตัวอย่างการตรวจสิทธิ์ระดับ UI — ของจริงต้องตรวจที่ Backend ด้วย)', homeFor(role), 'กลับหน้าหลักของฉัน');
    } else if (match.role === null && role && path === '/login') {
      App.go(homeFor(role)); return;
    } else {
      try { page = match.handler(params) || errorPage('ไม่พบข้อมูล', '🔍', 'ไม่พบข้อมูลที่ต้องการ', homeFor(role), 'กลับหน้าหลัก'); }
      catch (err) {
        if (window.console) console.error(err);
        page = errorPage('เกิดข้อผิดพลาด', '⚠️', 'ไม่สามารถแสดงหน้านี้ได้', role ? homeFor(role) : '#/login', 'กลับหน้าหลัก');
      }
    }

    if (!match || !match.role) { shellRole = (match && match.role === null) ? null : role; }
    app.innerHTML = shellRole === 'member' ? memberShell(page) : shellRole === 'admin' ? adminShell(page) : BANNER + '<main id="main">' + page.html + '</main>';
    document.title = page.title + ' · ระบบจัดวางตารางเวรทำความสะอาด';
    window.scrollTo(0, 0);
    var pageEl = app.querySelector('.page') || app.querySelector('main');
    if (page.mount) page.mount(pageEl);
    if (pageEl && pageEl.focus) pageEl.focus({ preventScroll: true });
  };

  window.addEventListener('hashchange', App.render);

  App.actions['toggle-drawer'] = function () {
    var shell = document.querySelector('.shell-admin');
    if (!shell) return;
    var open = shell.classList.toggle('drawer-open');
    var btn = shell.querySelector('[data-action="toggle-drawer"][aria-expanded]');
    if (btn) btn.setAttribute('aria-expanded', open);
  };
  App.actions.logout = function () { App.setRole(null); App.go('#/login'); };
})();
