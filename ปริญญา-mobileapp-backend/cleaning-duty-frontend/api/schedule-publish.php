<?php
/**
 * schedule-publish.php — ยืนยันเผยแพร่ตารางเวรอัตโนมัติ (A04)
 *
 * Server ตรวจเงื่อนไขการสร้างตารางซ้ำอีกครั้ง แล้ว "นับจำนวนเวร" เองจากเงื่อนไข
 * (ไม่เชื่อตัวเลขจากหน้าเว็บ) — แต่ยังไม่เผยแพร่จริง
 */
declare(strict_types=1);
define('APP_ENTRY', true);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/mockdata.php';
require_post();

$errors  = [];
$members = mock_members();
$zones   = mock_zones();

$start = field_date('start', 'วันที่เริ่ม', $errors);
$end   = field_date('end', 'วันที่สิ้นสุด', $errors);
$today = (new DateTimeImmutable('today'))->format('Y-m-d');

if ($start !== '' && $start < $today) {
    $errors['start'] = 'วันที่เริ่มต้องไม่เป็นวันที่ผ่านมาแล้ว';
}
if ($start !== '' && $end !== '') {
    $span = (int)(new DateTime($start))->diff(new DateTime($end))->format('%r%a');
    if ($span < 0) {
        $errors['end'] = 'วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม';
    } elseif ($span > 61) {
        $errors['end'] = 'ช่วงวันที่ยาวเกิน 62 วัน';
    }
}

// สมาชิก: ต้องเป็น Member ที่ใช้งานอยู่เท่านั้น
$activeMembers = array_keys(array_filter($members, fn($m) => $m['role'] === 'Member' && $m['status'] === 'ใช้งาน'));
[$memberIds, $badMember] = filter_allowed(input_list('members'), $activeMembers);
if ($memberIds === [] || $badMember) {
    $errors['members'] = $badMember ? 'มีสมาชิกที่ไม่ถูกต้อง' : 'กรุณาเลือกสมาชิกอย่างน้อย 1 คน';
}

// พื้นที่: ต้องเปิดใช้งานเท่านั้น
$activeZones = array_keys(array_filter($zones, fn($z) => $z['status'] === 'ใช้งาน'));
[$zoneIds, $badZone] = filter_allowed(input_list('zones'), $activeZones);
if ($zoneIds === [] || $badZone) {
    $errors['zones'] = $badZone ? 'มีพื้นที่ที่ไม่ถูกต้อง' : 'กรุณาเลือกพื้นที่อย่างน้อย 1 แห่ง';
}

$perZone = field_int('perZone', 'จำนวนคนต่อพื้นที่', $errors, 1, 10);
if ($perZone !== null && $memberIds !== [] && $zoneIds !== [] && $perZone * count($zoneIds) > count($memberIds)) {
    $errors['perZone'] = 'ต้องใช้ ' . ($perZone * count($zoneIds)) . ' คนต่อวัน แต่เลือกสมาชิกไว้ ' . count($memberIds) . ' คน';
}

$mode = field_choice('mode', 'รูปแบบหมุนเวียน', $errors, ['daily', 'weekly']);

[$days, $badDay] = filter_allowed(input_list('days'), ['0', '1', '2', '3', '4', '5', '6']);
if ($days === [] || $badDay) {
    $errors['days'] = $badDay ? 'มีวันทำเวรที่ไม่ถูกต้อง' : 'กรุณาเลือกวันทำเวรอย่างน้อย 1 วัน';
}

finish_if_invalid($errors);

// นับวันทำเวรในช่วงที่เลือก (date('w'): 0 = อาทิตย์ ... 6 = เสาร์)
$workDays = 0;
for ($d = new DateTime($start); $d <= new DateTime($end); $d->modify('+1 day')) {
    if (in_array($d->format('w'), $days, true)) {
        $workDays++;
    }
}
if ($workDays === 0) {
    respond_invalid(['days' => 'ไม่มีวันทำเวรในช่วงที่เลือก']);
}

$zoneNames   = array_map(fn($id) => $zones[$id]['name'], $zoneIds);
$memberNames = array_map(fn($id) => $members[$id]['name'], $memberIds);

respond_ok('เผยแพร่ตาราง', [
    ['ช่วงวันที่', thai_date($start) . ' – ' . thai_date($end)],
    ['จำนวนวันทำเวร', $workDays . ' วัน'],
    ['จำนวนเวรทั้งหมด (คำนวณที่เซิร์ฟเวอร์)', ($workDays * count($zoneIds) * $perZone) . ' เวร'],
    ['พื้นที่', implode(', ', $zoneNames)],
    ['สมาชิก', implode(', ', $memberNames)],
    ['รูปแบบหมุนเวียน', $mode === 'weekly' ? 'หมุนทุกสัปดาห์' : 'หมุนทุกวัน'],
]);
