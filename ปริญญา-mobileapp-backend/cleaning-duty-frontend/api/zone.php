<?php
/**
 * zone.php — เพิ่ม/แก้ไขพื้นที่ทำความสะอาด (A03)
 */
declare(strict_types=1);
define('APP_ENTRY', true);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/mockdata.php';
require_post();

$errors = [];
$zones  = mock_zones();

$mode = field_choice('mode', 'โหมด', $errors, ['add', 'edit']);
$id   = input_string('id');
if ($mode === 'edit' && !isset($zones[$id])) {
    $errors['id'] = 'ไม่พบพื้นที่ที่ต้องการแก้ไข';
}

$name   = field_string('name', 'ชื่อพื้นที่', $errors, ['required' => true, 'max' => 30]);
$desc   = field_string('desc', 'รายละเอียด', $errors, ['max' => 100]);
$status = field_choice('status', 'สถานะ', $errors, ['ใช้งาน', 'ปิดใช้งาน']);

if ($name !== '' && !isset($errors['name'])) {
    foreach ($zones as $zoneId => $z) {
        if ($z['name'] === $name && !($mode === 'edit' && $zoneId === $id)) {
            $errors['name'] = 'มีพื้นที่ชื่อนี้อยู่แล้ว';
        }
    }
}

finish_if_invalid($errors);

$rows = [['ชื่อพื้นที่', $name], ['รายละเอียด', $desc !== '' ? $desc : '–'], ['สถานะ', $status]];
// ปิดพื้นที่ที่ยังอยู่ในตารางเวร → ไม่ปฏิเสธ แต่เตือนให้ผู้ดูแลรู้ผลกระทบ
if ($mode === 'edit' && $status === 'ปิดใช้งาน' && $zones[$id]['inSchedule']) {
    $rows[] = ['คำเตือน', 'พื้นที่นี้ยังถูกใช้ในตารางเวร การปิดใช้งานอาจกระทบเวรที่กำหนดไว้'];
}
respond_ok($mode === 'edit' ? 'แก้ไขพื้นที่' : 'เพิ่มพื้นที่', $rows);
