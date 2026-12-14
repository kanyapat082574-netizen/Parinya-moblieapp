/* data.js — ข้อมูลจำลองทั้งหมด (แทน Database)
   - วันที่สร้างแบบสัมพัทธ์กับ "วันนี้" เพื่อให้มีเวรที่กำลังจะถึงเสมอเมื่อเปิดทดสอบ
   - ข้อมูลชุดนี้ "อ่านอย่างเดียว": ไม่มีฟังก์ชันใดเขียนทับ เพื่อไม่ให้เกิดความเข้าใจว่าบันทึกสำเร็จจริง
   - ตัวเลขเครดิต/ชื่อ/เวลา เป็นตัวอย่างตาม Wireframe ไม่ใช่กติกาที่กำหนดแล้ว */
(function () {
  'use strict';
  var App = window.App;
  var T = App.today();
  function d(n) { return App.ymd(App.addDays(T, n)); }

  var members = [
    { id: 'm1', name: 'สมชาย ใจดี', username: 'somchai', email: 'somchai@example.com', role: 'Member', status: 'ใช้งาน' },
    { id: 'm2', name: 'สมศรี รักงาน', username: 'somsri', email: 'somsri@example.com', role: 'Member', status: 'ใช้งาน' },
    { id: 'm3', name: 'วิชัย มั่นคง', username: 'wichai', email: 'wichai@example.com', role: 'Member', status: 'ใช้งาน' },
    { id: 'm4', name: 'นภา สดใส', username: 'napa', email: 'napa@example.com', role: 'Member', status: 'ใช้งาน' },
    { id: 'm5', name: 'ประเสริฐ ทองดี', username: 'prasert', email: '', role: 'Member', status: 'ปิดใช้งาน' },
    { id: 'a1', name: 'ผู้ดูแลระบบ (ตัวอย่าง)', username: 'admin', email: 'admin@example.com', role: 'Admin', status: 'ใช้งาน' }
  ];

  var zones = [
    { id: 'z1', name: 'โซน A', desc: 'พื้นที่ส่วนกลาง', status: 'ใช้งาน', inSchedule: true },
    { id: 'z2', name: 'โซน B', desc: 'ห้องประชุม', status: 'ใช้งาน', inSchedule: true },
    { id: 'z3', name: 'โซน C', desc: 'ห้องน้ำชั้น 1', status: 'ใช้งาน', inSchedule: false },
    { id: 'z4', name: 'โซน D', desc: 'โกดังเก็บของ (พักใช้)', status: 'ปิดใช้งาน', inSchedule: false }
  ];

  var TASKS = { z1: ['กวาดพื้น', 'ถูพื้น', 'เก็บขยะ'], z2: ['เช็ดโต๊ะ', 'จัดเก้าอี้', 'เก็บขยะ'], z3: ['ล้างสุขภัณฑ์', 'ถูพื้น', 'เติมสบู่/กระดาษ'], z4: ['กวาดพื้น'] };

  // สถานะเวร: ดู App.badge ใน utils.js (ชุดเดียวกับเอกสาร Design ข้อ 7.2)
  var duties = [
    { id: 'd1', date: d(0), start: '09:00', end: '10:00', zone: 'z1', member: 'm1', status: 'รอทำเวร' },
    { id: 'd2', date: d(3), start: '13:00', end: '14:00', zone: 'z2', member: 'm1', status: 'กำลังจะถึง' },
    { id: 'd3', date: d(8), start: '09:00', end: '10:00', zone: 'z3', member: 'm1', status: 'กำลังจะถึง' },
    { id: 'd4', date: d(-1), start: '09:00', end: '10:00', zone: 'z1', member: 'm1', status: 'รอตรวจ' },
    { id: 'd5', date: d(-3), start: '13:00', end: '14:00', zone: 'z2', member: 'm1', status: 'ผ่าน' },
    { id: 'd6', date: d(-6), start: '09:00', end: '10:00', zone: 'z3', member: 'm1', status: 'ขาดเวร' },
    { id: 'd7', date: d(-9), start: '09:00', end: '10:00', zone: 'z1', member: 'm1', status: 'ไม่ผ่าน' },
    // เวรของสมาชิกคนอื่น (ใช้เป็นตัวเลือกปลายทางตอนขอสลับเวร)
    { id: 'd8', date: d(2), start: '09:00', end: '10:00', zone: 'z2', member: 'm2', status: 'กำลังจะถึง' },
    { id: 'd9', date: d(4), start: '13:00', end: '14:00', zone: 'z1', member: 'm3', status: 'กำลังจะถึง' },
    { id: 'd10', date: d(5), start: '09:00', end: '10:00', zone: 'z3', member: 'm4', status: 'กำลังจะถึง' },
    { id: 'd11', date: d(6), start: '13:00', end: '14:00', zone: 'z1', member: 'm2', status: 'กำลังจะถึง' }
  ];

  var swaps = [
    { id: 's1', from: 'm2', to: 'm1', fromDuty: 'd8', toDuty: 'd2', status: 'รอการตอบรับ', sent: d(-1), note: 'ติดประชุมนอกสถานที่ ขอสลับนะครับ' },
    { id: 's2', from: 'm1', to: 'm3', fromDuty: 'd3', toDuty: 'd9', status: 'รอการตอบรับ', sent: d(-2), note: '' },
    { id: 's3', from: 'm1', to: 'm4', fromDuty: 'd2', toDuty: 'd10', status: 'ปฏิเสธ', sent: d(-7), note: 'มีนัดหมอ' },
    { id: 's4', from: 'm3', to: 'm1', fromDuty: 'd9', toDuty: 'd3', status: 'หมดอายุ', sent: d(-12), note: '' }
  ];

  var creditBase = { id: 'c0', amount: 105, reason: 'ยอดยกมา (ข้อมูลตัวอย่าง)', date: d(-40) };
  var credits = [
    { id: 'c1', amount: 10, reason: 'ทำเวรตรงเวลา', date: d(-3) },
    { id: 'c2', amount: -5, reason: 'ขาดเวรโดยไม่มีเหตุผล', date: d(-6) },
    { id: 'c3', amount: 10, reason: 'ทำเวรตรงเวลา', date: d(-14) },
    creditBase
  ];

  var rewards = [
    { id: 'r1', name: 'ไม้กวาดเกรดพรีเมียม', cost: 80, cat: 'อุปกรณ์', icon: '🧹', stock: 5, desc: 'ไม้กวาดขนแน่น ด้ามอลูมิเนียม ทนทาน (ตัวอย่างรายละเอียด)' },
    { id: 'r2', name: 'ที่โกยผงคุณภาพสูง', cost: 50, cat: 'อุปกรณ์', icon: '🗑️', stock: 8, desc: 'ที่โกยผงขอบยางปิดสนิท (ตัวอย่างรายละเอียด)' },
    { id: 'r3', name: 'ชุดผ้าไมโครไฟเบอร์', cost: 30, cat: 'อุปกรณ์', icon: '🧽', stock: 20, desc: 'ผ้าเช็ดไมโครไฟเบอร์ 3 ผืน (ตัวอย่างรายละเอียด)' },
    { id: 'r4', name: 'สิทธิ์เลือกวันเวรก่อน 1 ครั้ง', cost: 100, cat: 'สิทธิพิเศษ', icon: '⭐', stock: 3, desc: 'สิทธิพิเศษ — เงื่อนไขการใช้ยังต้องกำหนดกับเจ้าของระบบ' },
    { id: 'r5', name: 'เครื่องดูดฝุ่นไร้สาย', cost: 300, cat: 'อุปกรณ์', icon: '🔌', stock: 0, desc: 'ของรางวัลชิ้นใหญ่ (ตัวอย่าง) ปัจจุบันหมดสต็อก' }
  ];

  var redeems = [
    { id: 'x1', member: 'm2', reward: 'r1', cost: 80, balance: 120, status: 'รออนุมัติ', date: d(-1) },
    { id: 'x2', member: 'm3', reward: 'r2', cost: 50, balance: 95, status: 'รออนุมัติ', date: d(-1) },
    { id: 'x3', member: 'm4', reward: 'r4', cost: 100, balance: 140, status: 'รออนุมัติ', date: d(0) },
    { id: 'x4', member: 'm1', reward: 'r3', cost: 30, balance: 150, status: 'อนุมัติ', date: d(-20) },
    { id: 'x5', member: 'm2', reward: 'r2', cost: 50, balance: 60, status: 'ไม่อนุมัติ', date: d(-15) }
  ];

  var notifications = [
    { id: 'n1', unread: true, text: 'คุณมีเวรทำความสะอาดวันนี้', sub: 'โซน A | 09:00', date: d(0), link: '#/m/duty/d1' },
    { id: 'n2', unread: true, text: 'สมศรี รักงาน ส่งคำขอสลับเวรถึงคุณ', sub: 'แตะเพื่อดูรายละเอียด', date: d(-1), link: '#/m/swaps' },
    { id: 'n3', unread: false, text: 'คำขอแลกรางวัล “ชุดผ้าไมโครไฟเบอร์” ได้รับการอนุมัติ', sub: '', date: d(-20), link: '#/m/rewards' },
    { id: 'n4', unread: false, text: 'คำขอสลับเวรของคุณถูกปฏิเสธ', sub: 'ไปยัง นภา สดใส', date: d(-6), link: '#/m/swaps' }
  ];

  var adminNotifications = [
    { id: 'an1', unread: true, text: 'มีหลักฐานรอตรวจ 3 รายการ', sub: '', date: d(0), link: '#/a/review' },
    { id: 'an2', unread: true, text: 'มีคำขอแลกรางวัลรออนุมัติ 3 รายการ', sub: '', date: d(0), link: '#/a/rewards' },
    { id: 'an3', unread: false, text: 'มีสมาชิกขาดเวร 1 รายการ', sub: '', date: d(-6), link: '#/a/reports' }
  ];

  var evidence = [
    { id: 'e1', member: 'm1', zone: 'z1', date: d(-1), sent: '10:05', duty: 'd4', status: 'รอตรวจ', reason: '' },
    { id: 'e2', member: 'm2', zone: 'z2', date: d(-1), sent: '14:20', duty: null, status: 'รอตรวจ', reason: '' },
    { id: 'e3', member: 'm3', zone: 'z3', date: d(0), sent: '08:55', duty: null, status: 'รอตรวจ', reason: '' },
    { id: 'e4', member: 'm1', zone: 'z2', date: d(-3), sent: '14:10', duty: 'd5', status: 'ผ่าน', reason: '' },
    { id: 'e5', member: 'm1', zone: 'z1', date: d(-9), sent: '10:40', duty: 'd7', status: 'ไม่ผ่าน', reason: 'พื้นยังมีคราบ ถ่ายภาพไม่ครบพื้นที่' }
  ];

  // สถิติรายงานตัวอย่าง (ไม่ได้คำนวณจากข้อมูลจริง)
  var report = {
    byZone: [
      { id: 'z1', name: 'โซน A', done: 45, pending: 3, missed: 2 },
      { id: 'z2', name: 'โซน B', done: 38, pending: 3, missed: 3 },
      { id: 'z3', name: 'โซน C', done: 22, pending: 2, missed: 2 }
    ],
    byMember: [
      { name: 'สมชาย ใจดี', done: 30, missed: 1 },
      { name: 'สมศรี รักงาน', done: 28, missed: 2 },
      { name: 'วิชัย มั่นคง', done: 25, missed: 2 },
      { name: 'นภา สดใส', done: 22, missed: 2 }
    ]
  };

  App.data = {
    me: 'm1',
    members: members, zones: zones, tasks: TASKS, duties: duties, swaps: swaps, credits: credits,
    rewards: rewards, redeems: redeems, notifications: notifications, adminNotifications: adminNotifications,
    evidence: evidence, report: report,
    adminStats: { todayDuties: 12, overdue: 2 }
  };

  /* ตัวช่วยค้นหา */
  App.byId = function (list, id) { for (var i = 0; i < list.length; i++) { if (list[i].id === id) return list[i]; } return null; };
  App.member = function (id) { return App.byId(members, id); };
  App.zone = function (id) { return App.byId(zones, id); };
  App.duty = function (id) { return App.byId(duties, id); };
  App.reward = function (id) { return App.byId(rewards, id); };
  App.balance = function () { return credits.reduce(function (s, c) { return s + c.amount; }, 0); };
  App.myDuties = function () { return duties.filter(function (x) { return x.member === App.data.me; }); };
  /* เวรที่ขอสลับ/ทำได้: ต้องเป็นวันนี้หรืออนาคต และสถานะยังไม่สิ้นสุด */
  App.canCheckin = function (duty) { return duty.status === 'รอทำเวร' || duty.status === 'กำลังทำ'; };
  App.canSwap = function (duty) { return duty.status === 'กำลังจะถึง' || duty.status === 'รอทำเวร'; };
})();
